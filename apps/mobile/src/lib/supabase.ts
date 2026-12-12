import type { Database } from '@mantra/shared-types';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { getSupabaseEnv } from './env';
import { authStorage } from './storage';

let client: SupabaseClient<Database> | undefined;

/** Typed Supabase client (anon key + RLS), with the session persisted in MMKV. */
export function getSupabase(): SupabaseClient<Database> {
  if (client) return client;
  const env = getSupabaseEnv();
  const created = createClient<Database>(
    env.EXPO_PUBLIC_SUPABASE_URL,
    env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: {
        storage: authStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    },
  );

  // Refresh tokens only while the app is in the foreground.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void created.auth.startAutoRefresh();
    else void created.auth.stopAutoRefresh();
  });

  client = created;
  return created;
}
