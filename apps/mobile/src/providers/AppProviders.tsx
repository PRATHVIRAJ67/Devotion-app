import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bindQueryFocusToAppState, createQueryClient } from '@/lib/query';
import { navigationTheme } from '@/theme/navigation';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

function NavigationTheme({ children }: { children: ReactNode }) {
  const { scheme, colors } = useTheme();
  return (
    <NavigationThemeProvider value={navigationTheme(scheme, colors)}>
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
      {children}
    </NavigationThemeProvider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  useEffect(() => bindQueryFocusToAppState(), []);

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <NavigationTheme>{children}</NavigationTheme>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
