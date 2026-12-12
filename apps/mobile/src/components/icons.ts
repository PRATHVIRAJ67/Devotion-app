// Single place for icons. Per-icon imports keep unused Lucide icons out of the bundle
// (Metro does not tree-shake native bundles); ESLint blocks importing the package root.
export { default as AudioLinesIcon } from 'lucide-react-native/icons/audio-lines';
export { default as CalendarDaysIcon } from 'lucide-react-native/icons/calendar-days';
export { default as CircleDotIcon } from 'lucide-react-native/icons/circle-dot';
export { default as HeartHandshakeIcon } from 'lucide-react-native/icons/heart-handshake';
export { default as SunriseIcon } from 'lucide-react-native/icons/sunrise';
export { default as UserRoundIcon } from 'lucide-react-native/icons/user-round';
export { default as WifiOffIcon } from 'lucide-react-native/icons/wifi-off';
export type { LucideIcon } from 'lucide-react-native';

/** Design-system stroke: 1.5 px. */
export const ICON_STROKE = 1.5;
