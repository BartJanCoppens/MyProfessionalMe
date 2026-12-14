// Writes one instance's generated SQL to stdout:
//   node --experimental-strip-types scripts/instance-sql.ts <instance-id>          the setup script (supabase/instances/<id>.sql)
//   node --experimental-strip-types scripts/instance-sql.ts <instance-id> --scan   the read-only separation scan (supabase/instances/<id>.scan.sql)
import { INSTANCE_IDS } from '../supabase/functions/_shared/instances/index.ts';
import { instanceSql, scanSql } from './instance-sql-build.ts';

const [id, flag] = process.argv.slice(2);
if (!INSTANCE_IDS.includes(id as never) || (flag && flag !== '--scan')) {
  console.error('Usage: instance-sql.ts <' + INSTANCE_IDS.join('|') + '> [--scan]');
  process.exit(2);
}
const load = async (i: string): Promise<import('../supabase/functions/_shared/instances/types.ts').Instance> => (await import('../supabase/functions/_shared/instances/' + i + '.ts')).default;
const instance = await load(id);
process.stdout.write(flag ? scanSql(instance, await Promise.all(INSTANCE_IDS.filter((o) => o !== id).map(load))) : instanceSql(instance));
