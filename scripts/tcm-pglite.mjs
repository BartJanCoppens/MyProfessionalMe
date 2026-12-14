// Runs the Triparty Collateral Management SQL on PGlite after every migration, the instance script and the catalogue copy (tasks C.3, C.4):
//   npm i --no-save @electric-sql/pglite@0.3.15 && node --experimental-strip-types --no-warnings scripts/tcm-pglite.mjs .
// Checks: the guard needs the line, the bundle and the eight entries with their statuses, copied rows untouched, ids past the copy and the
// sequences past them, scan zero hits (and the scan does see a passage), a second run changes nothing, an id held by another row stops it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { asNewInstanceProject, newSupabaseDb, runMigrations } from './pglite-supabase.mjs';

const root = process.argv[2] || '.';
const read = (name) => readFileSync(join(root, 'supabase/instances', name), 'utf8');
const load = async (name) => import(new URL(join(root, 'supabase/instances', name), 'file://' + process.cwd() + '/').href);
const { TCM } = await load('clearstream-tcm.data.ts');
const { COPY_LEARNING_IDS } = await load('clearstream-catalogue.list.ts');
const [setup, catalogue, tcm, scan] = [read('clearstream.sql'), read('clearstream-catalogue.sql'), read('clearstream-tcm.sql'), read('clearstream.scan.sql')];

const db = await newSupabaseDb();
try { await runMigrations(db, root); } catch (e) { console.error(e.message); process.exit(1); }
await asNewInstanceProject(db);
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : ' | ' + detail)); };
const rows = async (sql) => (await db.query(sql)).rows;
const raises = async (sql) => { try { await db.exec(sql); return ''; } catch (e) { await db.exec('rollback'); return e.message; } };
const snapshot = async () => JSON.stringify([await rows('select * from public.learnings order by id'), await rows('select * from public.knowledge_bundles order by id'),
  await rows('select last_value, is_called from public.learnings_seq'), await rows('select last_value, is_called from public.knowledge_bundles_seq')]);

check('without the line (before clearstream.sql) the file refuses', (await raises(tcm)).includes('Run clearstream.sql first'));
await db.exec(setup);
await db.exec(catalogue);
const copied = JSON.stringify(await rows('select * from public.learnings order by id'));
await db.exec(tcm);

const entryIds = TCM.entries.map((e) => e.id);
const learnings = await rows(`select * from public.learnings where id = any(array[${entryIds.map((id) => `'${id}'`).join(', ')}]) order by substring(id from 2)::int`);
check('the eight entries exist in Needs review, without a body, for the line', learnings.length === 8 && learnings.every((l, i) => l.id === entryIds[i]
  && l.title === TCM.entries[i].title && l.status === 'review' && l.content === null && !l.ai_made && l.business_line === TCM.line), JSON.stringify(learnings.map((l) => [l.id, l.status])));
check('the copied learnings are untouched', JSON.stringify((await rows('select * from public.learnings order by id')).filter((l) => !entryIds.includes(l.id))) === copied);
check('no entry id is a copied id', !entryIds.some((id) => COPY_LEARNING_IDS.includes(id)));
const [bundle] = await rows(`select * from public.knowledge_bundles where id = '${TCM.bundle.id}'`);
check('the bundle is a draft for all creators of the line, flagged for review', !!bundle && bundle.access === 'all' && bundle.business_line === TCM.line
  && bundle.data.status === 'draft' && bundle.data.name === TCM.bundle.name && bundle.data.desc.startsWith("Public sources · awaiting the owner's review")
  && bundle.data.topic === 'cmi.tri' && JSON.stringify(bundle.data.topics2) === '["cmi.fmi","cmi.sfin"]', JSON.stringify(bundle && { ...bundle, data: undefined }));
check('one web source per URL and every passage cited', bundle.data.sources.length === TCM.sources.length && bundle.data.sources.every((s) => s[1] === 'web')
  && bundle.data.chunks.length === TCM.passages.length && bundle.data.chunks.every((c) => /\(Source \d+, retrieved 14 Dec 2026\)$/.test(c[1])));
check('the bundles are the copied B4 and this one', JSON.stringify((await rows('select id from public.knowledge_bundles order by id')).map((r) => r.id)) === JSON.stringify(['B101', 'B4']));
const hits = await rows(scan);
check('the separation scan finds zero hits', hits.length === 0, JSON.stringify(hits));
await db.exec('begin');
await db.exec(`update public.knowledge_bundles set data = jsonb_set(data, '{chunks,0,1}', '"Partner text"') where id = '${TCM.bundle.id}'`);
const planted = await rows(scan);
await db.exec('rollback');
check('the scan does read the passages (a planted name is found)', planted.length === 1 && planted[0].location === 'public.knowledge_bundles.data', JSON.stringify(planted));
const next = (await rows("select nextval('public.learnings_seq') as l, nextval('public.knowledge_bundles_seq') as b"))[0];
check('the next ids come after the new rows', Number(next.l) === 109 && Number(next.b) === 102, JSON.stringify(next));
await db.exec("select setval('public.learnings_seq', 108); select setval('public.knowledge_bundles_seq', 101);");

