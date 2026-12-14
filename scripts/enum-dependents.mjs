// Prints the inventory of everything that depends on the enum types public.business_line and public.career_stage,
// read from the catalogue of a PGlite build of the migrations (not from a grep):
//   node scripts/enum-dependents.mjs [root] [until-version, default 20261119130000]
// Columns (scalar or array) with their defaults; functions by signature or return type, and by body text (casts and
// plpgsql declarations, which pg_depend does not track); policies that depend on those columns, functions or types;
// and every other object pg_depend ties to the types (constraints, indexes, triggers, views).
import { newSupabaseDb, runMigrations } from './pglite-supabase.mjs';

const root = process.argv[2] || '.';
const until = process.argv[3] || '20261119130000';
const db = await newSupabaseDb();
await runMigrations(db, root, { until });

const TYPES = `select t.oid from pg_type t where t.typnamespace = 'public'::regnamespace and t.typname in ('business_line', 'career_stage')
  union select t.typarray from pg_type t where t.typnamespace = 'public'::regnamespace and t.typname in ('business_line', 'career_stage')`;
const COLUMNS = `select a.attrelid, a.attnum, a.attrelid::regclass::text as rel, a.attname, format_type(a.atttypid, a.atttypmod) as type,
    pg_get_expr(d.adbin, d.adrelid) as default_expr
  from pg_attribute a join pg_class c on c.oid = a.attrelid left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
  where a.atttypid in (${TYPES}) and a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p', 'v', 'm', 'f')`;
const FUNCS = `select p.oid, p.oid::regprocedure::text as sig, pg_get_function_result(p.oid) as returns,
    case when p.prorettype in (${TYPES}) or p.proargtypes::oid[] && array(${TYPES}) or p.proallargtypes && array(${TYPES})
      then 'signature' else 'body' end as why
  from pg_proc p where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
    and (p.prorettype in (${TYPES}) or p.proargtypes::oid[] && array(${TYPES}) or coalesce(p.proallargtypes && array(${TYPES}), false)
      or p.prosrc ~ 'public\\.(business_line|career_stage)\\M')`;

const q = async (sql) => (await db.query(sql)).rows;
const columns = await q(`${COLUMNS} order by 3, 4`);
const funcs = await q(`${FUNCS} order by why desc, sig`);
const policies = await q(`with cols as (${COLUMNS}), fns as (${FUNCS})
  select distinct pol.polrelid::regclass::text as rel, pol.polname
  from pg_policy pol join pg_depend d on d.classid = 'pg_policy'::regclass and d.objid = pol.oid
  where (d.refclassid = 'pg_proc'::regclass and d.refobjid in (select oid from fns where why = 'signature'))
     or (d.refclassid = 'pg_class'::regclass and (d.refobjid, d.refobjsubid) in (select attrelid, attnum from cols))
     or (d.refclassid = 'pg_type'::regclass and d.refobjid in (${TYPES}))
  order by 1, 2`);
const others = await q(`select distinct d.classid::regclass::text as catalog, pg_describe_object(d.classid, d.objid, d.objsubid) as object, d.deptype
  from pg_depend d where d.refclassid = 'pg_type'::regclass and d.refobjid in (${TYPES})
    and d.classid not in ('pg_proc'::regclass, 'pg_policy'::regclass, 'pg_type'::regclass)
    and not (d.classid = 'pg_class'::regclass and d.objsubid > 0)
  order by 1, 2`);
const views = await q(`select distinct ev.ev_class::regclass::text as view from pg_rewrite ev join pg_depend d on d.classid = 'pg_rewrite'::regclass and d.objid = ev.oid
  where (d.refclassid = 'pg_class'::regclass and (d.refobjid, d.refobjsubid) in (select attrelid, attnum from (${COLUMNS}) c))
     or (d.refclassid = 'pg_type'::regclass and d.refobjid in (${TYPES})) order by 1`);
const triggers = await q(`select tg.tgrelid::regclass::text as rel, tg.tgname from pg_trigger tg join pg_depend d on d.classid = 'pg_trigger'::regclass and d.objid = tg.oid
  where d.refclassid = 'pg_class'::regclass and (d.refobjid, d.refobjsubid) in (select attrelid, attnum from (${COLUMNS}) c) order by 1, 2`);

console.log(`# Dependents of public.business_line and public.career_stage (migrations up to ${until})`);
console.log(`\n## Columns (${columns.length})`);
columns.forEach((c) => console.log(`- ${c.rel}.${c.attname} ${c.type}${c.default_expr ? ` default ${c.default_expr}` : ''}`));
console.log(`\n## Functions by signature or return type (${funcs.filter((f) => f.why === 'signature').length})`);
funcs.filter((f) => f.why === 'signature').forEach((f) => console.log(`- ${f.sig} returns ${f.returns}`));
console.log(`\n## Functions that name a type in their body only (${funcs.filter((f) => f.why === 'body').length})`);
funcs.filter((f) => f.why === 'body').forEach((f) => console.log(`- ${f.sig}`));
console.log(`\n## Policies (${policies.length})`);
policies.forEach((p) => console.log(`- ${p.rel}: "${p.polname}"`));
console.log(`\n## Views and rules (${views.length})`);
views.forEach((v) => console.log(`- ${v.view}`));
console.log(`\n## Triggers on the columns (${triggers.length})`);
triggers.forEach((t) => console.log(`- ${t.rel}: ${t.tgname}`));
console.log(`\n## Other objects tied to the types (${others.length})`);
others.forEach((o) => console.log(`- [${o.catalog}] ${o.object} (${o.deptype})`));
process.exit(0);
