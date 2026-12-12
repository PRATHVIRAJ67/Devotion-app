/**
 * Observance rules as data. The shape mirrors the `vrat_rules` table (key, tithi[], masa, kaal,
 * tradition_scope) plus the engine's `method` and `tie`, so the Worker can load rows from Supabase
 * and the app can ship this default set for offline use.
 */

export const KAALS = [
  'sunrise',
  'arunodaya',
  'madhyahna',
  'aparahna',
  'pradosh',
  'nishita',
  'moonrise',
] as const;
export type Kaal = (typeof KAALS)[number];

export const TRADITION_SCOPES = ['all', 'amanta', 'purnimanta', 'smarta', 'vaishnava'] as const;
export type TraditionScope = (typeof TRADITION_SCOPES)[number];

/**
 * - `kaal`: observe on the day the tithi prevails at the rule's kaal (instant or window).
 * - `ekadashi`: Smarta / Vaishnava rules, Mahadwadashi cases and the Parana window.
 * - `panchami-viddha`: prefer the day Shashthi begins between sunrise and sunset (Skanda Shashthi).
 */
export type VratMethod = 'kaal' | 'ekadashi' | 'panchami-viddha';

export interface VratRule {
  key: string;
  name: string;
  /** Tithi numbers 1–30 (1–15 Shukla, 16–30 Krishna). */
  tithi: readonly number[];
  /** Amanta month name (see MASAS) for annual festivals; omitted for monthly vrats. */
  masa?: string;
  kaal: Kaal;
  method: VratMethod;
  traditionScope: TraditionScope;
  /** If the tithi qualifies on two days: the earlier (default) or the later one. */
  tie?: 'first' | 'second';
  /** Rule varies between traditions; the UI says so. */
  traditionDependent?: boolean;
  festival?: boolean;
}

export const VRAT_RULES: readonly VratRule[] = [
  {
    key: 'ekadashi',
    name: 'Ekadashi',
    tithi: [11, 26],
    kaal: 'sunrise',
    method: 'ekadashi',
    traditionScope: 'all',
  },
  {
    key: 'sankashti_chaturthi',
    name: 'Sankashti Chaturthi',
    tithi: [19],
    kaal: 'moonrise',
    method: 'kaal',
    traditionScope: 'all',
  },
  {
    key: 'vinayaka_chaturthi',
    name: 'Vinayaka Chaturthi',
    tithi: [4],
    kaal: 'madhyahna',
    method: 'kaal',
    traditionScope: 'all',
  },
  {
    key: 'pradosh',
    name: 'Pradosh',
    tithi: [13, 28],
    kaal: 'pradosh',
    method: 'kaal',
    traditionScope: 'all',
  },
  {
    key: 'shashthi',
    name: 'Skanda Shashthi',
    tithi: [6],
    kaal: 'sunrise',
    method: 'panchami-viddha',
    traditionScope: 'all',
    traditionDependent: true,
  },
  {
    key: 'amavasya',
    name: 'Amavasya',
    tithi: [30],
    kaal: 'sunrise',
    method: 'kaal',
    traditionScope: 'all',
  },
  {
    key: 'purnima',
    name: 'Purnima',
    tithi: [15],
    kaal: 'sunrise',
    method: 'kaal',
    traditionScope: 'all',
  },
  {
    key: 'masik_shivaratri',
    name: 'Masik Shivaratri',
    tithi: [29],
    kaal: 'nishita',
    method: 'kaal',
    traditionScope: 'all',
  },
  {
    key: 'maha_shivaratri',
    name: 'Maha Shivaratri',
    tithi: [29],
    masa: 'Magha',
    kaal: 'nishita',
    method: 'kaal',
    traditionScope: 'all',
    festival: true,
  },
  {
    key: 'ugadi',
    name: 'Ugadi / Gudi Padwa',
    tithi: [1],
    masa: 'Chaitra',
    kaal: 'sunrise',
    method: 'kaal',
    traditionScope: 'all',
    festival: true,
  },
  {
    key: 'rama_navami',
    name: 'Rama Navami',
    tithi: [9],
    masa: 'Chaitra',
    kaal: 'madhyahna',
    method: 'kaal',
    traditionScope: 'all',
    festival: true,
  },
  {
    key: 'ganesh_chaturthi',
    name: 'Ganesh Chaturthi',
    tithi: [4],
    masa: 'Bhadrapada',
    kaal: 'madhyahna',
    method: 'kaal',
    traditionScope: 'all',
    festival: true,
  },
  {
    key: 'navaratri',
    name: 'Navaratri begins',
    tithi: [1],
    masa: 'Ashwin',
    kaal: 'sunrise',
    method: 'kaal',
    traditionScope: 'all',
    festival: true,
  },
  {
    key: 'diwali_lakshmi_puja',
    name: 'Diwali (Lakshmi Puja)',
    tithi: [30],
    masa: 'Ashwin',
    kaal: 'pradosh',
    method: 'kaal',
    traditionScope: 'all',
    festival: true,
  },
  {
    key: 'skanda_shashthi',
    name: 'Skanda Shashthi (Soorasamharam)',
    tithi: [6],
    masa: 'Kartika',
    kaal: 'sunrise',
    method: 'panchami-viddha',
    traditionScope: 'all',
    traditionDependent: true,
    festival: true,
  },
  {
    key: 'subrahmanya_shashthi',
    name: 'Subrahmanya Shashthi',
    tithi: [6],
    masa: 'Margashirsha',
    kaal: 'sunrise',
    method: 'panchami-viddha',
    traditionScope: 'all',
    traditionDependent: true,
    festival: true,
  },
];
