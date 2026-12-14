// The normalised schema snapshot of scripts/schema-snapshot.mjs: one key per object (kind:schema.table.name), with the
// enum type names business_line and career_stage written as text, so a column or signature that only changed type
// compares equal. Bodies are compared by a hash of their text with the type names normalised and spaces collapsed.
import { createHash } from 'node:crypto';

const SCHEMAS = `('public', 'private', 'storage')`;
// A type in a type position (signature, result, column type): after start, '(', ',' or a space; before '[]', ')', ',' or the end.
export const normType = (s) => s && s.replace(/(^|[(,\s])(public\.)?(business_line|career_stage)(?=\[\]|[),]|$)/g, '$1text');
// A cast in an expression.
export const normExpr = (s) => s && s.replace(/::(public\.)?(business_line|career_stage)\b/g, '::text');
const hash = (s) => createHash('sha256').update((s || '').replace(/public\.(business_line|career_stage)\b/g, 'text').replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 16);

const QUERIES = {
  column: `select n.nspname||'.'||c.relname||'.'||a.attname as key, format_type(a.atttypid, a.atttypmod) as type, a.attnotnull as notnull,
      pg_get_expr(d.adbin, d.adrelid) as default_expr, a.attacl::text as acl
    from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where n.nspname in ${SCHEMAS} and c.relkind in ('r', 'p', 'v', 'm') and a.attnum > 0 and not a.attisdropped`,
  table: `select n.nspname||'.'||c.relname as key, c.relacl::text as acl, c.relrowsecurity as rls, c.relforcerowsecurity as force_rls
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ${SCHEMAS} and c.relkind in ('r', 'p', 'v', 'm')`,
  constraint: `select n.nspname||'.'||c.relname||'.'||k.conname as key, pg_get_constraintdef(k.oid) as def
    from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname in ${SCHEMAS}`,
  index: `select schemaname||'.'||tablename||'.'||indexname as key, indexdef as def from pg_indexes where schemaname in ${SCHEMAS}`,
  trigger: `select n.nspname||'.'||c.relname||'.'||t.tgname as key, pg_get_triggerdef(t.oid) as def
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname in ${SCHEMAS} and not t.tgisinternal`,
  policy: `select schemaname||'.'||tablename||'.'||policyname as key, cmd, roles::text as roles, permissive, qual, with_check from pg_policies where schemaname in ${SCHEMAS}`,
  function: `select p.oid::regprocedure::text as key, pg_get_function_arguments(p.oid) as args, pg_get_function_result(p.oid) as result,
      p.prosecdef as definer, p.provolatile as volatility, p.proconfig::text as config, p.proacl::text as acl, l.lanname as language,
      p.prosrc as body, obj_description(p.oid, 'pg_proc') as comment
    from pg_proc p join pg_language l on l.oid = p.prolang join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private')`,
};

const SHAPE = {
  column: (r) => ({ type: normType(r.type), notnull: r.notnull, default: normExpr(r.default_expr), acl: r.acl }),
  constraint: (r) => normExpr(r.def),
  index: (r) => normExpr(r.def),
  trigger: (r) => r.def,
  policy: (r) => ({ cmd: r.cmd, roles: r.roles, permissive: r.permissive, using: normExpr(r.qual), check: normExpr(r.with_check) }),
  function: (r) => ({ args: normType(r.args), result: normType(r.result), definer: r.definer, volatility: r.volatility, config: r.config,
    acl: r.acl, language: r.language, body: hash(r.body), comment: r.comment }),
};
export async function snapshot(db) {
  const out = {};
  for (const [kind, sql] of Object.entries(QUERIES)) {
    for (const r of (await db.query(sql)).rows) {
      if (kind === 'table') { // table grants and RLS flags
        out['grant:' + r.key] = r.acl;
        out['rls:' + r.key] = { rls: r.rls, force_rls: r.force_rls };
      } else out[kind + ':' + (kind === 'function' ? normType(r.key) : r.key)] = SHAPE[kind](r);
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}
