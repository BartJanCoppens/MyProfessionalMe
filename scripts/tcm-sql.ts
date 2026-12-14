// Generates supabase/instances/clearstream-tcm.sql from supabase/instances/clearstream-tcm.data.ts (tasks C.3, C.4). Offline: reads no database.
//   VITE_INSTANCE=clearstream node --experimental-strip-types scripts/tcm-sql.ts
// Loaded through Vite so the bundle's retrieval model is the app's own mkModels(['precise']) (src/data.ts needs the instance aliases).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const vite = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { mkModels } = await vite.ssrLoadModule('/src/data.ts');
  const { buildTcmSql } = await vite.ssrLoadModule('/src/logic/tcmSql.ts');
  const { TCM } = await vite.ssrLoadModule('/supabase/instances/clearstream-tcm.data.ts');
  const target = new URL('../supabase/instances/clearstream-tcm.sql', import.meta.url);
  writeFileSync(target, buildTcmSql(TCM, mkModels(['precise'])));
  console.log('written ' + target.pathname + ' (' + TCM.passages.length + ' passages, ' + TCM.sources.length + ' sources, ' + TCM.entries.length + ' entries)');
} finally {
  await vite.close();
}
