import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

import {
  COLOR_SCHEMES,
  COLOR_TOKENS,
  MIN_BODY_TEXT_CONTRAST,
  TEXT_CONTRAST_PAIRS,
  contrastRatio,
  cssVariables,
  hexToRgbChannels,
  relativeLuminance,
  tokens,
} from './index';

interface TailwindPreset {
  theme: { extend: { colors: Record<string, string>; fontFamily: Record<string, string[]> } };
  rootVariables: (scheme: string) => Record<string, string>;
}

const require = createRequire(import.meta.url);
const preset = require('../tailwind-preset.cjs') as TailwindPreset;

describe('colour maths', () => {
  it('matches known WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    // #767676 on white is the classic "just passes AA" grey (4.54:1).
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('formats channels for NativeWind variables', () => {
    expect(hexToRgbChannels('#FBF7F0')).toBe('251 247 240');
    expect(() => hexToRgbChannels('#FFF')).toThrow();
  });
});

describe('palettes', () => {
  it('defines every colour token in every scheme with valid hex', () => {
    for (const scheme of COLOR_SCHEMES) {
      expect(Object.keys(tokens.color[scheme]).sort()).toEqual([...COLOR_TOKENS].sort());
      for (const token of COLOR_TOKENS) {
        expect(tokens.color[scheme][token]).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });

  it('keeps the spec colours from the design brief', () => {
    expect(tokens.color.light).toMatchObject({
      bg: '#FBF7F0',
      surface: '#FFFFFF',
      'surface-muted': '#F3ECE0',
      text: '#1C1A17',
      'text-muted': '#6B6357',
      primary: '#E0701F',
      accent: '#C9A227',
      'sacred-red': '#B23A2E',
    });
    expect(tokens.color.dark).toMatchObject({
      bg: '#0E0F1A',
      surface: '#171928',
      'surface-muted': '#1F2235',
      text: '#F4EFE6',
      'text-muted': '#A9A3B8',
      primary: '#F08A3C',
      accent: '#D9B54A',
    });
    expect(tokens.color.night.bg).toBe('#07080F');
  });

  describe.each(COLOR_SCHEMES)('%s scheme', (scheme) => {
    it.each(TEXT_CONTRAST_PAIRS)(`%s on %s reaches ${MIN_BODY_TEXT_CONTRAST}:1`, (fg, bg) => {
      const palette = tokens.color[scheme];
      const ratio = contrastRatio(palette[fg], palette[bg]);
      expect(
        ratio,
        `${fg} ${palette[fg]} on ${bg} ${palette[bg]} = ${ratio.toFixed(2)}`,
      ).toBeGreaterThanOrEqual(MIN_BODY_TEXT_CONTRAST);
    });
  });
});

describe('tailwind preset', () => {
  it('exposes every colour token as a CSS-variable colour', () => {
    for (const token of COLOR_TOKENS) {
      expect(preset.theme.extend.colors[token]).toBe(`rgb(var(--color-${token}) / <alpha-value>)`);
    }
  });

  it('generates the same variables as the TypeScript API', () => {
    for (const scheme of COLOR_SCHEMES) {
      expect(preset.rootVariables(scheme)).toEqual(cssVariables(scheme));
    }
  });

  it('maps every font family token', () => {
    for (const [name, family] of Object.entries(tokens.fontFamily)) {
      expect(preset.theme.extend.fontFamily[name]).toEqual([family]);
    }
  });
});
