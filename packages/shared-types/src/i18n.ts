import { z } from 'zod';

import type { ContentLanguage } from './enums';

/**
 * Localised text stored in `*_i18n` jsonb columns. English is required (the database enforces
 * the same rule); every other language is optional and falls back to English.
 */
export const I18nText = z.object({
  en: z.string().min(1),
  hi: z.string().min(1).optional(),
  kn: z.string().min(1).optional(),
  ta: z.string().min(1).optional(),
  te: z.string().min(1).optional(),
  mr: z.string().min(1).optional(),
  sa: z.string().min(1).optional(),
  tcy: z.string().min(1).optional(),
});
export type I18nText = z.infer<typeof I18nText>;

/** Picks the text for `language`, falling back to English. */
export function localize(text: I18nText, language: ContentLanguage): string {
  return text[language] ?? text.en;
}
