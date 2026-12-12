import { tokens } from '@mantra/ui';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { FONT_ASSETS } from '../fonts';
import { navigationTheme } from '../navigation';
import { ThemeProvider, useTheme } from '../ThemeProvider';

function Probe() {
  const { scheme, colors } = useTheme();
  return <Text>{`${scheme}:${colors.bg}`}</Text>;
}

describe('ThemeProvider', () => {
  it('lets a subtree force the night palette (sleep mode)', async () => {
    await render(
      <ThemeProvider>
        <ThemeProvider scheme="night">
          <Probe />
        </ThemeProvider>
      </ThemeProvider>,
    );
    expect(screen.getByText(`night:${tokens.color.night.bg}`)).toBeTruthy();
  });

  it('maps tokens onto the navigation theme', () => {
    const theme = navigationTheme('dark', tokens.color.dark);
    expect(theme.dark).toBe(true);
    expect(theme.colors).toMatchObject({ background: '#0E0F1A', card: '#171928', text: '#F4EFE6' });
  });
});

describe('fonts', () => {
  it('bundles an asset for every font family token', () => {
    for (const family of Object.values(tokens.fontFamily)) {
      expect(FONT_ASSETS[family]).toBeDefined();
    }
  });
});
