# Engineer Connect

Engineer Connect is a two-sided home-services prototype for urban Pakistan. It connects customers who need repairs with verified engineers for plumbing, electrical, AC, carpentry, painting, and general maintenance work.

The app now uses **Supabase** for authentication, profile storage, jobs, reviews, and realtime job updates. The AI triage flow is backed by a Supabase Edge Function that calls the Google AI Studio Gemini API and turns customer messages into a structured job brief.

---

## What it does

### Customer flow
1. Role selection, login, and signup
2. Customer profile creation in `profiles`
3. Service selection from the home dashboard
4. AI triage chat via the `gemini-triage` edge function
5. Job creation in `jobs`
6. Job tracking, payment, and review submission

### Engineer flow
1. Engineer signup with trade, CNIC, city, address, and experience
2. Dashboard with online/offline availability
3. Realtime job alert for matching pending jobs
4. Job acceptance through the `accept_job` RPC
5. Active job progress and completion

### Diagnostics
- Structured Expo logs are included across auth, triage, job posting, dashboards, and navigation
- Global error handlers are installed to make app failures easier to trace in the Metro console

---

## Tech stack

- Expo SDK 54
- React Native 0.81
- React 19
- React Navigation
- Supabase JS v2
- react-hook-form
- react-native-countdown-circle-timer
- react-native-svg
- @expo/vector-icons

---

## Setup

### Prerequisites
- Node.js 18+
- Expo Go on a phone, or the Expo web/dev client
- A Supabase project with the expected tables and RPCs

### Environment variables
Create a `.env` file in the project root with:

```bash
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

If you use the triage flow, also configure the edge-function secret in Supabase:

```bash
GOOGLE_AI_STUDIO_API_KEY=your_google_ai_studio_api_key
```

The function still accepts `GEMINI_API_KEY` for backwards compatibility, but `GOOGLE_AI_STUDIO_API_KEY` is the preferred secret name.

If you are using the linked Supabase project in this repo, you can set it with:

```bash
supabase secrets set GOOGLE_AI_STUDIO_API_KEY=your_google_ai_studio_api_key --project-ref jsvjgwkarnckgrceaepi
```

### Install and run

```bash
git clone https://github.com/shahzaibs-web/engineer-connect-prototype.git
cd engineer-connect-prototype
npm install
npx expo start
```

Use `npx expo start --tunnel` if you need to open the app from another network.

### Packaging and release

For a production build, use Expo Application Services (EAS). Keep these rules:

- `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` belong in the app bundle. They are public client values and must be available in the packaged app.
- `GOOGLE_AI_STUDIO_API_KEY` must stay in Supabase as an Edge Function secret. Do not put it in the Expo app or in `EXPO_PUBLIC_*` variables.
- Never ship the Supabase service-role key in the app. Only use the anon key on the client.

Recommended build flow:

```bash
npm install -g eas-cli
eas login
eas build:configure
```

Then create a build profile in `eas.json` and inject your public client env vars through EAS build secrets or your CI environment.

For example:

```bash
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value https://your-project.supabase.co
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value your_anon_key
```

Build the app with:

```bash
eas build -p android
eas build -p ios
```

The Gemini triage function continues to read `GOOGLE_AI_STUDIO_API_KEY` from Supabase secrets, so the packaged app only talks to your Supabase Edge Function and never sees the AI key.

### APK build path

After the project is linked in EAS, build the Android APK with:

```bash
npm run build:apk
```

If EAS has not been configured yet, run this once first:

```bash
npx eas-cli build:configure
```

Use the generated APK from the `preview` profile for direct install and testing.

---

## Supabase schema expectations

The app expects these core tables and fields:

- `profiles`: `id`, `name`, `phone`, `role`, `trade`, `cnic`, `city`, `address`, `experience_years`, `is_online`, `rating`, `total_jobs`
- `jobs`: `id`, `created_at`, `customer_id`, `engineer_id`, `title`, `trade`, `status`, `quoted_amount`, `address`, `triage_brief`, `completion_photo_url`
- `reviews`: `job_id`, `engineer_id`, `customer_id`, `rating`, `tags`, `comment`

The engineer accept flow also expects the `accept_job` RPC to exist.

---

## Project structure

```text
src/
├── components/       Reusable UI building blocks
├── mock/             Small visual-only demo data that remains in a few places
├── navigation/       Root, customer, and engineer navigators
├── screens/          Auth, customer, and engineer screens
├── supabaseClient.js Supabase client wrapper with safe fallback behavior
└── utils/            Shared helpers like the Expo logger
```

---

## Notes

- This repo started as a visual prototype and has been upgraded into a usable Supabase-backed demo.
- The UI still uses mock data in a few non-critical places, but the core customer and engineer workflows now persist to Supabase.
- The app is optimized for demoing the full service lifecycle end to end.

---

## Overview video (hackathon)

Planning to record a short overview/demo? Follow the assets in `docs/video` for a ready-to-read script and a concise recording checklist.

- Quick start: run the app with `npm install` then `npx expo start` and open on a phone via Expo Go or the web player.
- Recommended demo length: 2–4 minutes focusing on role selection, triage chat, job creation, and engineer accept flow.
- Colors & tokens: see the project color reference at [src/theme/color-codes.md](src/theme/color-codes.md#L1).

See `docs/video/overview-script.md` and `docs/video/demo-checklist.md` for ready-to-use talking points and a step-by-step recording checklist.
