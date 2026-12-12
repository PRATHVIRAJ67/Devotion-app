import type { FontFamilyToken, FontSizeToken } from '@mantra/ui';
import { tokens } from '@mantra/ui';
import type { TextProps } from 'react-native';
import { Text } from 'react-native';

import { cn } from './cn';

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';
export type TextTone = 'default' | 'muted' | 'primary' | 'on-primary' | 'danger';
export type Script = 'latin' | 'devanagari' | 'devanagari-serif' | 'kannada' | 'tamil' | 'telugu';

type Weight = 'regular' | 'medium' | 'semibold' | 'display';

const VARIANTS: Record<TextVariant, { size: FontSizeToken; weight: Weight; heading: boolean }> = {
  display: { size: '3xl', weight: 'display', heading: true },
  title: { size: '2xl', weight: 'display', heading: true },
  heading: { size: 'xl', weight: 'semibold', heading: true },
  body: { size: 'base', weight: 'regular', heading: false },
  label: { size: 'sm', weight: 'medium', heading: false },
  caption: { size: 'xs', weight: 'regular', heading: false },
};

const TONE_CLASS: Record<TextTone, string> = {
  default: 'text-text',
  muted: 'text-text-muted',
  primary: 'text-primary-text',
  'on-primary': 'text-on-primary',
  danger: 'text-danger',
};

function fontFor(script: Script, weight: Weight): FontFamilyToken {
  const strong = weight !== 'regular';
  switch (script) {
    case 'latin':
      if (weight === 'display') return 'display';
      if (weight === 'semibold') return 'sans-semibold';
      return weight === 'medium' ? 'sans-medium' : 'sans';
    case 'devanagari':
      return strong ? 'deva-semibold' : 'deva';
    case 'devanagari-serif':
      return strong ? 'deva-serif-semibold' : 'deva-serif';
    case 'kannada':
      return 'kannada';
    case 'tamil':
      return 'tamil';
    case 'telugu':
      return 'telugu';
  }
}

/** Font size and line height for a variant; Indic scripts get ≥1.6 line height so matras never clip. */
export function textMetrics(variant: TextVariant, script: Script) {
  const { size, weight } = VARIANTS[variant];
  const fontSize = tokens.fontSize[size];
  const ratio = script === 'latin' ? tokens.lineHeightRatio.latin : tokens.lineHeightRatio.indic;
  return {
    fontFamily: tokens.fontFamily[fontFor(script, weight)],
    fontSize,
    lineHeight: Math.round(fontSize * ratio),
  };
}

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  script?: Script;
  className?: string;
}

export function AppText({
  variant = 'body',
  tone = 'default',
  script = 'latin',
  className,
  style,
  accessibilityRole,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      accessibilityRole={accessibilityRole ?? (VARIANTS[variant].heading ? 'header' : undefined)}
      className={cn(TONE_CLASS[tone], className)}
      style={[textMetrics(variant, script), style]}
    />
  );
}
