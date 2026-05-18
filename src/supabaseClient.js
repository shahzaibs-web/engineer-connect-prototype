import { createClient } from '@supabase/supabase-js';
import { createLogger } from './utils/logger';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const logger = createLogger('Supabase');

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
    getUser: async () => {
      logger.warn('auth_getUser_stub', { reason: envMissingError.message });
      return { data: { user: null }, error: envMissingError };
    },
    signUp: async () => ({
      data: null,
      error: envMissingError,
    }),
    signInWithPassword: async () => ({
      data: null,
      error: envMissingError,
    }),
  },
  from: (table) => {
    logger.warn('from_stub', { table, reason: envMissingError.message });
    return createQueryStub();
  },
  rpc: async (name) => {
    logger.warn('rpc_stub', { name, reason: envMissingError.message });
    return { data: null, error: envMissingError };
  },
  functions: {
    invoke: async (name) => {
      logger.warn('function_invoke_stub', { name, reason: envMissingError.message });
      return { data: null, error: envMissingError };
    },
  },
  channel: () => ({
    on: () => ({
      subscribe: () => ({}),
    }),
    subscribe: () => ({}),
  }),
  removeChannel: () => {},
});

if (supabaseUrl && supabaseAnonKey) {
  logger.info('client_initialized', { env: 'configured', host: supabaseUrl.replace(/^https?:\/\//, '') });
} else {
  logger.warn('client_initialized', { env: 'missing', hasUrl: Boolean(supabaseUrl), hasAnonKey: Boolean(supabaseAnonKey) });
}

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