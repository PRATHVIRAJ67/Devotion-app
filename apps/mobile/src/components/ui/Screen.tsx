import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from './cn';

interface ScreenProps {
  children: ReactNode;
  /** Wrap content in a ScrollView. */
  scroll?: boolean;
  className?: string;
}

/** Page container: ivory/night background, 20-px side padding, top safe-area inset. */
export function Screen({ children, scroll = false, className }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: insets.top + 16 };

  if (scroll) {
    return (
      <ScrollView
        className="flex-1 bg-bg"
        contentContainerClassName={cn('px-screen pb-10', className)}
        contentContainerStyle={padding}
      >
        {children}
      </ScrollView>
    );
  }
  return (
    <View className={cn('flex-1 bg-bg px-screen', className)} style={padding}>
      {children}
    </View>
  );
}
