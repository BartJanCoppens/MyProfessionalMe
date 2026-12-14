// The PGlite dry run of the lines-and-stages conversion (20261214100000), without live contact:
//   node scripts/schema-snapshot.mjs before [file]   migrations up to 20261119130000; writes the schema snapshot
//   node scripts/schema-snapshot.mjs after [file]    migrations up to 20261119130000, the data of scripts/snapshot-data.mjs,
//                                                    then up to 20261214100000; compares the schema with the snapshot and
//                                                    the data before and after the conversion
// The snapshot holds policies, functions (signature, security, volatility, config, ACL, body hash), columns, defaults,
// constraints, indexes, triggers and table and column grants, with the enum type names normalised to text. Only the
// differences the conversion means to make are allowed; anything else fails. [file] defaults to the system temp folder.
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { newSupabaseDb, runMigrations } from './pglite-supabase.mjs';
import { CONVERTED, insertData, readData } from './snapshot-data.mjs';
import { snapshot } from './snapshot-schema.mjs';

const FROZEN = '20261119130000';
const CONVERSION = '20261214100000';
const [mode, file = join(tmpdir(), 'myprofessionalme-schema-before.json')] = process.argv.slice(2);
const root = '.';

// The differences the conversion is meant to make (keys of the snapshot), each with its reason.
const NEW_TABLE = /^(column|constraint|index|policy|grant|rls):public\.(business_lines|career_stages)\b/;
const NEW_FUNCTIONS = ['private.audience_known(text)', 'private.lines_active()', 'private.audience_active()', 'private.trajectory_maps_active()', 'private.default_stage()'].map((f) => 'function:' + f);
const NEW_FKEYS = CONVERTED.filter((c) => !c.array).map((c) => `constraint:public.${c.table}.${c.table}_${c.column}_fkey`);
const NEW_TRIGGERS = ['creator_rules.creator_rules_lines_active', 'review_policies.review_policies_lines_active', 'curriculum_mappings.curriculum_mappings_audience_active',
  'trajectories.trajectories_maps_active'].map((t) => 'trigger:public.' + t);
const CHANGED = [
  'column:public.contributions.audience_stage', // default: private.default_stage() instead of the literal
  'function:private.can_edit_audience(text)', // the literal line list becomes a lookup in business_lines
  'function:private.trajectory_maps_ok(jsonb)', // the shape only; the active set is the trigger's job
  'constraint:public.curriculum_mappings.curriculum_mappings_audience_check', // the same shape rule
  'policy:public.knowledge_bundles.knowledge_bundles: read', // 'tl': creators in the bundle's own line (controller, Q1)
];
const allowed = (key, kind) => NEW_TABLE.test(key) || (kind === 'added' && [...NEW_FUNCTIONS, ...NEW_FKEYS, ...NEW_TRIGGERS].includes(key))
  || (kind === 'changed' && CHANGED.includes(key));

function compare(before, after) {
  const problems = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const kind = !(key in before) ? 'added' : !(key in after) ? 'removed' : JSON.stringify(before[key]) !== JSON.stringify(after[key]) ? 'changed' : null;
    if (!kind) continue;
    const ok = allowed(key, kind);
    console.log(`${ok ? 'allowed' : 'UNEXPECTED'} ${kind} ${key}`);
    if (!ok) problems.push(key);
  }
  return problems;
}

const db = await newSupabaseDb();
await runMigrations(db, root, { until: FROZEN });
if (mode === 'before') {
  writeFileSync(file, JSON.stringify(await snapshot(db), null, 1));
  console.log(`snapshot of migrations up to ${FROZEN} written to ${file}`);
  process.exit(0);
}
if (mode !== 'after') { console.error('usage: node scripts/schema-snapshot.mjs before|after [file]'); process.exit(2); }
await insertData(db);
const dataBefore = await readData(db);
await runMigrations(db, root, { from: FROZEN + '_~', until: CONVERSION });
const problems = compare(JSON.parse(readFileSync(file, 'utf8')), await snapshot(db));
const dataAfter = await readData(db);
const dataSame = JSON.stringify(dataBefore) === JSON.stringify(dataAfter);
console.log(`data in place: ${dataSame ? 'row counts and distinct values equal' : 'DIFFERENT'} for ${CONVERTED.length} converted columns`);
if (!dataSame) console.log(JSON.stringify({ dataBefore, dataAfter }, null, 1));
console.log(problems.length || !dataSame ? `DRY RUN FAILED: ${problems.length} unexpected differences` : 'dry run passes: only the intended differences');
process.exit(problems.length || !dataSame ? 1 : 0);
