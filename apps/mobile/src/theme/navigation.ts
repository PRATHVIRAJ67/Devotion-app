import type { ColorPalette, ColorScheme } from '@mantra/ui';
import { DarkTheme, DefaultTheme } from 'expo-router';

export type NavigationTheme = typeof DefaultTheme;

/** React Navigation theme built from design tokens, so headers, tab bars and cards match. */
export function navigationTheme(scheme: ColorScheme, colors: ColorPalette): NavigationTheme {
  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  return {
    ...base,
    dark: scheme !== 'light',
    colors: {
      ...base.colors,
      primary: colors['primary-text'],
      background: colors.bg,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors['sacred-red'],
    },
  };
}
