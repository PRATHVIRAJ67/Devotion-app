import raw from '../tokens.json';

/** Calm Temple design tokens. `tokens.json` is the single source of truth; this file only types it. */

export const COLOR_SCHEMES = ['light', 'dark', 'night'] as const;
export type ColorScheme = (typeof COLOR_SCHEMES)[number];

export type ColorToken =
  | 'bg'
  | 'surface'
  | 'surface-muted'
  | 'border'
  | 'text'
  | 'text-muted'
  | 'primary'
  | 'primary-text'
  | 'on-primary'
  | 'accent'
  | 'sacred-red'
  | 'success'
  | 'warning'
  | 'danger';

export type ColorPalette = Readonly<Record<ColorToken, string>>;

export type FontFamilyToken =
  | 'sans'
  | 'sans-medium'
  | 'sans-semibold'
  | 'display'
  | 'deva'
  | 'deva-semibold'
  | 'deva-serif'
  | 'deva-serif-semibold'
  | 'kannada'
  | 'tamil'
  | 'telugu';

export type FontSizeToken = 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';

export interface Tokens {
  readonly color: Readonly<Record<ColorScheme, ColorPalette>>;
  readonly fontFamily: Readonly<Record<FontFamilyToken, string>>;
  readonly fontSize: Readonly<Record<FontSizeToken, number>>;
  readonly lineHeightRatio: { readonly latin: number; readonly indic: number };
  readonly spacing: { readonly grid: number; readonly screen: number };
  readonly radius: { readonly card: number; readonly sheet: number; readonly pill: number };
  readonly motion: { readonly fast: number; readonly base: number; readonly slow: number };
  readonly minHitTarget: number;
  readonly lyrics: {
    readonly defaultSize: number;
    readonly minSize: number;
    readonly maxSize: number;
    readonly activeScale: number;
    readonly pastOpacity: number;
  };
  readonly patternOpacity: number;
}

// Assigning to the explicit interface makes a missing or misspelled key in tokens.json a type error.
export const tokens: Tokens = raw;

export const COLOR_TOKENS = Object.keys(tokens.color.light) as ColorToken[];
