import { Link, Stack } from 'expo-router';

import { AppText, Screen } from '@/components/ui';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <Screen className="items-center justify-center">
        <AppText variant="heading" className="mb-2">
          This page doesn&apos;t exist
        </AppText>
        <Link href="/" className="py-3">
          <AppText tone="primary">Go to Today</AppText>
        </Link>
      </Screen>
    </>
  );
}
