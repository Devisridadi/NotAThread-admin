// Copies the shared types and ARCHITECTURE.md from the backend repo, which owns them.
// Usage: npm run sync            copy
//        npm run sync -- --check  fail if the copies are out of date
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backend = resolve(repo, '../backend');
const pairs = [
  [join(backend, 'src/contracts'), join(repo, 'src/contracts')],
  [join(backend, 'ARCHITECTURE.md'), join(repo, 'ARCHITECTURE.md')],
];

if (!existsSync(backend)) {
  console.error(`Backend repo not found at ${backend}`);
  process.exit(1);
}

function snapshot(path, prefix = '') {
  if (!existsSync(path)) return '';
  if (statSync(path).isFile()) return `${prefix}\n${readFileSync(path, 'utf8').replace(/\r\n/g, '\n')}`;
  return readdirSync(path)
    .sort()
    .map((name) => snapshot(join(path, name), `${prefix}/${name}`))
    .join('\n');
}

const stale = pairs.filter(([from, to]) => snapshot(from) !== snapshot(to));

if (process.argv.includes('--check')) {
  if (stale.length > 0) {
    console.error('Out of date, run "npm run sync":', stale.map(([, to]) => to));
    process.exit(1);
  }
  console.log('Shared files match the backend.');
} else {
  for (const [from, to] of stale) {
    rmSync(to, { recursive: true, force: true });
    cpSync(from, to, { recursive: true });
  }
  console.log(stale.length > 0 ? `Updated ${stale.length} item(s).` : 'Already up to date.');
}
