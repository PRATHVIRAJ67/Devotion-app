// Renders the app icon, Android adaptive layers, splash mark and favicon from the SVG diya mark.
// Run: pnpm --filter @mantra/mobile icons
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

const tokens = createRequire(import.meta.url)('@mantra/ui/tokens.json');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'images');
const { light } = tokens.color;

const DEFS = `
  <defs>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#F6D27A" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#F6D27A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${light.primary}"/>
      <stop offset="100%" stop-color="#F6C453"/>
    </linearGradient>
  </defs>`;

/** The diya, drawn on a 1024 canvas centred around (512, 512). */
function diya({ mono = false, glow = true } = {}) {
  const fill = (colour) => (mono ? '#FFFFFF' : colour);
  return `
    ${glow && !mono ? '<circle cx="512" cy="420" r="210" fill="url(#glow)"/>' : ''}
    <path d="M512 250 C566 340 600 410 574 478 C558 520 466 520 450 478 C424 410 458 340 512 250 Z"
          fill="${mono ? '#FFFFFF' : 'url(#flame)'}"/>
    ${mono ? '' : '<path d="M512 362 C538 405 552 440 540 470 C532 490 492 490 484 470 C472 440 486 405 512 362 Z" fill="#FFF3D6"/>'}
    <rect x="506" y="500" width="12" height="46" rx="6" fill="${fill('#6B3A12')}"/>
    <path d="M232 560 C300 742 724 742 792 560 C700 590 324 590 232 560 Z" fill="${fill(light.primary)}"/>
    <path d="M232 560 C324 590 700 590 792 560 C700 612 324 612 232 560 Z" fill="${fill(light.accent)}"/>
    <path d="M452 716 L572 716 L604 776 C560 792 464 792 420 776 Z" fill="${fill('#B8561A')}"/>`;
}

const svg = (body, background) => `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${DEFS}
  ${background ? `<rect width="1024" height="1024" fill="${background}"/>` : ''}
  ${body}
</svg>`;

// Android adaptive icons crop to a circle/squircle: keep the mark inside the central 66%.
const scaled = (body, scale) =>
  `<g transform="translate(512 512) scale(${scale}) translate(-512 -520)">${body}</g>`;

const ring = `<circle cx="512" cy="512" r="440" fill="none" stroke="${light.accent}" stroke-opacity="0.14" stroke-width="6"/>`;

const assets = [
  { file: 'icon.png', size: 1024, svg: svg(ring + scaled(diya(), 0.9), light.bg) },
  { file: 'android-icon-foreground.png', size: 1024, svg: svg(scaled(diya(), 0.72)) },
  { file: 'android-icon-background.png', size: 1024, svg: svg('', light.bg) },
  { file: 'android-icon-monochrome.png', size: 1024, svg: svg(scaled(diya({ mono: true }), 0.72)) },
  { file: 'splash-icon.png', size: 1024, svg: svg(scaled(diya({ glow: false }), 1)) },
  { file: 'favicon.png', size: 48, svg: svg(scaled(diya({ glow: false }), 1.05), light.bg) },
];

await mkdir(OUT, { recursive: true });
for (const asset of assets) {
  const png = new Resvg(asset.svg, { fitTo: { mode: 'width', value: asset.size } })
    .render()
    .asPng();
  await writeFile(path.join(OUT, asset.file), png);
  console.log(`assets/images/${asset.file} (${asset.size}px)`);
}
