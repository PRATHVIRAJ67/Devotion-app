import { CalendarDaysIcon } from '@/components/icons';
import { AppText, Card, EmptyState, Screen } from '@/components/ui';

export default function CalendarScreen() {
  return (
    <Screen scroll>
      <AppText variant="title" className="mb-6">
        Calendar
      </AppText>
      <Card>
        <EmptyState
          icon={CalendarDaysIcon}
          title="Month view"
          message="Tithis under every date and dots for vrat days will appear here, with a plain-language reason for each observance."
        />
      </Card>
    </Screen>
  );
}
