import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { LucideIcon } from '@/components/icons';
import { ICON_STROKE } from '@/components/icons';
import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { cn } from './cn';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, message, action, className }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View className={cn('items-center px-6 py-10', className)}>
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-surface-muted">
        <Icon color={colors.primary} size={28} strokeWidth={ICON_STROKE} />
      </View>
      <AppText variant="heading" className="mb-2 text-center">
        {title}
      </AppText>
      <AppText tone="muted" className="text-center">
        {message}
      </AppText>
      {action ? <View className="mt-6">{action}</View> : null}
    </View>
  );
}
