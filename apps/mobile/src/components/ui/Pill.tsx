import { View } from 'react-native';

import { AppText } from './AppText';
import { cn } from './cn';

export type PillTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

const DOT: Record<PillTone, string> = {
  neutral: 'bg-text-muted',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

interface PillProps {
  label: string;
  tone?: PillTone;
  className?: string;
}

/** Small status chip. Colour is never the only signal: the label carries the meaning. */
export function Pill({ label, tone = 'neutral', className }: PillProps) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      className={cn(
        'flex-row items-center self-start rounded-full bg-surface-muted px-3 py-1',
        className,
      )}
    >
      <View className={cn('mr-2 h-2 w-2 rounded-full', DOT[tone])} />
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}
