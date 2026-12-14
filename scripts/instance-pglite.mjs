// Runs the generated instance script (supabase/instances/<id>.sql) and its separation scan on PGlite after every migration:
//   npm i --no-save @electric-sql/pglite@0.3.15 && node scripts/instance-pglite.mjs . [instance-id]   (default clearstream)
// Checks: one line and the confirmed stages, same rows when run twice, the guard raises once a profile exists, no name of the
// other instance left in rows (after the catalogue and TCM files are applied too), functions, constraints, defaults, preambles or migration statements, and default_stage() is valid.
// supabase_migrations.schema_migrations is a stand-in here (the CLI creates it on the real project).
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { newSupabaseDb, runMigrations } from './pglite-supabase.mjs';

const root = process.argv[2] || '.';
const id = process.argv[3] || 'clearstream';
const instance = (await import(pathToFileURL(resolve(root, 'supabase/functions/_shared/instances', id + '.ts')).href)).default;
const setup = readFileSync(join(root, 'supabase/instances', id + '.sql'), 'utf8');
const scan = readFileSync(join(root, 'supabase/instances', id + '.scan.sql'), 'utf8');

const db = await newSupabaseDb();
try { await runMigrations(db, root); } catch (e) { console.error(e.message); process.exit(1); }
// The runner's v0.6.0 seed stands in for live data; a new project has no accounts, so it goes.
await db.exec('alter table public.user_roles disable trigger user; delete from auth.users; alter table public.user_roles enable trigger user;');
await db.exec(`create schema supabase_migrations;
  create table supabase_migrations.schema_migrations (version text primary key, name text, statements text[]);
  insert into supabase_migrations.schema_migrations values ('20261030210558', 'auth_and_roles', array['-- Consulting: a statement that names the first company']);`);

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : ' | ' + detail)); };
const reference = async () => ({
  lines: (await db.query('select name from public.business_lines order by position')).rows.map((r) => r.name),
  stages: (await db.query('select name from public.career_stages order by position')).rows.map((r) => r.name),
  preambles: (await db.query('select key, preamble from public.ai_uses order by key')).rows,
});

const before = await db.query(scan);
check('the scan finds the other instance in a database without the script (positive control)', before.rows.length > 0, 'no hit');

await db.exec(setup);
const first = await reference();
check('one line per the instance, in order', JSON.stringify(first.lines) === JSON.stringify(instance.lines), first.lines.join(','));
check('the confirmed stages, in order', JSON.stringify(first.stages) === JSON.stringify(instance.stages), first.stages.join(','));
const chat = first.preambles.find((r) => r.key === 'profile_chat').preamble;
check('the profile_chat preamble names the orgPhrase', chat.includes(instance.orgPhrase), chat);
await db.exec(setup);
check('run twice gives the same rows', JSON.stringify(await reference()) === JSON.stringify(first));
const stage = (await db.query('select private.default_stage() as s')).rows[0].s;
check('default_stage() is a stage of the instance', stage === instance.stages[1], String(stage));
const nullStatements = (await db.query('select count(*)::int as n from supabase_migrations.schema_migrations where statements is not null')).rows[0].n;
check('no migration statement is kept', nullStatements === 0, String(nullStatements));
// The copy (catalogue) and the line's own content (TCM) go on top of the setup script, as on the real project; nothing of the other instance may be left.
await db.exec(readFileSync(join(root, 'supabase/instances', id + '-catalogue.sql'), 'utf8'));
await db.exec(readFileSync(join(root, 'supabase/instances', id + '-tcm.sql'), 'utf8'));
const hits = (await db.query(scan)).rows;
check('the scan finds nothing in rows, functions, constraints, defaults, preambles or migration statements', hits.length === 0, JSON.stringify(hits.slice(0, 10)));

const content = async () => JSON.stringify([await reference(), (await db.query('select * from public.learnings order by id')).rows,
  (await db.query('select * from public.knowledge_bundles order by id')).rows, (await db.query('select * from public.curriculum_mappings order by audience, learning_id')).rows]);
const unchanged = await content();
await db.exec("insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999999', 'fixture@x')");
let raised = '';
try { await db.exec(setup); } catch (e) { raised = e.message; await db.exec('rollback'); }
check('with a profile the script raises', raised.includes('only on a new project'), raised);
check('and the rows are as they were, because the guard runs inside the transaction', (await content()) === unchanged);

const bad = results.filter((r) => !r).length;
console.log(results.length - bad + '/' + results.length + ' instance checks pass (PGlite)');
process.exit(bad ? 1 : 0);
