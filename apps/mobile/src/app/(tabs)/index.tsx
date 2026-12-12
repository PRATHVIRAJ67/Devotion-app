import { SunriseIcon } from '@/components/icons';
import { AppText, Card, EmptyState, Screen } from '@/components/ui';

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export default function TodayScreen() {
  return (
    <Screen scroll>
      <AppText variant="caption" tone="muted" className="uppercase tracking-widest">
        {dateFormat.format(new Date())}
      </AppText>
      <AppText variant="title" className="mb-6 mt-1">
        Today
      </AppText>
      <Card>
        <EmptyState
          icon={SunriseIcon}
          title="Your day at a glance"
          message="Today's tithi, sunrise, moonrise and Rahu Kaal for your city will appear here."
        />
      </Card>
    </Screen>
  );
}
