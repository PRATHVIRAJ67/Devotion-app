import type { ApiError, HealthResponse } from '@mantra/shared-types';
import type { Context } from 'hono';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { requestId } from 'hono/request-id';
import { secureHeaders } from 'hono/secure-headers';

import pkg from '../package.json';
import type { AppEnv } from './config';
import { ConfigError, loadConfig } from './config';

export const SERVICE_NAME = 'mantra-api';
export const VERSION = pkg.version;

function errorBody(code: string, message: string): ApiError {
  return { error: { code, message } };
}

function health(c: Context<AppEnv>): HealthResponse {
  return {
    status: 'ok',
    service: SERVICE_NAME,
    version: VERSION,
    environment: c.get('config').APP_ENV,
    time: new Date().toISOString(),
  };
}

const v1 = new Hono<AppEnv>().get('/health', (c) => c.json(health(c), 200));

export const app = new Hono<AppEnv>()
  .use(requestId())
  .use(async (c, next) => {
    c.set('config', loadConfig(c.env));
    await next();
  })
  .use(secureHeaders())
  .use(
    cors({
      origin: (origin, c: Context<AppEnv>) =>
        c.get('config').ALLOWED_ORIGINS.includes(origin) ? origin : null,
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type'],
      exposeHeaders: ['X-Request-Id'],
      maxAge: 86_400,
    }),
  )
  .get('/', (c) =>
    c.json(
      { service: SERVICE_NAME, version: VERSION, docs: 'https://mantrapujacalendar.com' },
      200,
    ),
  )
  .get('/health', (c) => c.json(health(c), 200))
  .route('/v1', v1);

app.notFound((c) =>
  c.json(errorBody('not_found', `No route for ${c.req.method} ${c.req.path}`), 404),
);

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json(errorBody('http_error', err.message || 'Request failed'), err.status);
  }
  if (err instanceof ConfigError) {
    console.error(err.message);
    return c.json(errorBody('config_error', 'Service is misconfigured'), 500);
  }
  console.error('Unhandled error', err);
  return c.json(errorBody('internal_error', 'Something went wrong'), 500);
});

/** Route types for the app's typed client: `hc<AppType>(API_URL)`. */
export type AppType = typeof app;
