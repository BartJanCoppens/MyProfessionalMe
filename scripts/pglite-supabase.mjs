// Shared by the PGlite scripts (rls-pglite, enum-dependents, schema-snapshot): a PGlite database (Postgres 17 in Node)
// with a stand-in for Supabase's auth schema, roles, Vault (plain text, same function names) and Storage (tables only),
// and the migration runner with the v0.6.0 seed that stands in for the live data of the creation-rules migration.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const STAND_IN = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')), '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
grant usage on schema public to service_role;
-- Supabase Vault stand-in: same names and positional arguments, no encryption, no access for client roles.
create schema vault;
create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, description text not null default '', secret text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create view vault.decrypted_secrets as select id, name, description, secret, secret as decrypted_secret, created_at, updated_at from vault.secrets;
create function vault.create_secret(new_secret text, new_name text default null, new_description text default '') returns uuid language sql as $$
  insert into vault.secrets (secret, name, description) values (new_secret, new_name, coalesce(new_description, '')) returning id $$;
create function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null) returns void language sql as $$
  update vault.secrets set secret = coalesce(new_secret, secret), name = coalesce(new_name, name), description = coalesce(new_description, description), updated_at = now() where id = secret_id $$;
revoke all on schema vault from public; revoke execute on all functions in schema vault from public;
-- Supabase Storage stand-in: the bucket and object columns the migrations and checks use, RLS on objects, the client
-- grants Supabase gives, and its guard against deleting rows directly (the Storage API sets storage.allow_delete_query).
create schema storage;
create table storage.buckets (id text primary key, name text not null, owner uuid, public boolean default false, file_size_limit bigint, allowed_mime_types text[],
  created_at timestamptz default now(), updated_at timestamptz default now());
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner uuid, metadata jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.buckets, storage.objects to anon, authenticated, service_role;
create function storage.protect_delete() returns trigger language plpgsql as $$ begin
  if coalesce(current_setting('storage.allow_delete_query', true), 'false') <> 'true' then
    raise exception 'Direct deletion from storage tables is not allowed. Use the Storage API instead.' using errcode = '42501'; end if;
  return null; end $$;
create trigger protect_objects_delete before delete on storage.objects for each statement execute function storage.protect_delete();
`;

// The first System Admin (the bootstrap email of the first migration), then v0.6.0 data in the topic model:
// a grant for format Micro-guide, the Micro-guide policy, a contribution at quality & risk.
const SEED_V060 = `insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'bart.jan.coppens@intelli-select.com');
  update public.profiles set business_line = 'Consulting', full_name = 'Admin Person' where id = '11111111-1111-1111-1111-111111111111';
  insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333331','author@x'),('33333333-3333-3333-3333-333333333332','peer@x'),('33333333-3333-3333-3333-333333333333','ga@x');
  update public.profiles set business_line = 'Consulting', full_name = 'Seed Author' where email in ('author@x','peer@x');
  insert into public.user_roles (user_id, role) values ('33333333-3333-3333-3333-333333333333','general_admin');
  insert into public.creator_grants (user_id, topic_kind, topic_value) values ('33333333-3333-3333-3333-333333333331','format','Micro-guide');
  insert into public.review_policies (topic_kind, topic_value, peers, expert, quality) values ('format','Micro-guide',1,false,true);
  insert into public.contributions (id, author_id, topic_kind, topic_value, type, title, domain, takeaway, status, step, submitted_at)
    values ('44444444-4444-4444-4444-444444444444','33333333-3333-3333-3333-333333333331','format','Micro-guide','Micro-guide','Three questions that expose scope creep','prof','Ask what changed, who asked and what it costs.','review',3,now());
  insert into public.contribution_reviews (contribution_id, step, slot, reviewer_id, verdict) values
    ('44444444-4444-4444-4444-444444444444',1,1,'33333333-3333-3333-3333-333333333332','approved'),
    ('44444444-4444-4444-4444-444444444444',3,1,'33333333-3333-3333-3333-333333333333','pending');`;

// 'real': accounts in every line and a second General Admin, as in the live project (routing picks at random).
const REAL_USERS = `insert into auth.users (id, email) values
  ('22222222-2222-2222-2222-222222222221','r1@x'),('22222222-2222-2222-2222-222222222222','r2@x'),('22222222-2222-2222-2222-222222222223','r3@x'),
  ('22222222-2222-2222-2222-222222222224','r4@x'),('22222222-2222-2222-2222-222222222225','r5@x');
  update public.profiles set business_line = 'Consulting' where email in ('r1@x','r2@x');
  update public.profiles set business_line = 'Tax & Legal' where email in ('r3@x');
  update public.profiles set business_line = 'Audit' where email in ('r4@x','r5@x');
  insert into public.user_roles (user_id, role) values ('22222222-2222-2222-2222-222222222225','general_admin');`;

export async function newSupabaseDb() {
  const db = new PGlite();
  await db.exec(STAND_IN);
  return db;
}

export function migrationFiles(root) {
  return readdirSync(join(root, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort();
}

// Runs the migrations whose file name sorts within [from, until] (inclusive prefix match on the version),
// seeding the v0.6.0 data just before the creation-rules migration when that migration is in range.
export async function runMigrations(db, root, { from = '', until = '99999999999999' } = {}) {
  for (const f of migrationFiles(root).filter((x) => x >= from && x.slice(0, 14) <= until)) {
    if (f.startsWith('20261102080340')) await db.exec(SEED_V060);
    try { await db.exec(readFileSync(join(root, 'supabase/migrations', f), 'utf8')); }
    catch (e) { throw new Error(`MIGRATION FAILED ${f}: ${e.message}`); }
  }
}

export async function addRealUsers(db) {
  await db.exec(REAL_USERS);
}

// A new instance project (Phase C checks): no accounts yet, and the CLI's migration history with a statement that names the first company.
export async function asNewInstanceProject(db) {
  await db.exec('alter table public.user_roles disable trigger user; delete from auth.users; alter table public.user_roles enable trigger user;');
  await db.exec(`create schema supabase_migrations;
  create table supabase_migrations.schema_migrations (version text primary key, name text, statements text[]);
  insert into supabase_migrations.schema_migrations values ('20261030210558', 'auth_and_roles', array['-- Consulting']);`);
}