const once = await snapshot();
await db.exec(tcm);
check('a second run changes nothing', (await snapshot()) === once);

// The review fix of passage 18, on a bundle as first applied (old text) that the owner has since marked indexed.
const fix = read('clearstream-tcm-fix-18.sql');
const [newText, oldText] = [...fix.matchAll(/'(ICMA contrasts[^']*)'/g)].map((m) => m[1]);
const bundleRow = async () => (await rows(`select * from public.knowledge_bundles where id = '${TCM.bundle.id}'`))[0];
const fixed = await bundleRow();
check('the fix holds the regenerated passage 18 text', fixed.data.chunks[17][1] === newText && TCM.passages[17][1].startsWith('ICMA contrasts'));
await db.exec(`update public.knowledge_bundles set data = jsonb_set(jsonb_set(data, '{chunks,17,1}', to_jsonb('${oldText}'::text)), '{status}', '"indexed"') where id = '${TCM.bundle.id}'`);
const before = await bundleRow();
await db.exec(fix);
const after = await bundleRow();
check('the fix changes only passage 18, not status or updated_at', after.data.chunks[17][1] === newText && after.data.status === 'indexed'
  && String(after.updated_at) === String(before.updated_at) && JSON.stringify({ ...after.data, status: 'draft' }) === JSON.stringify(fixed.data));
await db.exec(fix);
check('a second run of the fix changes nothing', JSON.stringify(await bundleRow()) === JSON.stringify(after));
await db.exec(`update public.knowledge_bundles set data = jsonb_set(data, '{chunks,17,1}', '"Edited by the owner"') where id = '${TCM.bundle.id}'`);
await db.exec(fix);
check('the fix leaves an owner-edited passage alone', (await bundleRow()).data.chunks[17][1] === 'Edited by the owner');
await db.exec(`update public.knowledge_bundles set data = '${JSON.stringify(fixed.data).replace(/'/g, "''")}'::jsonb where id = '${TCM.bundle.id}'`);

// The AI-label fix, on the live row as the owner left it when approving the bundle (review date in the description).
const labelFix = read('clearstream-tcm-fix-ai-label.sql');
const approvedDesc = (await bundleRow()).data.desc.replace("awaiting the owner's review", 'reviewed by the owner on 14 Dec 2026').replace(' Made with AI from the listed public sources.', '');
const reviewedDesc = approvedDesc + ' Made with AI from the listed public sources.';
await db.exec(`update public.knowledge_bundles set data = jsonb_set(data, '{desc}', to_jsonb('${approvedDesc.replace(/'/g, "''")}'::text)) where id = '${TCM.bundle.id}'`);
const unlabelled = await bundleRow();
await db.exec(labelFix);
const relabelled = await bundleRow();
check('the label fix keeps the review date and adds Made with AI, and touches nothing else', relabelled.data.desc === reviewedDesc && reviewedDesc.endsWith('Made with AI from the listed public sources.')
  && String(relabelled.updated_at) === String(unlabelled.updated_at) && JSON.stringify({ ...relabelled.data, desc: 0 }) === JSON.stringify({ ...unlabelled.data, desc: 0 }));
await db.exec(labelFix);
check('a second run of the label fix changes nothing', JSON.stringify(await bundleRow()) === JSON.stringify(relabelled));
await db.exec(`update public.knowledge_bundles set data = jsonb_set(data, '{desc}', '"Edited by the owner"') where id = '${TCM.bundle.id}'`);
await db.exec(labelFix);
check('the label fix leaves an owner-edited description alone', (await bundleRow()).data.desc === 'Edited by the owner');
await db.exec(`update public.knowledge_bundles set data = '${JSON.stringify(fixed.data).replace(/'/g, "''")}'::jsonb where id = '${TCM.bundle.id}'`);

await db.exec("update public.learnings set title = 'Made by someone else' where id = 'L103'");
const refused = await raises(tcm);
check('an id that holds another row makes it refuse, and nothing changes', refused.includes('already holds another row')
  && (await rows("select title from public.learnings where id = 'L103'"))[0].title === 'Made by someone else', refused);
await db.exec(`update public.learnings set title = '${TCM.entries[2].title}' where id = 'L103'`);
await db.exec(`insert into public.knowledge_bundles (id, access, data) values ('B1765720000000', 'admins', '{"name":"Made in the Knowledge screen"}')`);
check('a bundle id made in the Knowledge screen (a timestamp) does not stop it', (await raises(tcm)) === '');

const bad = results.filter((r) => !r).length;
console.log(results.length - bad + '/' + results.length + ' triparty content checks pass (PGlite)');
process.exit(bad ? 1 : 0);
