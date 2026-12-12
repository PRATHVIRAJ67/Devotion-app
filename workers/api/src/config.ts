import { z } from 'zod';

/** Worker vars/secrets, validated once per isolate. */
export const ConfigSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']),
  ALLOWED_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    )
    .pipe(z.array(z.url())),
});

export type Config = z.infer<typeof ConfigSchema>;

/** Raw bindings as Cloudflare passes them to the Worker. */
export type Bindings = Readonly<Record<string, unknown>>;

export interface AppEnv {
  Bindings: Bindings;
  Variables: {
    config: Config;
    requestId: string;
  };
}

let cached: { source: Bindings; config: Config } | undefined;

export function loadConfig(bindings: Bindings): Config {
  if (cached?.source === bindings) return cached.config;
  const result = ConfigSchema.safeParse(bindings);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.') || '(root)');
    throw new ConfigError(`Invalid Worker configuration: ${[...new Set(fields)].join(', ')}`);
  }
  cached = { source: bindings, config: result.data };
  return result.data;
}

export class ConfigError extends Error {
  override readonly name = 'ConfigError';
}
