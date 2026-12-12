// Expo SDK 52+ configures monorepo resolution automatically; only NativeWind is added here.
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// inlineRem: 16 keeps Tailwind's spacing on our 8-pt grid (p-2 = 8px) instead of NativeWind's 14px rem.
module.exports = withNativeWind(config, { input: './src/global.css', inlineRem: 16 });
