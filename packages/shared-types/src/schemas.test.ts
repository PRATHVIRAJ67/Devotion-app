import { describe, expect, it } from 'vitest';

import {
  ApiError,
  CONTENT_LANGUAGES,
  HealthResponse,
  I18nText,
  UI_LANGUAGES,
  localize,
} from './index';

describe('I18nText', () => {
  it('requires English', () => {
    expect(I18nText.safeParse({ hi: 'हनुमान चालीसा' }).success).toBe(false);
    expect(I18nText.safeParse({ en: '' }).success).toBe(false);
    expect(I18nText.parse({ en: 'Hanuman Chalisa', hi: 'हनुमान चालीसा' })).toEqual({
      en: 'Hanuman Chalisa',
      hi: 'हनुमान चालीसा',
    });
  });

  it('falls back to English for missing languages', () => {
    const text = I18nText.parse({ en: 'Shiva', kn: 'ಶಿವ' });
    expect(localize(text, 'kn')).toBe('ಶಿವ');
    expect(localize(text, 'ta')).toBe('Shiva');
  });
});

describe('languages', () => {
  it('adds only Tulu on top of the UI languages for content', () => {
    expect(
      CONTENT_LANGUAGES.filter((l) => !(UI_LANGUAGES as readonly string[]).includes(l)),
    ).toEqual(['tcy']);
  });
});

describe('API contracts', () => {
  it('parses a health response', () => {
    const body = {
      status: 'ok',
      service: 'mantra-api',
      version: '0.1.0',
      environment: 'development',
      time: '2026-12-12T12:00:00.000Z',
    };
    expect(HealthResponse.parse(body)).toEqual(body);
    expect(HealthResponse.safeParse({ ...body, time: 'yesterday' }).success).toBe(false);
  });

  it('parses an error envelope', () => {
    expect(
      ApiError.safeParse({ error: { code: 'not_found', message: 'No such route' } }).success,
    ).toBe(true);
    expect(ApiError.safeParse({ message: 'flat' }).success).toBe(false);
  });
});
