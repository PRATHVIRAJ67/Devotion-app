import { createMMKV } from 'react-native-mmkv';

/** Fast synchronous key-value storage (settings, auth session, query cache). */
export const storage = createMMKV({ id: 'mantra-puja-calendar' });

/** Storage adapter in the shape supabase-js expects for persisting the auth session. */
export const authStorage = {
  getItem: (key: string): string | null => storage.getString(key) ?? null,
  setItem: (key: string, value: string): void => {
    storage.set(key, value);
  },
  removeItem: (key: string): void => {
    storage.remove(key);
  },
};
