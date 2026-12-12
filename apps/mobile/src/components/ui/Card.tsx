import type { ViewProps } from 'react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { cn } from './cn';

interface CardProps extends ViewProps {
  className?: string;
}

/** Surface card: soft shadow in light mode, 1-px border in dark/night (no glow on dark). */
export function Card({ className, style, ...rest }: CardProps) {
  const { scheme, colors } = useTheme();
  const elevation =
    scheme === 'light'
      ? styles.shadow
      : { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: colors.border };
  return (
    <View
      {...rest}
      className={cn('rounded-card bg-surface p-4', className)}
      style={[elevation, style]}
    />
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#1C1A17',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
