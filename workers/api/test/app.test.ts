import { ApiError, HealthResponse } from '@mantra/shared-types';
import { hc } from 'hono/client';
import { describe, expect, it, vi } from 'vitest';

import type { AppType } from '../src/app';
import { VERSION, app } from '../src/app';
import worker from '../src/index';

const env = {
  APP_ENV: 'development',
  ALLOWED_ORIGINS: 'http://localhost:8081, https://mantrapujacalendar.com',
};

describe('health', () => {
  it.each(['/health', '/v1/health'])('GET %s matches the shared contract', async (path) => {
    const res = await app.request(path, {}, env);
    expect(res.status).toBe(200);
    const body = HealthResponse.parse(await res.json());
    expect(body).toMatchObject({ status: 'ok', version: VERSION, environment: 'development' });
    expect(res.headers.get('X-Request-Id')).toBeTruthy();
  });

  it('is served through the exported Worker handler', async () => {
    const res = await worker.fetch(
      new Request('https://api.test/health'),
      env,
      {} as ExecutionContext,
    );
    expect(res.status).toBe(200);
  });

  it('works through the typed RPC client the app uses', async () => {
    const client = hc<AppType>('http://api.test', {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => app.request(input, init, env),
    });
    const res = await client.v1.health.$get();
    expect(res.ok).toBe(true);
    const body = await res.json();
    expect(body.service).toBe('mantra-api');
  });
});

describe('errors', () => {
  it('returns the error envelope for unknown routes', async () => {
    const res = await app.request('/nope', {}, env);
    expect(res.status).toBe(404);
    expect(ApiError.parse(await res.json()).error.code).toBe('not_found');
  });

  it('fails closed with a config error when vars are invalid', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const res = await app.request('/health', {}, { APP_ENV: 'prod-ish' });
      expect(res.status).toBe(500);
      expect(ApiError.parse(await res.json()).error.code).toBe('config_error');
      expect(log).toHaveBeenCalledWith(expect.stringContaining('APP_ENV'));
    } finally {
      log.mockRestore();
    }
  });
});

describe('CORS', () => {
  const preflight = (origin: string) =>
    app.request(
      '/v1/health',
      { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' } },
      env,
    );

  it('allows configured origins', async () => {
    const res = await preflight('https://mantrapujacalendar.com');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://mantrapujacalendar.com');
  });

  it('does not allow other origins', async () => {
    const res = await preflight('https://evil.example');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});
