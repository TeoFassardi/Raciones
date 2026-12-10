import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { sessionStorageKey, type SessionProfile } from './demo';

const clients = new Map<SessionProfile, SupabaseClient>();
const authentications = new Map<SessionProfile, ReturnType<typeof loadSession>>();

export function browserClient(profile: SessionProfile = 'default') {
  const existing = clients.get(profile);
  if (existing) return existing;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Falta configurar Supabase para conectar con los pedidos.');
  const storageKey = sessionStorageKey(url, profile);
  const client = createClient(url, key, storageKey ? { auth: { storageKey, detectSessionInUrl: false } } : undefined);
  clients.set(profile, client);
  return client;
}

async function loadSession(profile: SessionProfile) {
  const supabase = browserClient(profile);
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (data.session) return data.session;
  const result = await supabase.auth.signInAnonymously();
  if (result.error || !result.data.session) throw result.error ?? new Error('No se pudo iniciar la sesión.');
  return result.data.session;
}

export function session(profile: SessionProfile = 'default') {
  const existing = authentications.get(profile);
  if (existing) return existing;
  const authentication = loadSession(profile).finally(() => { authentications.delete(profile); });
  authentications.set(profile, authentication);
  return authentication;
}
