import { tokens } from '@mantra/ui';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import type { LucideIcon } from '@/components/icons';
import {
  AudioLinesIcon,
  CalendarDaysIcon,
  CircleDotIcon,
  ICON_STROKE,
  SunriseIcon,
  UserRoundIcon,
} from '@/components/icons';
import { useTheme } from '@/theme/ThemeProvider';

function tabIcon(Icon: LucideIcon) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon color={color} size={size} strokeWidth={ICON_STROKE} />;
  };
}

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors['primary-text'],
        tabBarInactiveTintColor: colors['text-muted'],
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: {
          fontFamily: tokens.fontFamily['sans-medium'],
          fontSize: tokens.fontSize.xs,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: tabIcon(SunriseIcon) }} />
      <Tabs.Screen
        name="calendar"
        options={{ title: 'Calendar', tabBarIcon: tabIcon(CalendarDaysIcon) }}
      />
      <Tabs.Screen
        name="chants"
        options={{ title: 'Chants', tabBarIcon: tabIcon(AudioLinesIcon) }}
      />
      <Tabs.Screen name="japa" options={{ title: 'Japa', tabBarIcon: tabIcon(CircleDotIcon) }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: tabIcon(UserRoundIcon) }} />
    </Tabs>
  );
}
