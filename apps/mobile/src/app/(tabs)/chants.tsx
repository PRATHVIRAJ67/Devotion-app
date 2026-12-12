import { AudioLinesIcon } from '@/components/icons';
import { AppText, Card, EmptyState, Screen } from '@/components/ui';

export default function ChantsScreen() {
  return (
    <Screen scroll>
      <AppText variant="title" className="mb-6">
        Chants
      </AppText>
      <Card>
        <EmptyState
          icon={AudioLinesIcon}
          title="Mantras & chants"
          message="Chalisas, stotras and aartis with synced lyrics, phonetics and meaning will appear here."
        />
      </Card>
    </Screen>
  );
}
