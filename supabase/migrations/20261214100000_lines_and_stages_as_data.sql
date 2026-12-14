-- Lines and career stages become per-instance data (Clearstream plan, Task A.1, owner decision C2).
--
-- The enums public.business_line and public.career_stage become the reference tables public.business_lines and
-- public.career_stages, seeded from this database's own enum values, so this file names no line or stage (checked by
-- src/logic/migrationValues.sync.test.ts). Every column of either type becomes text (or text[]) in place, with a foreign
-- key, or a trigger for arrays, audiences and trajectory maps. Everything that depended on the types (the inventory of
-- scripts/enum-dependents.mjs: 11 columns, 15 functions, 20 policies, 3 defaults) is dropped without cascade and
-- recreated from its latest migration with only the type changed, so a missed dependent aborts the whole file.
-- Exceptions, each deliberate: the literal line lists of can_edit_audience, trajectory_maps_ok and the curriculum_mappings
-- audience check become lookups or shape rules, and the 'tl' bundle access means creators in the bundle's own line.
-- The dry run is scripts/schema-snapshot.mjs; the rollback note is in docs/decisions.md.

-- ---------- 1. the reference tables ----------

create table public.business_lines (
  name text primary key check (char_length(name) between 1 and 80),
  position smallint not null unique check (position >= 0)
);
create table public.career_stages (
  name text primary key check (char_length(name) between 1 and 80),
  position smallint not null unique check (position >= 0)
);
alter table public.business_lines enable row level security;
alter table public.career_stages enable row level security;
revoke all on public.business_lines, public.career_stages from anon, authenticated;
grant select on public.business_lines, public.career_stages to authenticated;
create policy "business_lines: read" on public.business_lines for select to authenticated using (true);
create policy "career_stages: read" on public.career_stages for select to authenticated using (true);

-- ---------- 2. seeded from this database's own enums, in their order ----------

insert into public.business_lines (name, position)
  select e::text, (o - 1)::smallint from unnest(enum_range(null::public.business_line)) with ordinality as t(e, o);
insert into public.career_stages (name, position)
  select e::text, (o - 1)::smallint from unnest(enum_range(null::public.career_stage)) with ordinality as t(e, o);

-- The 'tl' bundle access named one line; it now means "creators in the bundle's own line". That is the same only when
-- every 'tl' bundle belongs to one line (live on 14 Dec 2026: one 'tl' bundle, in that line).
do $$ begin
  if exists (select 1 from public.knowledge_bundles where access = 'tl' and business_line is null)
     or (select count(distinct business_line) from public.knowledge_bundles where access = 'tl') > 1 then
    raise exception 'A ''tl'' knowledge bundle has no business line, or the ''tl'' bundles span several lines: decide their access first';
  end if;
end $$;

-- ---------- 3. the policies that depend on the columns or functions ----------

drop policy "contributions: author adds" on public.contributions;
drop policy "contributions: author edits" on public.contributions;
drop policy "creator_rules: grant" on public.creator_rules;
drop policy "creator_rules: revoke" on public.creator_rules;
drop policy "knowledge_bundles: admins add" on public.knowledge_bundles;
drop policy "knowledge_bundles: admins edit" on public.knowledge_bundles;
drop policy "knowledge_bundles: admins remove" on public.knowledge_bundles;
drop policy "knowledge_bundles: read" on public.knowledge_bundles;
drop policy "learnings: admins add" on public.learnings;
drop policy "learnings: admins edit" on public.learnings;
drop policy "learnings: admins remove" on public.learnings;
drop policy "learnings: read" on public.learnings;
drop policy "profiles: update managed" on public.profiles;
drop policy "review_policies: add" on public.review_policies;
drop policy "review_policies: edit" on public.review_policies;
drop policy "review_policies: remove" on public.review_policies;
drop policy "trajectories: admins add" on public.trajectories;
drop policy "trajectories: admins edit" on public.trajectories;
drop policy "trajectories: admins remove" on public.trajectories;
drop policy "trajectories: read" on public.trajectories;

-- ---------- 4. the functions with a type in their signature or result ----------

drop function public.attendance_roster(text);
drop function public.waiting_submissions();
drop function private.can_write_trajectory(public.business_line, text, jsonb);
drop function private.may_create(public.business_line, text, text, text, text, text, uuid);
drop function private.plan_draft_matches(text, text, public.business_line, text, text, text, uuid);
drop function private.may_create(public.business_line, text, text, text);
drop function private.can_set_policy(public.business_line[]);
drop function private.can_grant_rule(uuid, public.business_line[]);
drop function private.policy_for(public.business_line, text, text, text);
drop function private.rules_allow(uuid, public.business_line, text, text, text);
drop function private.rule_matches(public.business_line[], text[], text[], text[], public.business_line, text, text, text);
drop function private.my_admin_lines();
drop function private.peer_candidates(uuid, public.business_line);
drop function private.can_edit_content(public.business_line);
drop function private.can_manage_line(public.business_line);

