import { CircleDotIcon } from '@/components/icons';
import { AppText, Card, EmptyState, Screen } from '@/components/ui';

export default function JapaScreen() {
  return (
    <Screen scroll>
      <AppText variant="title" className="mb-6">
        Japa
      </AppText>
      <Card>
        <EmptyState
          icon={CircleDotIcon}
          title="Japa counter"
          message="A tap-anywhere mala counter, sankalpas and your streak will appear here."
        />
      </Card>
    </Screen>
  );
}
