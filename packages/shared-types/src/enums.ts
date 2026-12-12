import { z } from 'zod';

/**
 * Domain enums shared by app, Workers and database. Each list must match the CHECK constraint of
 * the column named next to it; supabase/tests/enums.test.ts fails if they drift.
 */

/** UI languages — profiles.language */
export const UI_LANGUAGES = ['en', 'hi', 'kn', 'ta', 'te', 'mr', 'sa'] as const;
export const UiLanguage = z.enum(UI_LANGUAGES);
export type UiLanguage = z.infer<typeof UiLanguage>;

/** Content languages: UI languages + Tulu (lyrics/meanings only). */
export const CONTENT_LANGUAGES = [...UI_LANGUAGES, 'tcy'] as const;
export const ContentLanguage = z.enum(CONTENT_LANGUAGES);
export type ContentLanguage = z.infer<typeof ContentLanguage>;

/** Lunar month system — profiles.tradition, family_events.tradition */
export const TRADITIONS = ['amanta', 'purnimanta'] as const;
export const Tradition = z.enum(TRADITIONS);
export type Tradition = z.infer<typeof Tradition>;

/** Ekadashi observance school — profiles.ekadashi_school */
export const EKADASHI_SCHOOLS = ['smarta', 'vaishnava'] as const;
export const EkadashiSchool = z.enum(EKADASHI_SCHOOLS);
export type EkadashiSchool = z.infer<typeof EkadashiSchool>;

/** vrat_rules.paksha, panchang_days.paksha */
export const PAKSHAS = ['shukla', 'krishna'] as const;
export const Paksha = z.enum(PAKSHAS);
export type Paksha = z.infer<typeof Paksha>;

/** Time window a vrat rule is evaluated at — vrat_rules.kaal */
export const KAALS = [
  'sunrise',
  'arunodaya',
  'madhyahna',
  'aparahna',
  'pradosh',
  'nishita',
  'moonrise',
] as const;
export const Kaal = z.enum(KAALS);
export type Kaal = z.infer<typeof Kaal>;

/** vrat_rules.tradition_scope */
export const TRADITION_SCOPES = ['all', 'amanta', 'purnimanta', 'smarta', 'vaishnava'] as const;
export const TraditionScope = z.enum(TRADITION_SCOPES);
export type TraditionScope = z.infer<typeof TraditionScope>;

/** mantras.category */
export const MANTRA_CATEGORIES = [
  'mantra',
  'stotra',
  'chalisa',
  'aarti',
  'sahasranama',
  'puja_step',
] as const;
export const MantraCategory = z.enum(MANTRA_CATEGORIES);
export type MantraCategory = z.infer<typeof MantraCategory>;

/** mantras.source_type — 'self_hosted' is reserved for licensed audio on R2. */
export const MEDIA_SOURCE_TYPES = ['youtube', 'self_hosted'] as const;
export const MediaSourceType = z.enum(MEDIA_SOURCE_TYPES);
export type MediaSourceType = z.infer<typeof MediaSourceType>;

/** playlists.kind */
export const PLAYLIST_KINDS = ['commute', 'sleep', 'morning', 'festival'] as const;
export const PlaylistKind = z.enum(PLAYLIST_KINDS);
export type PlaylistKind = z.infer<typeof PlaylistKind>;

/** family_events.kind */
export const FAMILY_EVENT_KINDS = ['birthday', 'shraddha', 'anniversary'] as const;
export const FamilyEventKind = z.enum(FAMILY_EVENT_KINDS);
export type FamilyEventKind = z.infer<typeof FamilyEventKind>;

/** circle_members.role */
export const CIRCLE_ROLES = ['owner', 'admin', 'member'] as const;
export const CircleRole = z.enum(CIRCLE_ROLES);
export type CircleRole = z.infer<typeof CircleRole>;

/** push_tokens.platform */
export const PUSH_PLATFORMS = ['ios', 'android', 'web'] as const;
export const PushPlatform = z.enum(PUSH_PLATFORMS);
export type PushPlatform = z.infer<typeof PushPlatform>;

/** sankalpas.status */
export const SANKALPA_STATUSES = ['active', 'completed', 'abandoned'] as const;
export const SankalpaStatus = z.enum(SANKALPA_STATUSES);
export type SankalpaStatus = z.infer<typeof SankalpaStatus>;

/** content_reports.kind */
export const CONTENT_REPORT_KINDS = [
  'lyrics',
  'meaning',
  'phonetic',
  'timing',
  'video',
  'other',
] as const;
export const ContentReportKind = z.enum(CONTENT_REPORT_KINDS);
export type ContentReportKind = z.infer<typeof ContentReportKind>;
