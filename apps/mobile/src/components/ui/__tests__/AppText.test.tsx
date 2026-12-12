import { tokens } from '@mantra/ui';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { AppText, textMetrics } from '../AppText';

describe('AppText', () => {
  it('marks heading variants as headers for screen readers', async () => {
    await render(<AppText variant="title">Today</AppText>);
    expect(screen.getByRole('header', { name: 'Today' })).toBeTruthy();
  });

  it('does not mark body text as a header', async () => {
    await render(<AppText>Rahu Kaal</AppText>);
    expect(screen.queryByRole('header')).toBeNull();
  });

  it('uses the Sanskrit serif font with generous line height for lyrics', async () => {
    await render(
      <AppText variant="heading" script="devanagari-serif">
        ॐ नमः शिवाय
      </AppText>,
    );
    const style = StyleSheet.flatten(screen.getByText('ॐ नमः शिवाय').props.style);
    expect(style.fontFamily).toBe(tokens.fontFamily['deva-serif-semibold']);
    expect(style.lineHeight / style.fontSize).toBeGreaterThanOrEqual(1.6);
  });
});

describe('textMetrics', () => {
  const scripts = ['devanagari', 'devanagari-serif', 'kannada', 'tamil', 'telugu'] as const;

  it.each(scripts)('never clips matras: %s line height ≥ 1.6× size', (script) => {
    for (const variant of ['display', 'title', 'heading', 'body', 'label', 'caption'] as const) {
      const { fontSize, lineHeight } = textMetrics(variant, script);
      expect(lineHeight).toBeGreaterThanOrEqual(fontSize * 1.6);
    }
  });

  it('follows the type scale', () => {
    expect(textMetrics('body', 'latin').fontSize).toBe(16);
    expect(textMetrics('display', 'latin')).toMatchObject({
      fontSize: 36,
      fontFamily: 'Fraunces_600SemiBold',
    });
  });
});
