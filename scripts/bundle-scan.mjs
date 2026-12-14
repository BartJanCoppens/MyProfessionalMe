// Proves that a build holds one company only: builds each instance and looks for the other instances' unique line and stage names and their orgPhrase.
//   npm run build:scan                 builds every instance into dist/scan/<id> and scans each (exit 1 on a hit)
//   node --experimental-strip-types scripts/bundle-scan.mjs --dir <dir> --instance <id>   scans a build you made yourself
// (Node 22.13 needs the flag to read the instance files, which are TypeScript; Node 22.18+ does not.)
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const instanceDir = join(root, 'supabase/functions/_shared/instances');
const ids = readdirSync(instanceDir).filter((f) => f.endsWith('.ts') && !f.endsWith('.seed.ts') && f !== 'types.ts' && f !== 'brand.ts').map((f) => f.slice(0, -3));
const load = async (id) => (await import(pathToFileURL(join(instanceDir, id + '.ts')).href)).default;

const filesOf = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? filesOf(join(dir, n)) : [join(dir, n)]));
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// What only the other instances name: their lines and stages that this one lacks, and their whole orgPhrase.
export function needlesFor(instance, others) {
  const own = new Set([...instance.lines, ...instance.stages]);
  const names = others.flatMap((o) => [...o.lines, ...o.stages].filter((n) => !own.has(n)));
  return [...new Set([...names, ...others.map((o) => o.orgPhrase)])];
}

// Every hit as "file: needle". Names match as whole words, so "Associate" does not flag "Associated".
export function scanDir(dir, needles) {
  const hits = [];
  for (const file of filesOf(dir)) {
    const text = readFileSync(file, 'utf8');
    for (const n of needles) if (new RegExp('(?<![\\w])' + escape(n) + '(?![\\w])').test(text)) hits.push(file.slice(dir.length + 1) + ': ' + n);
  }
  return hits;
}

async function main() {
  const instances = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await load(id)])));
  const args = process.argv.slice(2);
  const given = args[0] === '--dir' ? { dir: resolve(args[1]), id: args[3] } : null;
  const targets = given ? [given] : ids.map((id) => ({ id, dir: join(root, 'dist/scan', id) }));
  let failed = false;
  for (const { id, dir } of targets) {
    if (!instances[id]) { console.error('Unknown instance ' + id); process.exit(2); }
    if (!given) execFileSync('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_INSTANCE: id } });
    const needles = needlesFor(instances[id], ids.filter((o) => o !== id).map((o) => instances[o]));
    const hits = scanDir(dir, needles);
    console.log(`${id}: scanned ${filesOf(dir).length} files for ${needles.length} names of the other instances: ${hits.length ? hits.length + ' hits' : 'none found'}`);
    hits.forEach((h) => console.log('  ' + h));
    if (hits.length) failed = true;
  }
  process.exit(failed ? 1 : 0);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
