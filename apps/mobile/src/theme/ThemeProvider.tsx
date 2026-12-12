import type { ColorPalette, ColorScheme } from '@mantra/ui';
import { COLOR_SCHEMES, cssVariables, tokens } from '@mantra/ui';
import { useColorScheme, vars } from 'nativewind';
import type { ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

interface ThemeValue {
  scheme: ColorScheme;
  /** Hex values for places that need raw colours (icons, navigation, status bar). */
  colors: ColorPalette;
}

const SCHEME_VARS = Object.fromEntries(
  COLOR_SCHEMES.map((scheme) => [scheme, vars(cssVariables(scheme))]),
) as Record<ColorScheme, ReturnType<typeof vars>>;

const ThemeContext = createContext<ThemeValue>({ scheme: 'light', colors: tokens.color.light });

interface ThemeProviderProps {
  /** Force a scheme for a subtree (e.g. 'night' on the sleep screen). Defaults to the system scheme. */
  scheme?: ColorScheme;
  children: ReactNode;
}

/**
 * Applies a palette as NativeWind CSS variables so `bg-bg`, `text-text-muted` … resolve to the
 * right colours, and exposes the same palette as hex values through `useTheme()`.
 */
export function ThemeProvider({ scheme: forced, children }: ThemeProviderProps) {
  const { colorScheme } = useColorScheme();
  const scheme: ColorScheme = forced ?? (colorScheme === 'dark' ? 'dark' : 'light');
  const value = useMemo(() => ({ scheme, colors: tokens.color[scheme] }), [scheme]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={[styles.fill, SCHEME_VARS[scheme]]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
