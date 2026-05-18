import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const envMissingError = new Error(
  'Supabase env missing: set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY'
);

const createQueryStub = () => {
  const stub = {
    select: () => stub,
    insert: () => stub,
    update: () => stub,
    delete: () => stub,
    upsert: () => stub,
    eq: () => stub,
    not: () => stub,
    order: () => stub,
    limit: () => stub,
    single: async () => ({ data: null, error: envMissingError }),
    maybeSingle: async () => ({ data: null, error: envMissingError }),
  };

  return stub;
};

const createSafeClient = () => ({
  auth: {
    getUser: async () => ({ data: { user: null }, error: envMissingError }),
    signUp: async () => ({
      data: null,
      error: envMissingError,
    }),
    signInWithPassword: async () => ({
      data: null,
      error: envMissingError,
    }),
  },
  from: () => createQueryStub(),
  rpc: async () => ({ data: null, error: envMissingError }),
  functions: {
    invoke: async () => ({ data: null, error: envMissingError }),
  },
  channel: () => ({
    on: () => ({
      subscribe: () => ({}),
    }),
    subscribe: () => ({}),
  }),
  removeChannel: () => {},
});

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : createSafeClient();

  export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);