import type { AppType } from '@mantra/api';
import { HealthResponse } from '@mantra/shared-types';
import { hc } from 'hono/client';

import { getApiEnv } from './env';

type ApiClient = ReturnType<typeof hc<AppType>>;

let client: ApiClient | undefined;

/** Typed RPC client for the API Worker; routes and payloads are inferred from the Worker's code. */
export function getApi(): ApiClient {
  client ??= hc<AppType>(getApiEnv().EXPO_PUBLIC_API_URL);
  return client;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await getApi().v1.health.$get();
  if (!res.ok) throw new Error(`Health check failed with HTTP ${res.status}`);
  return HealthResponse.parse(await res.json());
}
