import type { ColorScheme, ColorToken } from './tokens';
import { COLOR_TOKENS, tokens } from './tokens';

const HEX = /^#([0-9a-f]{6})$/i;

export function hexToRgb(hex: string): [number, number, number] {
  const match = HEX.exec(hex);
  if (!match?.[1]) throw new Error(`Invalid #RRGGBB colour: ${hex}`);
  const n = Number.parseInt(match[1], 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** "251 247 240" — the channel format NativeWind needs for `rgb(var(--x) / <alpha-value>)`. */
export function hexToRgbChannels(hex: string): string {
  return hexToRgb(hex).join(' ');
}

function channelToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.x relative luminance. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(channelToLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio, 1–21. */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

export type CssVariableName = `--color-${ColorToken}`;

/** CSS variables for one scheme, for NativeWind's `vars()` and the `:root` base layer. */
export function cssVariables(scheme: ColorScheme): Record<CssVariableName, string> {
  const palette = tokens.color[scheme];
  const entries = COLOR_TOKENS.map(
    (token) => [`--color-${token}`, hexToRgbChannels(palette[token])] as const,
  );
  return Object.fromEntries(entries) as Record<CssVariableName, string>;
}

/**
 * Foreground/background pairs that carry readable text. Every pair must reach WCAG AA
 * for body text (4.5:1) in every scheme — enforced by tests.
 */
export const TEXT_CONTRAST_PAIRS: ReadonlyArray<readonly [ColorToken, ColorToken]> = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text', 'surface-muted'],
  ['text-muted', 'bg'],
  ['text-muted', 'surface'],
  ['text-muted', 'surface-muted'],
  ['primary-text', 'bg'],
  ['primary-text', 'surface'],
  ['primary-text', 'surface-muted'],
  ['on-primary', 'primary'],
  ['danger', 'bg'],
  ['danger', 'surface'],
];

export const MIN_BODY_TEXT_CONTRAST = 4.5;
