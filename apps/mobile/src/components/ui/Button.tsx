import type { PressableProps } from 'react-native';
import { Pressable } from 'react-native';

import { AppText } from './AppText';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-primary',
  secondary: 'bg-surface-muted',
  ghost: 'bg-transparent',
};

interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: ButtonVariant;
  className?: string;
}

/** Pill button with a ≥44-px hit target and screen-reader label/state. */
export function Button({
  label,
  variant = 'primary',
  disabled,
  className,
  accessibilityLabel,
  ...rest
}: ButtonProps) {
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      className={cn(
        'min-h-hit flex-row items-center justify-center rounded-full px-6 active:opacity-80',
        CONTAINER[variant],
        disabled && 'opacity-50',
        className,
      )}
    >
      <AppText variant="label" tone={variant === 'primary' ? 'on-primary' : 'default'}>
        {label}
      </AppText>
    </Pressable>
  );
}
