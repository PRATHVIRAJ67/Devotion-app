// Per-weight subpath imports so only the weights we use are bundled.
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { NotoSansDevanagari_400Regular } from '@expo-google-fonts/noto-sans-devanagari/400Regular';
import { NotoSansDevanagari_600SemiBold } from '@expo-google-fonts/noto-sans-devanagari/600SemiBold';
import { NotoSansKannada_400Regular } from '@expo-google-fonts/noto-sans-kannada/400Regular';
import { NotoSansTamil_400Regular } from '@expo-google-fonts/noto-sans-tamil/400Regular';
import { NotoSansTelugu_400Regular } from '@expo-google-fonts/noto-sans-telugu/400Regular';
import { NotoSerifDevanagari_400Regular } from '@expo-google-fonts/noto-serif-devanagari/400Regular';
import { NotoSerifDevanagari_600SemiBold } from '@expo-google-fonts/noto-serif-devanagari/600SemiBold';
import type { FontSource } from 'expo-font';

/**
 * Every font the design system uses, keyed by the family name in tokens.json (`fontFamily`).
 * A test checks that each token has an asset here.
 */
export const FONT_ASSETS: Record<string, FontSource> = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Fraunces_600SemiBold,
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_600SemiBold,
  NotoSerifDevanagari_400Regular,
  NotoSerifDevanagari_600SemiBold,
  NotoSansKannada_400Regular,
  NotoSansTamil_400Regular,
  NotoSansTelugu_400Regular,
};
