-- Fixture prelude: inserted by run.sh right after "begin;" of rls.sql, so it is rolled back with the suite.
-- Adds, only where missing, the rows the checks assume (the first company's lines, stages and seed rows).
-- A no-op on the project that has them; test data only, never committed to a database or an instance file.
insert into public.business_lines (name, position) values ('Consulting', 100), ('Audit', 101), ('Tax & Legal', 102) on conflict do nothing;
insert into public.career_stages (name, position) values ('Analyst', 100), ('Consultant', 101), ('Senior consultant', 102), ('Manager', 103),
  ('Senior manager', 104), ('Director', 105), ('Partner', 106) on conflict do nothing;
-- TEST FIXTURES, not the first company's seed: stand-ins that match only what the checks pin (ids, enrol mode, step
-- count, kinds and prerequisites, the first audience map, T3's credential and issuer). An instance file deletes the real ones.
insert into public.trajectories (id, name, issuer, credential, enrol, months, valid_months, renewal, cost, status, business_line, steps, maps) values
  ('T1', 'Fixture auto trajectory', 'Fixture', 'Fixture credential', 'auto', 36, 12, 'Fixture', 'Fixture', 'live', 'Tax & Legal',
   '[{"id":"s1","k":"learn","lid":"L18","win":2,"req":true,"pre":null},{"id":"s2","k":"learn","lid":"L18","win":3,"req":true,"pre":null},{"id":"s3","k":"learn","lid":"L18","win":4,"req":true,"pre":null},{"id":"s4","k":"learn","lid":"L18","win":5,"req":true,"pre":null},{"id":"s5","k":"learn","lid":"L18","win":6,"req":true,"pre":null},{"id":"s6","k":"evidence","title":"Fixture evidence","hours":0,"win":7,"req":true,"pre":null},{"id":"s7","k":"check","title":"Fixture check","hours":0,"win":8,"req":true,"pre":"s6"},{"id":"s8","k":"learn","lid":"L18","win":9,"req":true,"pre":null},{"id":"s9","k":"exam","title":"Fixture exam","hours":2,"win":10,"req":true,"pre":"s7"}]',
   '[["Tax & Legal","Consultant","mandatory"]]'),
  ('T2', 'Fixture approval trajectory', 'Fixture', 'Fixture credential', 'approval', 9, 12, 'Fixture', 'Fixture', 'live', null,
   '[{"id":"s1","k":"learn","lid":"L18","win":2,"req":true,"pre":null},{"id":"s2","k":"learn","lid":"L18","win":3,"req":true,"pre":null},{"id":"s3","k":"learn","lid":"L18","win":4,"req":true,"pre":"s1"},{"id":"s4","k":"learn","lid":"L18","win":5,"req":true,"pre":null},{"id":"s5","k":"learn","lid":"L18","win":6,"req":true,"pre":null},{"id":"s6","k":"learn","lid":"L18","win":7,"req":true,"pre":"s3"},{"id":"s7","k":"check","title":"Fixture check","hours":0,"win":8,"req":true,"pre":"s3"},{"id":"s8","k":"exam","title":"Fixture exam","hours":2,"win":9,"req":true,"pre":"s7"}]',
   '[["tec:data","Consultant","advised"]]'),
  ('T3', 'Fixture open trajectory', 'Internal academy', 'CSRD practitioner · internal academy', 'open', 12, 24, 'Fixture', 'Fixture', 'live', null,
   '[{"id":"s1","k":"learn","lid":"L18","win":2,"req":true,"pre":null},{"id":"s2","k":"learn","lid":"L18","win":3,"req":true,"pre":null},{"id":"s3","k":"learn","lid":"L18","win":4,"req":true,"pre":null},{"id":"s4","k":"evidence","title":"Fixture evidence","hours":0,"win":5,"req":true,"pre":"s2"},{"id":"s5","k":"check","title":"Fixture check","hours":0,"win":6,"req":true,"pre":"s4"},{"id":"s6","k":"exam","title":"Fixture exam","hours":2,"win":7,"req":true,"pre":"s5"}]',
   '[["amb:sust","Senior consultant","advised"]]')
  on conflict (id) do nothing;

-- Seed bundles B1 (Consulting), B2 (Tax & Legal, access tl): the first company's catalogue; B4 is firm-wide and survives instance setup.
insert into public.knowledge_bundles (id, business_line, access, data) values
  ('B1', 'Consulting', 'all', '{"id":"B1","name":"Fixture bundle B1"}'),
  ('B2', 'Tax & Legal', 'tl', '{"id":"B2","name":"Fixture bundle B2"}')
  on conflict (id) do nothing;

-- Carried-over creation rows the "CS migrated ..." checks look for, owned by the System Admin. Only where missing.
insert into public.creator_rules (user_id, formats)
  select (select user_id from public.user_roles where role = 'system_admin' order by created_at limit 1), '{Micro-guide}'
  where not exists (select 1 from public.creator_rules where formats = '{Micro-guide}' and cardinality(lines) + cardinality(domains) + cardinality(audiences) = 0);
insert into public.review_policies (formats, peers, expert, quality)
  select '{Micro-guide}', 1, false, true
  where not exists (select 1 from public.review_policies where formats = '{Micro-guide}' and peers = 1 and not expert and quality);
with sa as (select user_id from public.user_roles where role = 'system_admin' order by created_at limit 1),
  c as (
    insert into public.contributions (author_id, author_name, business_line, type, title, domain, status, step)
    select sa.user_id, 'Fixture', 'Consulting', 'Micro-guide', 'Three questions that expose scope creep', 'prof', 'review', 3 from sa
    where not exists (select 1 from public.contributions where title = 'Three questions that expose scope creep')
    returning id)
insert into public.contribution_reviews (contribution_id, step, slot, reviewer_id, verdict)
  select c.id, 3, 1, sa.user_id, 'pending' from c, sa;

-- TEST FIXTURE learnings: the ids the checks use, firm-wide, generic titles; domain, level, format, hours and status are the
-- values the checks depend on. Only where missing (a catalogue may keep just its own learnings).
insert into public.learnings (id, title, domain, level, format, hours, status)
  select v.id, 'Fixture learning ' || v.id, v.domain, v.level, v.format, v.hours, v.status
  from (values
    ('L1', 'tech', 3, 'E-learning', 6, 'published'),
    ('L2', 'tech', 3, 'E-learning', 8, 'published'),
    ('L3', 'tech', 4, 'Book', 10, 'published'),
    ('L4', 'tech', 4, 'Classroom', 16, 'published'),
    ('L5', 'acad', 3, 'E-learning', 12, 'published'),
    ('L6', 'acad', 3, 'Book', 7, 'published'),
    ('L7', 'pers', 2, 'Game', 1.5, 'published'),
    ('L9', 'pers', 3, 'E-learning', 3, 'published'),
    ('L10', 'prof', 3, 'Classroom', 14, 'published'),
    ('L14', 'ind', 3, 'E-learning', 6, 'review'),
    ('L18', 'reg', 3, 'Certification', 10, 'published'),
    ('L19', 'reg', 3, 'E-learning', 4, 'review'),
    ('L22', 'corp', 2, 'Book', 5, 'draft'),
    ('L38', 'prof', 3, 'Avatar', 1.5, 'published'),
    ('L42', 'prof', 3, 'Podcast', 0.5, 'published'),
    ('L44', 'reg', 2, 'Reel', 0.025, 'published'),
    ('L45', 'pers', 1, 'Reel', 0.017, 'published'),
    ('L64', 'tech', 3, 'Case exercise', 6, 'published'),
    ('L66', 'lead', 3, 'Stretch assignment', 10, 'published'),
    ('L67', 'reg', 3, 'Webinar', 1, 'published'),
    ('L68', 'prof', 2, 'Job aid', 0.25, 'published')
  ) v(id, domain, level, format, hours, status)
  on conflict (id) do nothing;
-- The one content value a check reads (the case's reviewer line); set only if the case has no content.
update public.learnings set content = '{"reviewer":"Reviewed by your counsellor."}' where id = 'L64' and content is null;

-- TEST FIXTURE: the stock look the "built-in looks" check names; a catalogue may have renamed it.
update public.stock_looks set name = 'Consultant · 30s'
  where name = 'Analyst · 30s' and not exists (select 1 from public.stock_looks where name = 'Consultant · 30s');
