import { z } from 'zod';

/** GET /health and GET /v1/health on the API Worker. */
export const HealthResponse = z.object({
  status: z.literal('ok'),
  service: z.literal('mantra-api'),
  version: z.string().min(1),
  environment: z.enum(['development', 'staging', 'production']),
  time: z.iso.datetime(),
});
export type HealthResponse = z.infer<typeof HealthResponse>;

/** Every non-2xx JSON response from the API Worker. */
export const ApiError = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
