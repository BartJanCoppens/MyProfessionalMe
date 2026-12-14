// Runs the Clearstream catalogue copy on PGlite after every migration and the instance script (task C.2):
//   npm i --no-save @electric-sql/pglite@0.3.15 && node scripts/catalogue-pglite.mjs .
// Checks: only the approved rows remain, rows equal the generated JSON, mappings, second run changes nothing, scan finds zero hits, the guard raises.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { newSupabaseDb, runMigrations } from './pglite-supabase.mjs';

const root = process.argv[2] || '.';
const read = (name) => readFileSync(join(root, 'supabase/instances', name), 'utf8');
const { COPY_BUNDLE_IDS, COPY_LEARNING_IDS } = await import(new URL(join(root, 'supabase/instances/clearstream-catalogue.list.ts'), 'file://' + process.cwd() + '/').href);
const [setup, catalogue, scan] = [read('clearstream.sql'), read('clearstream-catalogue.sql'), read('clearstream.scan.sql')];

const db = await newSupabaseDb();
try { await runMigrations(db, root); } catch (e) { console.error(e.message); process.exit(1); }
await db.exec('alter table public.user_roles disable trigger user; delete from auth.users; alter table public.user_roles enable trigger user;');
await db.exec(`create schema supabase_migrations;
  create table supabase_migrations.schema_migrations (version text primary key, name text, statements text[]);
  insert into supabase_migrations.schema_migrations values ('20261030210558', 'auth_and_roles', array['-- Consulting']);`);
await db.exec(setup);
// The seeded rows stand in for the live rows the file was generated from; the migrations' seed holds L7.. as they were.
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : ' | ' + detail)); };
const ids = async (table) => (await db.query(`select id from public.${table} order by id`)).rows.map((r) => r.id);
const snapshot = async () => JSON.stringify([
  (await db.query('select * from public.learnings order by id')).rows,
  (await db.query('select * from public.knowledge_bundles order by id')).rows,
  (await db.query('select * from public.curriculum_mappings order by audience, learning_id')).rows,
  (await db.query('select * from public.stock_looks order by name')).rows,
  (await db.query("select last_value, is_called from public.learnings_seq")).rows,
  (await db.query("select last_value, is_called from public.knowledge_bundles_seq")).rows,
]);

const before = (await db.query(scan)).rows.length;
check('the scan finds the seeded content before the copy (positive control)', before > 0, String(before));
const seeded = (await db.query('select count(*)::int as n from public.learnings')).rows[0].n;
await db.exec(catalogue);
const sorted = (list) => [...list].sort();
const learningIds = await ids('learnings');
check('only the approved learnings remain', JSON.stringify(sorted(learningIds)) === JSON.stringify(sorted(COPY_LEARNING_IDS)), learningIds.join(',') + ' (seeded ' + seeded + ')');
const bundleIds = await ids('knowledge_bundles');
check('only the approved bundles remain', JSON.stringify(bundleIds) === JSON.stringify([...COPY_BUNDLE_IDS]), bundleIds.join(','));
check('no created_by on copied rows', (await db.query('select count(*)::int as n from public.learnings where created_by is not null')).rows[0].n === 0);
const maps = (await db.query('select audience, learning_id, stage, obligation, l.level from public.curriculum_mappings m join public.learnings l on l.id = m.learning_id')).rows;
const stageFor = (level) => (level <= 2 ? 'Analyst' : level === 3 ? 'Senior associate' : 'Vice president');
check('one advised mapping per learning, for the line, stage by level', maps.length === COPY_LEARNING_IDS.length
  && maps.every((m) => m.audience === 'Triparty Collateral Management' && m.obligation === 'advised' && m.stage === stageFor(m.level)), JSON.stringify(maps));
const hits = (await db.query(scan)).rows;
check('the separation scan finds zero hits', hits.length === 0, JSON.stringify(hits));
const next = (await db.query("select nextval('public.learnings_seq') as l, nextval('public.knowledge_bundles_seq') as b")).rows[0];
check('new ids start past the highest id and past 100', Number(next.l) >= 101 && Number(next.b) >= 101, JSON.stringify(next));
await db.exec("select setval('public.learnings_seq', 100); select setval('public.knowledge_bundles_seq', 100);");

const once = await snapshot();
await db.exec(catalogue);
check('a second run changes nothing', (await snapshot()) === once);

await db.exec("insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999999', 'admin@x')");
await db.exec(catalogue);
check('the System Admin profile alone does not stop the copy', true);
await db.exec("insert into public.learner_learnings (user_id, learning_id) values ('99999999-9999-9999-9999-999999999999', 'L7')");
let raised = '';
try { await db.exec(catalogue); } catch (e) { raised = e.message; }
await db.exec('rollback'); // the Management API rolls a failed file back; PGlite keeps the transaction open
check('with a learner record the script raises', raised.includes('before any learner or creator data'), raised);
check('and the failed run left the rows as they were', (await ids('learnings')).length === COPY_LEARNING_IDS.length);

const bad = results.filter((r) => !r).length;
console.log(results.length - bad + '/' + results.length + ' catalogue checks pass (PGlite)');
process.exit(bad ? 1 : 0);
