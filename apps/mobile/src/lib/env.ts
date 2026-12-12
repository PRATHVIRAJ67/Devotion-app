import { z } from 'zod';

/*
 * Public runtime config. Only the Supabase anon/publishable key and the public Worker URL may ship
 * in the app — never service-role keys or API secrets.
 *
 * Each consumer validates only the keys it needs, so the API works before a Supabase project is
 * set up, and the other way round.
 */

export const ApiEnvSchema = z.object({
  EXPO_PUBLIC_API_URL: z.url(),
});

export const SupabaseEnvSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.url(),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
});

export type ApiEnv = z.infer<typeof ApiEnvSchema>;
export type SupabaseEnv = z.infer<typeof SupabaseEnvSchema>;

type EnvSource = Record<string, string | undefined>;

function parseEnv<S extends z.ZodType>(schema: S, source: EnvSource): z.output<S> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
    throw new Error(
      `Missing or invalid app config: ${keys.join(', ')}. Run \`pnpm setup:env\` from the repo root (it copies .env.example to apps/mobile/.env.local), fill it in, and restart Metro.`,
    );
  }
  return result.data;
}

export const parseApiEnv = (source: EnvSource): ApiEnv => parseEnv(ApiEnvSchema, source);
export const parseSupabaseEnv = (source: EnvSource): SupabaseEnv =>
  parseEnv(SupabaseEnvSchema, source);

// Expo inlines EXPO_PUBLIC_* only for literal `process.env.X` reads, so the reads stay spelled out.
let apiEnv: ApiEnv | undefined;
let supabaseEnv: SupabaseEnv | undefined;

export function getApiEnv(): ApiEnv {
  apiEnv ??= parseApiEnv({ EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL });
  return apiEnv;
}

export function getSupabaseEnv(): SupabaseEnv {
  supabaseEnv ??= parseSupabaseEnv({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  });
  return supabaseEnv;
}
