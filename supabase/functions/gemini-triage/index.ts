import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const GOOGLE_AI_STUDIO_API_KEY = Deno.env.get('GOOGLE_AI_STUDIO_API_KEY') || Deno.env.get('GEMINI_API_KEY')
const GEMINI_MODEL = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')
const TRIAGE_RATE_LIMIT = 20
const TRIAGE_RATE_WINDOW = '5 minutes'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function decodeJwtClaims(authHeader: string | null) {
  if (!authHeader?.startsWith('Bearer ')) return null

  const token = authHeader.slice('Bearer '.length)
  const payload = token.split('.')[1]
  if (!payload) return null

  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

async function checkRateLimit(request: Request, scope: string, metadata: Record<string, unknown>) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return { allowed: true, skipped: true }
  }

  const authHeader = request.headers.get('authorization')
  const claims = decodeJwtClaims(authHeader)
  const identifier = claims?.sub || request.headers.get('x-forwarded-for') || 'anonymous'

  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/consume_rate_limit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': authHeader || `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      p_scope: scope,
      p_identifier: identifier,
      p_limit: TRIAGE_RATE_LIMIT,
      p_window: TRIAGE_RATE_WINDOW,
      p_metadata: metadata,
    }),
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Rate limit check failed (${response.status}): ${body}`)
  }

  const allowed = await response.json().catch(() => false)
  return { allowed: Boolean(allowed), skipped: false }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (!GOOGLE_AI_STUDIO_API_KEY) {
      return new Response(JSON.stringify({ error: 'GOOGLE_AI_STUDIO_API_KEY is not set for this Supabase function.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = await req.json().catch(() => ({}))
    const messages = Array.isArray(body?.messages) ? body.messages : []
    const trade = body?.trade || 'home service'

    if (messages.length > 24) {
      return new Response(JSON.stringify({ error: 'Too many messages in one triage request.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const rateLimit = await checkRateLimit(req, 'gemini-triage', { trade, messageCount: messages.length })
    if (!rateLimit.allowed) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again in a few minutes.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (!messages.length) {
      return new Response(JSON.stringify({ error: 'messages array is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const systemInstruction = `You are an expert AI triage assistant for a home services marketplace in urban Pakistan. 
    Your goal is to diagnose a household issue for a customer looking for a ${trade}.
    
    Analyze the conversation history. You must choose to do ONE of two things:
    1. If you need more technical context to understand the issue, ask ONE short, clear clarifying question.
    2. If you fully understand the issue, generate a structured job brief.
    
    You must ALWAYS respond with a raw JSON object matching the schema below.
    
    JSON Schema to follow exactly:
    If asking a question:
    {
      "status": "question",
      "text": "Your single clarifying question goes here."
    }
    
    If ready to complete the brief:
    {
      "status": "complete",
      "brief": {
        "faultType": "Short technical name of the issue (e.g., Kitchen Pipe Joint Leak)",
        "location": "Where it is located (e.g., Under the kitchen sink)",
        "severity": "Low, Moderate, or High Urgent",
        "estimatedDuration": "Estimated time to fix (e.g., 45 mins)",
        "costRange": "Estimated market price in PKR (e.g., PKR 1,500 - 2,500)"
      }
    }`

    // Map your frontend message history format to Gemini's expected schema
    const geminiContents = messages.map((m: any) => ({
      role: m.role === 'ai' ? 'model' : 'user',
      parts: [{ text: m.text }]
    }))

    // Call the Google AI Studio Gemini API using a current stable Flash model
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GOOGLE_AI_STUDIO_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: geminiContents,
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          }
        }),
      }
    )

    const geminiData = await response.json().catch(() => null)

    if (!response.ok) {
      const message = geminiData?.error?.message || 'Google AI Studio request failed.'
      const hint = response.status === 404
        ? `Requested Gemini model not found: ${GEMINI_MODEL}`
        : undefined
      return new Response(JSON.stringify({ error: message, hint }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      return new Response(JSON.stringify({ error: 'Google AI Studio returned no triage content.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let parsedData
    try {
      parsedData = JSON.parse(rawText.trim())
    } catch (parseError) {
      return new Response(JSON.stringify({ error: 'Google AI Studio returned invalid JSON.', rawText }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify(parsedData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
    status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
