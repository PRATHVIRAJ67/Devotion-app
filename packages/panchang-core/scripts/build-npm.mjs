// Builds dist/ as a standalone npm package named "panchang-core". The workspace package keeps its
// private @mantra name, so nothing in the monorepo has to change.
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const source = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

rmSync(dist, { recursive: true, force: true });
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', join(root, 'tsconfig.build.json')], {
  cwd: root,
  stdio: 'inherit',
});

// Node's ESM loader needs file extensions on relative imports; the TypeScript source has none.
for (const name of readdirSync(dist, { recursive: true, encoding: 'utf8' })) {
  if (!/\.(js|d\.ts)$/.test(name)) continue;
  const file = join(dist, name);
  const code = readFileSync(file, 'utf8').replace(
    /(from\s+['"]|import\(['"])(\.\.?\/[^'"]+)(['"])/g,
    (_match, before, path, after) => {
      const target = join(dirname(file), path);
      const suffix = existsSync(`${target}.js`) ? '.js' : '/index.js';
      return `${before}${path}${suffix}${after}`;
    },
  );
  writeFileSync(file, code);
}

const manifest = {
  name: 'panchang-core',
  version: source.version,
  description: source.description,
  keywords: source.keywords,
  license: source.license,
  author: source.author,
  repository: source.repository,
  type: 'module',
  main: './index.js',
  types: './index.d.ts',
  exports: { '.': { types: './index.d.ts', default: './index.js' } },
  sideEffects: false,
  dependencies: source.dependencies,
};
writeFileSync(join(dist, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
for (const file of ['README.md', 'LICENSE']) copyFileSync(join(root, file), join(dist, file));
