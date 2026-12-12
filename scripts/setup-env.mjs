#!/usr/bin/env node
// Creates local env files from their committed examples. Never overwrites an existing file.
// Plain Node (no shell features), so it behaves the same in PowerShell, cmd and bash.
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const pairs = [
  ['apps/mobile/.env.example', 'apps/mobile/.env.local'],
  ['workers/api/.dev.vars.example', 'workers/api/.dev.vars'],
];

for (const [example, target] of pairs) {
  const from = join(root, example);
  const to = join(root, target);
  const label = relative(root, to).replaceAll('\\', '/');
  if (existsSync(to)) {
    console.log(`kept     ${label} (already exists)`);
    continue;
  }
  copyFileSync(from, to);
  console.log(`created  ${label} from ${example}`);
}

console.log('\nFill in the values, then restart Metro / wrangler so they are picked up.');
