import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Uses strictly the public anon / publishable key — NEVER a service-role key.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Return the active Supabase Auth access token, or null when signed out
 * or when Supabase env variables are not yet configured.
 */
export async function getAccessToken() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data?.session) return null;

    const session = data.session;
    const expiresAtMs = Number(session.expires_at || 0) * 1000;
    if (expiresAtMs && expiresAtMs <= Date.now() + 15000) {
      const { data: refreshed, error: refreshError } =
        await supabase.auth.refreshSession();
      if (refreshError || !refreshed?.session?.access_token) {
        return null;
      }
      return refreshed.session.access_token;
    }

    return session.access_token || null;
  } catch {
    return null;
  }
}

export default supabase;
