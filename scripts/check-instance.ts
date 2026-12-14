// Compares a Supabase project's reference tables (public.business_lines, public.career_stages) with an instance file.
// Read-only: it runs two selects through `supabase db query`. Exits 1 on a difference, 2 on a usage or query error.
//   node --experimental-strip-types scripts/check-instance.ts <instance-id> --linked
//   node --experimental-strip-types scripts/check-instance.ts <instance-id> --db-url <percent-encoded postgres url>
// The target is always named; nothing is read from the repo's env files. (Node 22.13 needs the flag; Node 22.18+ runs .ts as is.)
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { INSTANCE_IDS } from '../supabase/functions/_shared/instances/index.ts';
import { compareReference, type ReferenceRow } from './check-instance-compare.ts';

const [id, ...rest] = process.argv.slice(2);
const target = rest[0] === '--linked' && rest.length === 1 ? ['--linked'] : rest[0] === '--db-url' && rest.length === 2 ? ['--db-url', rest[1]] : null;
if (!id || !(INSTANCE_IDS as readonly string[]).includes(id) || !target) {
  console.error('Usage: check-instance.ts <' + INSTANCE_IDS.join('|') + '> (--linked | --db-url <url>)');
  process.exit(2);
}

const instanceFile = new URL('../supabase/functions/_shared/instances/' + id + '.ts', import.meta.url);
let instance: { id: string; lines: readonly string[]; stages: readonly string[] };
try {
  instance = (await import(pathToFileURL(instanceFile.pathname).href)).default;
} catch (e) {
  console.error('Could not load instance "' + id + '": ' + (e instanceof Error ? e.message : e));
  process.exit(2);
}

const sql = "select 'business_lines' as t, name, position from public.business_lines union all select 'career_stages', name, position from public.career_stages";
let rows: ({ t: string } & ReferenceRow)[];
try {
  const out = execFileSync('supabase', ['db', 'query', ...target, '--agent=no', '-o', 'json', sql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  rows = JSON.parse(out);
} catch (e) {
  console.error('Could not read the reference tables: ' + (e instanceof Error ? e.message : e));
  process.exit(2);
}

const differences = compareReference(instance, {
  lines: rows.filter((r) => r.t === 'business_lines'),
  stages: rows.filter((r) => r.t === 'career_stages'),
});
if (differences.length) {
  differences.forEach((d) => console.error('DIFFERENT ' + d));
  process.exit(1);
}
console.log(`OK: business_lines and career_stages match the ${instance.id} instance.`);
