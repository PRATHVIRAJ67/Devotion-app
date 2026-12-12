// Tailwind (NativeWind v4) preset generated from tokens.json.
// Plain CommonJS on purpose: Tailwind loads this in Node without a TypeScript step.
const tokens = require('./tokens.json');

const colorTokens = Object.keys(tokens.color.light);

/** "#FBF7F0" -> "251 247 240" (must match hexToRgbChannels in src/color.ts; tested). */
function channels(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff].join(' ');
}

function rootVariables(scheme) {
  const palette = tokens.color[scheme];
  return Object.fromEntries(colorTokens.map((t) => [`--color-${t}`, channels(palette[t])]));
}

const colors = Object.fromEntries(
  colorTokens.map((t) => [t, `rgb(var(--color-${t}) / <alpha-value>)`]),
);

const fontFamily = Object.fromEntries(
  Object.entries(tokens.fontFamily).map(([name, family]) => [name, [family]]),
);

const fontSize = Object.fromEntries(
  Object.entries(tokens.fontSize).map(([name, px]) => [
    name,
    [`${px}px`, { lineHeight: `${Math.round(px * tokens.lineHeightRatio.latin)}px` }],
  ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors,
      fontFamily,
      fontSize,
      lineHeight: {
        latin: String(tokens.lineHeightRatio.latin),
        indic: String(tokens.lineHeightRatio.indic),
      },
      spacing: {
        screen: `${tokens.spacing.screen}px`,
        hit: `${tokens.minHitTarget}px`,
      },
      minHeight: { hit: `${tokens.minHitTarget}px` },
      minWidth: { hit: `${tokens.minHitTarget}px` },
      borderRadius: {
        card: `${tokens.radius.card}px`,
        sheet: `${tokens.radius.sheet}px`,
      },
      transitionDuration: {
        fast: `${tokens.motion.fast}ms`,
        base: `${tokens.motion.base}ms`,
        slow: `${tokens.motion.slow}ms`,
      },
    },
  },
  plugins: [
    // Light palette as the default; the app swaps schemes at runtime with NativeWind's vars().
    ({ addBase }) => addBase({ ':root': rootVariables('light') }),
  ],
};

module.exports.rootVariables = rootVariables;
