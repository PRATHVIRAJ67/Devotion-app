import type { ConfigContext, ExpoConfig } from 'expo/config';

import tokens from '@mantra/ui/tokens.json';

const BUNDLE_ID = 'com.mantrapujacalendar.app';

// Set after `eas init` (EAS dashboard → project ID). Enables EAS Update when present.
const easProjectId = process.env.EAS_PROJECT_ID;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  // Launcher label; the full name "Mantra & Puja Calendar" is used in the store listing and UI.
  name: 'Mantra Calendar',
  slug: 'mantra-puja-calendar',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'mantrapuja',
  userInterfaceStyle: 'automatic',
  backgroundColor: tokens.color.light.bg,
  runtimeVersion: { policy: 'appVersion' },
  ...(easProjectId
    ? {
        updates: { url: `https://u.expo.dev/${easProjectId}` },
        extra: { eas: { projectId: easProjectId } },
      }
    : {}),
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: tokens.color.light.bg,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [{ scheme: 'https', host: 'mantrapujacalendar.com', pathPrefix: '/mantra' }],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 160,
        backgroundColor: tokens.color.light.bg,
        dark: { backgroundColor: tokens.color.dark.bg },
      },
    ],
    'expo-font',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
