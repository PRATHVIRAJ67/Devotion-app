import Constants from 'expo-constants';
import { View } from 'react-native';

import { HeartHandshakeIcon, ICON_STROKE } from '@/components/icons';
import type { PillTone } from '@/components/ui';
import { AppText, Card, Pill, Screen, Skeleton } from '@/components/ui';
import { useApiHealth } from '@/hooks/useApiHealth';
import { useTheme } from '@/theme/ThemeProvider';

function ServerStatus() {
  const health = useApiHealth();
  if (health.isPending) return <Skeleton width={120} height={24} radius={12} />;
  const [label, tone]: [string, PillTone] = health.isSuccess
    ? [`Connected · API ${health.data.version}`, 'success']
    : ['Offline — panchang and lyrics still work', 'warning'];
  return <Pill label={label} tone={tone} />;
}

export default function MeScreen() {
  const { colors } = useTheme();

  return (
    <Screen scroll>
      <AppText variant="title" className="mb-6">
        Me
      </AppText>

      <Card className="mb-4">
        <View className="flex-row items-start">
          <View className="mr-3 mt-1">
            <HeartHandshakeIcon color={colors.primary} size={24} strokeWidth={ICON_STROKE} />
          </View>
          <View className="flex-1">
            <AppText variant="label" className="mb-1">
              Our promise
            </AppText>
            <AppText tone="muted">
              No ads from us during prayer — ever. Mantras, pujas and japa stay calm and
              clutter-free.
            </AppText>
          </View>
        </View>
      </Card>

      <Card>
        <AppText variant="label" className="mb-3">
          About
        </AppText>
        <AppText tone="muted" className="mb-3">
          Mantra & Puja Calendar · version {Constants.expoConfig?.version ?? '—'}
        </AppText>
        <ServerStatus />
      </Card>
    </Screen>
  );
}