-- ---------- 5. the columns, in place (values unchanged; Postgres rebuilds their indexes) ----------

alter table public.contributions alter column audience_stage drop default;
alter table public.creator_rules alter column lines drop default;
alter table public.review_policies alter column lines drop default;
alter table public.profiles alter column business_line type text using business_line::text,
  alter column career_stage type text using career_stage::text;
alter table public.user_roles alter column business_line type text using business_line::text;
alter table public.learnings alter column business_line type text using business_line::text;
alter table public.knowledge_bundles alter column business_line type text using business_line::text;
alter table public.contributions alter column business_line type text using business_line::text,
  alter column audience_stage type text using audience_stage::text;
alter table public.curriculum_mappings alter column stage type text using stage::text;
alter table public.trajectories alter column business_line type text using business_line::text;
alter table public.creator_rules alter column lines type text[] using lines::text[];
alter table public.review_policies alter column lines type text[] using lines::text[];
alter table public.creator_rules alter column lines set default '{}';
alter table public.review_policies alter column lines set default '{}';

-- ---------- 6. the types (no cascade: a missed dependent aborts here) ----------

drop type public.business_line;
drop type public.career_stage;

-- ---------- 7. only the instance's lines and stages ----------

alter table public.profiles add constraint profiles_business_line_fkey foreign key (business_line) references public.business_lines (name) on update cascade,
  add constraint profiles_career_stage_fkey foreign key (career_stage) references public.career_stages (name) on update cascade;
alter table public.user_roles add constraint user_roles_business_line_fkey foreign key (business_line) references public.business_lines (name) on update cascade;
alter table public.learnings add constraint learnings_business_line_fkey foreign key (business_line) references public.business_lines (name) on update cascade;
alter table public.knowledge_bundles add constraint knowledge_bundles_business_line_fkey foreign key (business_line) references public.business_lines (name) on update cascade;
alter table public.contributions add constraint contributions_business_line_fkey foreign key (business_line) references public.business_lines (name) on update cascade,
  add constraint contributions_audience_stage_fkey foreign key (audience_stage) references public.career_stages (name) on update cascade;
alter table public.curriculum_mappings add constraint curriculum_mappings_stage_fkey foreign key (stage) references public.career_stages (name) on update cascade;
alter table public.trajectories add constraint trajectories_business_line_fkey foreign key (business_line) references public.business_lines (name) on update cascade;

