// The data half of the dry run in scripts/schema-snapshot.mjs: rows in every column the conversion changes, inserted on
// the schema before it (as the live project has them), and the row counts and value counts read before and after.
import { addRealUsers } from './pglite-supabase.mjs';

// Every column of public.business_line or public.career_stage (scripts/enum-dependents.mjs), with what it references.
export const CONVERTED = [
  { table: 'profiles', column: 'business_line', ref: 'business_lines' },
  { table: 'profiles', column: 'career_stage', ref: 'career_stages' },
  { table: 'user_roles', column: 'business_line', ref: 'business_lines' },
  { table: 'learnings', column: 'business_line', ref: 'business_lines' },
  { table: 'knowledge_bundles', column: 'business_line', ref: 'business_lines' },
  { table: 'contributions', column: 'business_line', ref: 'business_lines' },
  { table: 'contributions', column: 'audience_stage', ref: 'career_stages' },
  { table: 'curriculum_mappings', column: 'stage', ref: 'career_stages' },
  { table: 'trajectories', column: 'business_line', ref: 'business_lines' },
  { table: 'creator_rules', column: 'lines', ref: 'business_lines', array: true },
  { table: 'review_policies', column: 'lines', ref: 'business_lines', array: true },
];

// Accounts on every line (the 'real' run), a stage per person, a Domain Admin per line, line-owned content and rules.
const DATA = `
update public.profiles set career_stage = 'Senior manager' where email = 'r1@x';
update public.profiles set career_stage = 'Partner' where email = 'r3@x';
update public.profiles set career_stage = 'Analyst' where email = 'r4@x';
insert into public.user_roles (user_id, role, business_line) values
  ('22222222-2222-2222-2222-222222222221', 'domain_admin', 'Consulting'), ('22222222-2222-2222-2222-222222222223', 'domain_admin', 'Tax & Legal'),
  ('22222222-2222-2222-2222-222222222224', 'domain_admin', 'Audit');
insert into public.learnings (id, title, domain, level, format, source, hours, business_line, status) values
  ('LSNAP1', 'Audit sampling', 'tech', 2, 'E-learning', 'Internal academy', 1, 'Audit', 'draft'),
  ('LSNAP2', 'Transfer pricing', 'tech', 2, 'E-learning', 'Internal academy', 1, 'Tax & Legal', 'published');
insert into public.knowledge_bundles (id, business_line, access, data) values ('BSNAP1', 'Audit', 'admins', '{}'::jsonb);
insert into public.trajectories (id, name, credential, months, business_line, maps) values
  ('TSNAP1', 'Audit path', 'Certificate', 12, 'Audit', '[["Audit","Manager","mandatory"],["ind:energy","Director","advised"]]'::jsonb);
insert into public.creator_rules (user_id, lines) values ('22222222-2222-2222-2222-222222222222', '{Consulting,Audit}');
insert into public.review_policies (lines, peers) values ('{Tax & Legal}', 1);
update public.contributions set business_line = 'Consulting', audience_stage = 'Senior consultant' where id = '44444444-4444-4444-4444-444444444444';
`;

export async function insertData(db) {
  await addRealUsers(db);
  await db.exec(DATA);
}

export async function readData(db) {
  const out = {};
  for (const c of CONVERTED) {
    const value = c.array ? `unnest(${c.column})::text` : `${c.column}::text`;
    const rows = (await db.query(`select count(*)::int as n from public.${c.table}`)).rows[0].n;
    const values = (await db.query(`select v, count(*)::int as n from (select ${value} as v from public.${c.table}) x group by v order by v nulls first`)).rows;
    out[`${c.table}.${c.column}`] = { rows, values: values.map((r) => `${r.v ?? 'null'}: ${r.n}`) };
  }
  return out;
}
