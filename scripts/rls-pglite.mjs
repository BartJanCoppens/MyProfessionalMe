// Runs every migration and supabase/tests/rls.sql on PGlite (Postgres 17 in Node), with the Supabase stand-in of
// scripts/pglite-supabase.mjs, so the RLS checks can be tried without the live project and without Docker:
//   npm i --no-save @electric-sql/pglite@0.3.15 && node scripts/rls-pglite.mjs . [real]
// 'real' adds accounts in every line and a second General Admin, as in the live project (routing picks at random).
// Before the creation-rules migration (20261102080340) it inserts v0.6.0 data in the old topic model (one grant for
// format Micro-guide, the Micro-guide policy, a contribution at quality & risk), standing in for the live data that
// migration carries over. SHOW=<prefix> prints the checks whose name starts with it. The live check stays `npm run test:db`.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { addRealUsers, newSupabaseDb, runMigrations } from './pglite-supabase.mjs';

const root = process.argv[2] || '.';
const db = await newSupabaseDb();
try { await runMigrations(db, root); } catch (e) { console.error(e.message); process.exit(1); }
if (process.argv[3] === 'real') await addRealUsers(db);
// rls.sql ends with a rollback; here the whole database is thrown away instead, so the result rows can be read.
const sql = readFileSync(join(root, 'supabase/tests/rls.sql'), 'utf8').replace(/\nrollback;\s*$/, '\n');
let res;
try { res = await db.exec(sql); } catch (e) { console.error('RLS SCRIPT FAILED', e.message, e.where || ''); process.exit(1); }
const rows = res[res.length - 1].rows;
const bad = rows.filter((r) => r.result !== 'PASS');
if (process.env.SHOW) rows.filter((r) => r.check_name.startsWith(process.env.SHOW)).forEach((r) => console.log(r.result, r.check_name, '|', r.actual));
bad.forEach((r) => console.log('FAIL', r.check_name, '| expected', r.expected, '| actual', r.actual));
console.log(rows.length - bad.length + '/' + rows.length + ' RLS checks pass (PGlite)');
process.exit(bad.length ? 1 : 0);