-- An audience is a lens (ind:, tec:, amb:, pro:) or a business line of this instance.
create function private.audience_known(audience text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select audience ~ '^(ind|tec|amb|pro):[a-z]+$' or exists (select 1 from public.business_lines where name = audience);
$$;

create function private.lines_active()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare unknown text;
begin
  select l into unknown from unnest(new.lines) l where not exists (select 1 from public.business_lines b where b.name = l) limit 1;
  if found then raise exception 'Unknown business line: %', unknown using errcode = 'foreign_key_violation'; end if;
  return new;
end $$;

create function private.audience_active()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.audience_known(new.audience) then
    raise exception 'Unknown audience: %', new.audience using errcode = 'foreign_key_violation';
  end if;
  return new;
end $$;

-- The shape of the maps stays the check constraint's job (private.trajectory_maps_ok); this checks the names.
create function private.trajectory_maps_active()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare unknown jsonb;
begin
  if jsonb_typeof(new.maps) = 'array' then
    select m into unknown from jsonb_array_elements(new.maps) m
    where jsonb_typeof(m) = 'array'
      and (not private.audience_known(m ->> 0) or not exists (select 1 from public.career_stages s where s.name = m ->> 1))
    limit 1;
    if found then raise exception 'Unknown audience or career stage in map: %', unknown using errcode = 'foreign_key_violation'; end if;
  end if;
  return new;
end $$;

revoke execute on function private.audience_known(text), private.lines_active(), private.audience_active(), private.trajectory_maps_active()
  from public, anon, authenticated;
create trigger creator_rules_lines_active before insert or update of lines on public.creator_rules
  for each row execute function private.lines_active();
create trigger review_policies_lines_active before insert or update of lines on public.review_policies
  for each row execute function private.lines_active();
create trigger curriculum_mappings_audience_active before insert or update of audience on public.curriculum_mappings
  for each row execute function private.audience_active();
create trigger trajectories_maps_active before insert or update of maps on public.trajectories
  for each row execute function private.trajectory_maps_active();

-- ---------- 8. the default stage: the one at position 1 (Consultant on the current instance, as before) ----------

create function private.default_stage()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select name from public.career_stages where position = 1;
$$;
-- A column default runs as the inserting role, so it needs execute.
revoke execute on function private.default_stage() from public, anon;
grant execute on function private.default_stage() to authenticated, service_role;
alter table public.contributions alter column audience_stage set default private.default_stage();

-- ---------- 9. the functions again, from their latest migration; only the type is text ----------

-- 20261030210558_auth_and_roles
create function private.can_manage_line(line text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_system_admin() or exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'domain_admin' and business_line = line
  );
$$;

-- 20261101141745_content_tables
create function private.can_edit_content(line text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_system_admin() or private.is_general_admin() or (line is not null and exists (
    select 1 from public.user_roles where user_id = (select auth.uid()) and role = 'domain_admin' and business_line = line
  ));
$$;

-- 20261102080340_creation_rules
create function private.my_admin_lines()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(business_line), '{}') from public.user_roles where user_id = (select auth.uid()) and role = 'domain_admin';
$$;

create function private.rule_matches(r_lines text[], r_formats text[], r_domains text[], r_audiences text[],
                                     p_line text, p_format text, p_domain text, p_audience text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (cardinality(r_lines) = 0 or coalesce(p_line = any(r_lines), false))
     and (cardinality(r_formats) = 0 or coalesce(p_format = any(r_formats), false))
     and (cardinality(r_domains) = 0 or coalesce(p_domain = any(r_domains), false))
     and (cardinality(r_audiences) = 0 or coalesce(p_audience = any(r_audiences), false));
$$;

create function private.rules_allow(p_user uuid, p_line text, p_format text, p_domain text, p_audience text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.creator_rules r
    where r.user_id = p_user and private.rule_matches(r.lines, r.formats, r.domains, r.audiences, p_line, p_format, p_domain, p_audience)
  );
$$;

create function private.policy_for(p_line text, p_format text, p_domain text, p_audience text,
                                   out peers smallint, out expert boolean, out quality boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(max(p.peers), 2)::smallint, coalesce(bool_or(p.expert), true), coalesce(bool_or(p.quality), true)
  from public.review_policies p
  where private.rule_matches(p.lines, p.formats, p.domains, case when p_audience is null then '{}' else p.audiences end, p_line, p_format, p_domain, p_audience);
$$;

create function private.can_grant_rule(target uuid, r_lines text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_system_admin() or private.is_general_admin() or (
    private.can_manage_user(target) and cardinality(r_lines) > 0 and r_lines <@ private.my_admin_lines()
  );
$$;

create function private.can_set_policy(r_lines text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_system_admin() or private.is_general_admin() or (cardinality(r_lines) > 0 and r_lines <@ private.my_admin_lines());
$$;

create function private.may_create(p_line text, p_format text, p_domain text, p_audience text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.rules_allow((select auth.uid()), p_line, p_format, p_domain, p_audience);
$$;

-- 20261102084117_peers_from_either_line
create function private.peer_candidates(p_author uuid, p_line text)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.profiles p join public.profiles a on a.id = p_author
  where p.business_line is not null and (p.business_line = a.business_line or p.business_line = p_line)
    and p.id <> a.id
    and p.id is distinct from a.counsellor_id
    and p.counsellor_id is distinct from a.id;
$$;

-- 20261118250000_plan_drafts
create function private.plan_draft_matches(p_trajectory text, p_step text, p_line text, p_format text, p_domain text, p_audience text, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(p_trajectory is not null and p_step is not null and exists (
    select 1 from public.trajectories t, jsonb_array_elements(t.steps) s
    where t.id = p_trajectory and (t.business_line is null or t.business_line = p_line)
      and s ->> 'id' = p_step and s ->> 'k' = 'make' and s ->> 'fmt' = p_format
      and p_audience is null and p_domain = coalesce(s ->> 'dom', 'prof')
      and (not (s ? 'cid') or s ->> 'cid' = p_id::text
           or not exists (select 1 from public.contributions x where x.id::text = s ->> 'cid' and x.id <> p_id))
  ), false);
$$;

create function private.may_create(p_line text, p_format text, p_domain text, p_audience text, p_trajectory text, p_step text, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_trajectory is null then private.may_create(p_line, p_format, p_domain, p_audience)
    else private.plan_draft_matches(p_trajectory, p_step, p_line, p_format, p_domain, p_audience, p_id) and coalesce(private.can_plan_trajectory(p_trajectory), false) end;
$$;

-- 20261117170000_trajectories
create function private.can_write_trajectory(line text, status text, maps jsonb)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_edit_content(line)
    and (jsonb_typeof(maps) <> 'array'
         or not exists (select 1 from jsonb_array_elements(maps) m where not coalesce(private.can_edit_audience(m ->> 0), false)))
    and (status <> 'live' or not private.trajectory_has_mandatory(maps) or private.is_system_admin() or private.is_general_admin());
$$;

-- 20261102102520_completion_per_type
create function public.attendance_roster(p_learning_id text)
returns table (user_id uuid, name text, business_line text, state text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, coalesce(p.full_name, p.email), p.business_line, coalesce(l.state, 'not-started')
  from public.profiles p
  left join public.learner_learnings l on l.user_id = p.id and l.learning_id = p_learning_id
  where (select auth.uid()) is not null and private.can_register_attendance(p.id)
  order by lower(coalesce(p.full_name, p.email)), p.id;
$$;

-- 20261118210000_avatar_scores
create function public.waiting_submissions()
returns table (user_id uuid, name text, business_line text, learning_id text, submitted_at timestamptz,
               evidence_note text, evidence_link text, evidence_ref text, last_activity timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select l.user_id, coalesce(p.full_name, p.email), p.business_line, l.learning_id, l.submitted_at,
         l.evidence_note, l.evidence_link, l.evidence_ref,
         (select max(x.updated_at) from public.learner_learnings x where x.user_id = l.user_id)
  from public.learner_learnings l
  join public.profiles p on p.id = l.user_id
  where l.state = 'submitted' and (select private.is_decider_for(l.user_id))
  order by l.submitted_at nulls first, l.user_id, l.learning_id;
$$;

-- The rights, as the migrations above set them.
revoke execute on function private.can_manage_line(text) from public, anon;
grant execute on function private.can_manage_line(text) to authenticated;
revoke execute on function private.can_edit_content(text) from public, anon;
grant execute on function private.can_edit_content(text) to authenticated;
revoke execute on function private.rule_matches(text[], text[], text[], text[], text, text, text, text) from public, anon, authenticated;
revoke execute on function private.policy_for(text, text, text, text), private.rules_allow(uuid, text, text, text, text) from public, anon, authenticated;
revoke execute on function private.my_admin_lines(), private.can_grant_rule(uuid, text[]), private.may_create(text, text, text, text),
  private.can_set_policy(text[]) from public, anon;
grant execute on function private.my_admin_lines(), private.can_grant_rule(uuid, text[]), private.may_create(text, text, text, text),
  private.can_set_policy(text[]) to authenticated;
revoke execute on function private.peer_candidates(uuid, text) from public, anon, authenticated;
revoke execute on function private.plan_draft_matches(text, text, text, text, text, text, uuid), private.may_create(text, text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function private.may_create(text, text, text, text, text, text, uuid) to authenticated;
revoke execute on function private.can_write_trajectory(text, text, jsonb) from public, anon;
grant execute on function private.can_write_trajectory(text, text, jsonb) to authenticated;
revoke execute on function public.attendance_roster(text) from public, anon;
grant execute on function public.attendance_roster(text) to authenticated;
revoke execute on function public.waiting_submissions() from public, anon;
grant execute on function public.waiting_submissions() to authenticated;

-- ---------- 10. the policies again, from their latest migration ----------

-- 20261030210558_auth_and_roles
create policy "profiles: update managed"
  on public.profiles for update
  to authenticated
  using ((select private.can_manage_user(id)))
  with check ((select private.can_manage_line(business_line)));

-- 20261101141745_content_tables (read: 20261101194209_owner_answers_v041)
create policy "learnings: read" on public.learnings for select to authenticated
  using (status = 'published' or (select private.can_edit_content(business_line)));
create policy "learnings: admins add" on public.learnings for insert to authenticated
  with check ((select private.can_edit_content(business_line)));
create policy "learnings: admins edit" on public.learnings for update to authenticated
  using ((select private.can_edit_content(business_line))) with check ((select private.can_edit_content(business_line)));
create policy "learnings: admins remove" on public.learnings for delete to authenticated
  using ((select private.can_edit_content(business_line)));

-- Creators read bundles open to them; every admin reads all of them; editing follows the bundle's business line.
-- 'tl': creators in the bundle's own line (was: in one named line; see the guard in step 2).
create policy "knowledge_bundles: read" on public.knowledge_bundles for select to authenticated
  using (
    access = 'all'
    or (access = 'tl' and business_line is not null
        and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.business_line = knowledge_bundles.business_line))
    or (select private.is_content_admin())
  );
create policy "knowledge_bundles: admins add" on public.knowledge_bundles for insert to authenticated
  with check ((select private.can_edit_content(business_line)));
create policy "knowledge_bundles: admins edit" on public.knowledge_bundles for update to authenticated
  using ((select private.can_edit_content(business_line))) with check ((select private.can_edit_content(business_line)));
create policy "knowledge_bundles: admins remove" on public.knowledge_bundles for delete to authenticated
  using ((select private.can_edit_content(business_line)));

-- 20261102080340_creation_rules
create policy "creator_rules: grant" on public.creator_rules for insert to authenticated
  with check ((select private.can_grant_rule(user_id, lines)));
create policy "creator_rules: revoke" on public.creator_rules for delete to authenticated
  using ((select private.can_grant_rule(user_id, lines)));
create policy "review_policies: add" on public.review_policies for insert to authenticated
  with check ((select private.can_set_policy(lines)));
create policy "review_policies: edit" on public.review_policies for update to authenticated
  using ((select private.can_set_policy(lines))) with check ((select private.can_set_policy(lines)));
create policy "review_policies: remove" on public.review_policies for delete to authenticated
  using ((select private.can_set_policy(lines)));

-- 20261118250000_plan_drafts
create policy "contributions: author adds" on public.contributions for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.may_create(business_line, type, domain, audience, for_trajectory, for_step, id)));
create policy "contributions: author edits" on public.contributions for update to authenticated
  using (author_id = (select auth.uid()) and status in ('draft', 'changes'))
  with check (author_id = (select auth.uid()) and status in ('draft', 'changes') and (select private.may_create(business_line, type, domain, audience, for_trajectory, for_step, id)));

-- 20261117170000_trajectories (remove: 20261118150000_trajectory_delete)
create policy "trajectories: read" on public.trajectories for select to authenticated
  using (
    status = 'live'
    or (select private.can_edit_content(business_line))
    or exists (select 1 from public.trajectory_enrolments e where e.trajectory_id = trajectories.id)
  );
create policy "trajectories: admins add" on public.trajectories for insert to authenticated
  with check ((select private.can_write_trajectory(business_line, status, maps)));
create policy "trajectories: admins edit" on public.trajectories for update to authenticated
  using ((select private.can_write_trajectory(business_line, status, maps)))
  with check ((select private.can_write_trajectory(business_line, status, maps)));
create policy "trajectories: admins remove" on public.trajectories for delete to authenticated
  using ((select private.can_write_trajectory(business_line, status, maps)) and not (select private.trajectory_in_use(id)));

-- ---------- 11. the literal line lists, replaced ----------

-- As 20261101141745, with the lines from business_lines.
create or replace function private.can_edit_audience(audience text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (select 1 from public.business_lines where name = audience) then private.can_edit_content(audience)
              else private.is_system_admin() or private.is_general_admin() end;
$$;

-- As 20261117190000, the shape only (immutable, for the check constraint): an audience is a lens or a name of 1 to 80
-- characters, a stage a name of 1 to 80; a line or ind:/tec: audience may be mandatory, amb:/pro: only advise
-- (canBeMandatory). Whether the names exist is the job of the trajectories_maps_active trigger.
create or replace function private.trajectory_maps_ok(maps jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(maps) <> 'array' then false else not exists (
    select 1 from jsonb_array_elements(maps) m
    where not coalesce(
      jsonb_typeof(m) = 'array' and jsonb_array_length(m) = 3
      and jsonb_typeof(m -> 0) = 'string' and jsonb_typeof(m -> 1) = 'string' and jsonb_typeof(m -> 2) = 'string'
      and ((m ->> 0) ~ '^(ind|tec|amb|pro):[a-z]+$' or char_length(m ->> 0) between 1 and 80)
      and char_length(m ->> 1) between 1 and 80
      and (m ->> 2) in ('mandatory', 'advised')
      and ((m ->> 2) = 'advised' or (m ->> 0) !~ '^(ind|tec|amb|pro):[a-z]+$' or (m ->> 0) ~ '^(ind|tec):[a-z]+$'),
      false)
  ) end;
$$;

-- The same shape for a curriculum mapping's audience; the curriculum_mappings_audience_active trigger checks the line.
alter table public.curriculum_mappings drop constraint curriculum_mappings_audience_check;
alter table public.curriculum_mappings add constraint curriculum_mappings_audience_check
  check (audience ~ '^(ind|tec|amb|pro):[a-z]+$' or char_length(audience) between 1 and 80);
