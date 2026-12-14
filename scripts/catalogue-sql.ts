// Generates supabase/instances/clearstream-catalogue.sql from the live rows of the linked project (read-only SELECTs, task C.2).
//   node --experimental-strip-types scripts/catalogue-sql.ts
import { writeFileSync } from 'node:fs';
import clearstream from '../supabase/functions/_shared/instances/clearstream.ts';
import { COPY_BUNDLE_IDS, COPY_LEARNING_IDS } from '../supabase/instances/clearstream-catalogue.list.ts';
import { buildCatalogueSql, type CatalogueRow } from '../src/logic/catalogueSql.ts';
import { query } from './live-query.ts';

const rows = (table: string, ids: readonly string[]) => {
  const list = ids.map((id) => "'" + id + "'").join(', ');
  const found = query<{ r: CatalogueRow }>(`select to_jsonb(t) as r from public.${table} t where id in (${list}) order by id`).map((x) => x.r);
  const missing = ids.filter((id) => !found.some((r) => r.id === id));
  if (missing.length) throw new Error(table + ': not in the source project: ' + missing.join(', '));
  return found;
};

const [analyst, , senior, , vice] = [clearstream.stages[0], clearstream.stages[1], clearstream.stages[2], clearstream.stages[3], clearstream.stages[4]];
const sql = buildCatalogueSql({
  learnings: rows('learnings', COPY_LEARNING_IDS),
  bundles: rows('knowledge_bundles', COPY_BUNDLE_IDS),
  line: clearstream.lines[0],
  stageByLevel: { 1: analyst, 2: analyst, 3: senior, 4: vice, 5: vice },
});
const target = new URL('../supabase/instances/clearstream-catalogue.sql', import.meta.url);
writeFileSync(target, sql);
console.log('written ' + target.pathname + ' (' + COPY_LEARNING_IDS.length + ' learnings, ' + COPY_BUNDLE_IDS.length + ' bundles)');
