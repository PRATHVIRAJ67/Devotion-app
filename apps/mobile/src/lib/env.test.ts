import { parseApiEnv, parseSupabaseEnv } from './env';

const supabase = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://abcdefgh.supabase.co',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'sb_publishable_0123456789abcdef',
};
const api = { EXPO_PUBLIC_API_URL: 'https://api.mantrapujacalendar.com' };

describe('parseApiEnv', () => {
  it('accepts the API URL and ignores unrelated keys', () => {
    expect(parseApiEnv({ ...api, ...supabase })).toEqual(api);
  });

  it('does not require Supabase config', () => {
    expect(parseApiEnv({ ...api, EXPO_PUBLIC_SUPABASE_ANON_KEY: '' })).toEqual(api);
  });

  it('rejects a missing or invalid URL and says how to fix it', () => {
    expect(() => parseApiEnv({ EXPO_PUBLIC_API_URL: 'not a url' })).toThrow(
      /EXPO_PUBLIC_API_URL.*pnpm setup:env/,
    );
    expect(() => parseApiEnv({})).toThrow(/EXPO_PUBLIC_API_URL/);
  });
});

describe('parseSupabaseEnv', () => {
  it('accepts a complete Supabase config', () => {
    expect(parseSupabaseEnv({ ...supabase, ...api })).toEqual(supabase);
  });

  it('names every missing or invalid key', () => {
    expect(() =>
      parseSupabaseEnv({ EXPO_PUBLIC_SUPABASE_URL: 'nope', EXPO_PUBLIC_SUPABASE_ANON_KEY: '' }),
    ).toThrow(/EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY/);
  });
});
