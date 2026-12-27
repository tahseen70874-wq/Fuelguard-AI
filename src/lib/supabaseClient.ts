import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isValidSupabaseUrl, normalizeSupabaseUrl } from '../utils/authLogic';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const normalizedUrl = normalizeSupabaseUrl(rawUrl);
const trimmedAnonKey = rawAnonKey?.trim() ?? '';

export const isSupabaseConfigured =
  isValidSupabaseUrl(normalizedUrl) && trimmedAnonKey.length > 0;

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a configured Supabase browser client using only the public anon key,
 * or null when Supabase environment variables are not configured.
 *
 * Notice: pass `persistSession` intentionally per client lifecycle. Never store
 * passwords in localStorage or sessionStorage.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(normalizedUrl, trimmedAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    });
  }
  return cachedClient;
}
