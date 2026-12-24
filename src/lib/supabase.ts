import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DatabaseHealth } from '../types/index.ts';

let client: SupabaseClient | null = null;
let cachedConfig: { url: string; anonKey: string } | null = null;
let initPromise: Promise<DatabaseHealth> | null = null;

function createSupabaseInstance(url: string, anonKey: string): SupabaseClient {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'bookbridge-supabase-auth',
    },
  });
}

// Initialize immediately if Vite env vars are present at build/dev time
const envUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const envAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

if (envUrl && envAnonKey) {
  cachedConfig = { url: envUrl, anonKey: envAnonKey };
  client = createSupabaseInstance(envUrl, envAnonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  return client;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(client && cachedConfig);
}

export async function ensureSupabaseInitialized(): Promise<DatabaseHealth> {
  if (initPromise) return initPromise;

  initPromise = (async (): Promise<DatabaseHealth> => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();

      if (!client && data?.supabase?.url && data?.supabase?.anonKey) {
        cachedConfig = {
          url: String(data.supabase.url).trim(),
          anonKey: String(data.supabase.anonKey).trim(),
        };
        client = createSupabaseInstance(cachedConfig.url, cachedConfig.anonKey);
      }

      if (data?.database) {
        return data.database as DatabaseHealth;
      }
    } catch {
      // Fallback to client-side check if /api/health fails
    }

    if (!client) {
      return {
        configured: false,
        connected: false,
        state: 'unconfigured',
        dbName: 'Supabase PostgreSQL',
        message: 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not configured yet.',
      };
    }

    const { error } = await client.from('books').select('id', { count: 'exact', head: true });
    if (error) {
      const missingTable = error.code === '42P01' || error.message.toLowerCase().includes('relation');
      const needsGrants = error.code === '42501' || error.message.toLowerCase().includes('permission denied');
      return {
        configured: true,
        connected: false,
        state: missingTable ? 'schema_missing' : needsGrants ? 'permission_denied' : 'error',
        dbName: 'Supabase PostgreSQL',
        message: missingTable
          ? 'Supabase is reachable, but database tables have not been created yet. Run supabase/schema.sql in the Supabase SQL Editor.'
          : needsGrants
            ? 'Supabase tables exist, but role grants (anon/authenticated) are missing. Run the GRANT statements at the bottom of supabase/schema.sql in the SQL Editor.'
            : error.message,
      };
    }

    return {
      configured: true,
      connected: true,
      state: 'connected',
      dbName: 'Supabase PostgreSQL',
      message: 'Connected to Supabase PostgreSQL.',
    };
  })();

  const result = await initPromise;
  initPromise = null;
  return result;
}
