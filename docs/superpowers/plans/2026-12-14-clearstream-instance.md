# Clearstream Instance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run a second instance of MyProfessionalMe for Clearstream, built from the same codebase. It has:
- its own business line (Triparty Collateral Management) and its own career stages;
- its own name, branding and copy;
- its own Supabase project and Vercel project;
- the current professional-skills and personal-growth content, plus new Triparty Collateral Management content and a Capital Markets Infrastructure industry.

The two instances are **fully separate**: neither database holds the other company's business-line or stage names. The current instance (`myprofessionalme`, ref `njhrxshysipssjyeyivm`) behaves exactly as today. Every later fix reaches both instances, because both are built from one codebase.

**Architecture:** One codebase, with the instance chosen at build and deploy time.
- **Business lines and career stages are per-instance data.**
  - `public.business_line` and `public.career_stage` stop being enums: every column becomes `text` (or `text[]`) with a foreign key or trigger to `public.business_lines(name, position)` and `public.career_stages(name, position)`.
  - The live conversion seeds these tables from the database's own enum values, so the migration names no value. A new project gets its values from a generated, guarded instance script (`supabase/instances/<id>.sql`).
  - No migration after the conversion names a line or stage of any instance.
- **Instance definitions: one file per instance.**
  - The files are `supabase/functions/_shared/instances/<id>.ts`, chosen by the Vite alias `#instance` from `VITE_INSTANCE`; unset means `myprofessionalme`.
  - Each app bundle carries only its own instance. The instance's design seed (the current `src/data.ts` fixtures) sits behind the same alias.
- **Edge functions name no company.** They read the app name and organisation phrase from the `INSTANCE_APP_NAME` and `INSTANCE_ORG_PHRASE` function secrets, and the lines from `public.business_lines`.
- **Unchanged:** the schema and the RLS suite are the same for both projects.

**Tech Stack:** React 19, Vite, TypeScript, Supabase (Postgres, RLS, Auth, Edge Functions, Storage), Vitest, the PGlite RLS runner, Supabase CLI 2.95, Vercel CLI 54. No new dependency. Fonts: Google Fonts, as today.

**Spec:**
- **Owner answers** (binding): `.superpowers/sdd/clearstream/owner-answers.md`: the first answers, then the answers to this plan's questions, both of 14 Dec 2026.
- **Research:** `.superpowers/sdd/clearstream/research.md`, with Clearstream's branding (from the site's CSS), 10 public sources on triparty collateral and market infrastructure, and the career titles seen in Deutsche Börse Group job postings.

## Owner decisions this plan relies on

| # | Decision | Source |
|---|---|---|
| C1 | Own business lines and career stages. One line: "Triparty Collateral Management". Stages: Analyst, Associate, Senior associate, Associate vice president, Vice president, Director, Managing director. | Owner, 14 Dec 2026 |
| C2 | **Fully separate:** neither database contains the other company's business-line or stage names. Lines and stages become per-instance lists (text and reference tables seeded per instance), even though about 15 live functions are rebuilt. The current site keeps working exactly as today: every RLS case green, data migrated in place. | Owner, 14 Dec 2026 |
| C3 | **Branding:**<br>• the name "MyProfessionalMe", with the tagline "Clearstream · Learning & growth";<br>• Clearstream's colours;<br>• the Barlow font;<br>• no logo until Clearstream gives permission and the files. | Owner, 14 Dec 2026 |
| C4 | **Content:** the current professional-services and personal-growth content, plus Triparty Collateral Management content and a Capital Markets Infrastructure industry.<br>• The catalogue copy is chosen from a dry-run list that the owner approves.<br>• The owner reviews the Triparty Collateral Management content. | Owner, 14 Dec 2026 |
| C5 | First System Admin: bart.jan.coppens@intelli-select.com. | Owner |
| C6 | **Infrastructure:**<br>• a new Supabase project (Intelli-Select org `arruuflsxkhwmypxqway`, West EU);<br>• a new Vercel project, at `myprofessionalme-clearstream.vercel.app`;<br>• the owner's same AI, ElevenLabs and HeyGen keys, entered on the new instance;<br>• the cost tier is stated before anything billable is confirmed. | Owner, 14 Dec 2026 |

**Confirmed ladder for Clearstream** (stage, short label, reach share):

| Stage | Short | Share |
|---|---|---|
| Analyst | Analyst | 0.16 |
| Associate | Associate | 0.22 |
| Senior associate | Sr associate | 0.22 |
| Associate vice president | AVP | 0.18 |
| Vice president | VP | 0.12 |
| Director | Director | 0.07 |
| Managing director | MD | 0.03 |

The shares sum to 1.00. The current instance keeps its seven stages and its `STAGE_FR` (also summing to 1).

**Decisions settled here** (recorded in `decisions.md` at each release):
- **Lines and stages are text plus reference tables (C2).**
  - **Cost:** the enums sit in about 15 function signatures and return types, the columns of 10 tables (two arrays), one column default, and the policies built on those functions and columns. They are rebuilt on the live project in one new migration.
  - **Safety:**
    - the dependents are inventoried from the catalogue, not by grep;
    - they are dropped without `cascade`, so a missed dependent aborts the migration;
    - everything runs in one transaction;
    - a PGlite dry run compares the schema before and after;
    - the full RLS suite runs;
    - live row counts are compared before and after;
    - a backup is taken before the push.
  - **Alternatives refused:**
    - shared enums holding both instances' values (breaks C2);
    - per-instance enum renames (Clearstream could never drop `Audit` or `Tax & Legal`).
- **No migration names a value.**
  - The conversion seeds the reference tables from `enum_range(...)` of the database it runs in, so the live project gets its own three lines and seven stages.
  - Every later migration is checked by a sync test to name no line or stage of any instance.
  - Migrations up to `20261119130000` are frozen history: they still name the current company's values, and they are never edited.
- **Clearstream's database is cleaned of the history.** On the new project the frozen migrations run first. The guarded instance script then removes every trace of the current company's lines and stages:
  - seeded rows;
  - AI preambles;
  - the `statements` text in `supabase_migrations.schema_migrations` (version and name kept).

  A scan proves it (B.2, C.5).
- **The bundles are separate too.** Each app build carries only its own instance file and seed (alias `#instance` and `#instance-seed`), and the edge functions name no company. This goes beyond the owner's database rule; it is cheap, and it keeps one client's configuration out of the other's browser. A bundle-scan test proves it (A.4).
- **Instance facts are checked against the database.** `scripts/check-instance.ts` compares a project's `business_lines` and `career_stages` with its instance file. It runs at every release, on each project.
- **The RLS suite runs on any instance.** `supabase/tests/rls.sql` first adds its fixture lines and stages (`Consulting`, `Audit`, `Tax & Legal` and the seven current stages) to the reference tables:
  - inside its rolled-back transaction;
  - `on conflict do nothing`, at positions 100 and up.

  The existing cases then run unchanged on both projects, and nothing persists.
- **Status colours are not brand colours.** "Completed" stays green in both instances (new `--success-*` tokens); the accent is `--brand-*`.
- **Font:** Barlow (Google Fonts, SIL OFL) for Clearstream (C3). DIN Pro is a commercial font and is not reused.

**Reused, not rebuilt** (owner rule: nothing is programmed twice):

| Need | Reused |
|---|---|
| Rebuilt functions and policies | The latest body of each, copied from its latest migration with only the type changed |
| App and functions share instance code | The `_shared/` pattern (`promptData.ts` re-exported by `src/logic/items.ts`) |
| Generated SQL from TS | The pattern of `scripts/seed-content.ts` |
| Line and stage lists in screens | `BUSINESS_LINES` (`src/lib/supabase.ts`), `BLS`, `STAGES`, `STAGE_FR`, `STG_SHORT` (`src/data.ts`), `readConfig` (`src/config.ts`): the names stay, their values come from the instance |
| First System Admin | `private.bootstrap_admins` (20261030210558), which already holds the owner's email on a new project |
| Catalogue, mappings, bundles | `public.learnings`, `curriculum_mappings`, `knowledge_bundles`, the Admin library, Curriculum mapping and Knowledge screens |
| New content with review | The contribution path (studios, check gate, client-words check, peer review, "Made with AI") |
| RLS verification | `scripts/rls-pglite.mjs`, `supabase/tests/rls.sql`, `npm run test:db` |

## Global Constraints

- **From `docs/superpowers/plans/2026-11-17-studios.md` and design v4:**
  - inline styles on tokens;
  - no fictional people (`noPersona.test.ts`); avatar role-play characters stay;
  - honest UI; View as is read-only;
  - one permissive policy per table and action, and an RLS case per policy;
  - TS and SQL rules mirrored, with sync tests;
  - files of about 250 lines at most (UI about 220); `src/model.ts` and `src/screens/Library.tsx` are legacy-oversized, so touch them minimally;
  - the commit trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **The current instance is unchanged:**
  - every existing test passes with only its imports changed;
  - the default instance's values equal today's literals (tested);
  - the live checks in A.1 and A.6 compare data and screens before and after.
- **Migrations:**
  - new files only, after `20261119130000`; never edit a pushed one;
  - no new migration names a line or stage value (sync test);
  - verify with PGlite;
  - push to the live project at A.1 and A.6 (owner's standing permission of 17 Nov 2026), then run `npm run test:db` and `supabase db advisors --linked`.
- **Every infrastructure command names its target explicitly:**
  - `--project-ref` or `--db-url` for Supabase;
  - `VERCEL_PROJECT_ID` and `VERCEL_ORG_ID` for Vercel.

  The repo's own links (`supabase/.temp/project-ref`, `.vercel/project.json`) stay on the current instance.
- **No secret in git:** the Clearstream database password, keys and backups go in the owner's password manager or outside the repo. `.env.example` adds `VITE_INSTANCE` only.
- **No Clearstream logo or DIN Pro file** in the repo until the owner confirms permission (C3).
- **No invented facts:** every Triparty Collateral Management passage cites a source in `research.md`, opened on the day it is written. All such content stays unpublished until the owner reviews it (C4).
- **No personal data crosses instances:** the catalogue copy carries no `created_by`, contributions, learner records or profiles.

## Review Focus

1. **The live conversion is safe and behaviour-neutral.**
   - Every policy, grant and function is back with the same name, rights, security and body (only the types changed).
   - Live data is unchanged.
   - Every RLS case passes.
   - Rollback is possible.
   - Tests and dry run in A.1.
2. **Instance facts are enforced in the database.**
   - A value outside the reference tables is refused by a foreign key or trigger, also through `manage-users`.
   - No function, constraint or default names a line or stage.
   - Tests in A.1 and A.3.
3. **Separation.**
   - Neither database nor bundle holds the other company's line or stage names.
   - Separate projects, keys and URLs; the catalogue copy carries no personal data.
   - The instance script cannot run on a populated project.
   - Tests in A.1 and A.4; scans in B.2, C.5 and D.3.
4. **The current instance is unchanged.** Same lines, stages, copy, colours and prompts. Tests in A.2 to A.5; live check in A.6.
5. **Content provenance.** Every TCM learning and passage names its public source; unpublished until the owner reviews it; AI help is labelled "Made with AI". Checks in C.3 and C.4.
6. **Brand and licence.** Only colours and an open font; no logo before confirmation; status colours stay distinguishable. Checks in A.5 and D.1.

---

# Phase A: Instance settings in the one codebase (current instance unchanged)

### Task A.1: Lines and stages become per-instance data: the live conversion (first, own review, own push, v0.19.1)
This task touches the live site. It ships alone, before any app change.
- The deployed app keeps working before and after the push, because the client only ever sends and receives strings.
- It gets its own task review **and** a whole-task review by the most capable model available before the push.

**Files:**
- Create:
  - `scripts/enum-dependents.mjs`: runs all migrations on PGlite and prints the inventory of everything that depends on the two enum types;
  - `scripts/schema-snapshot.mjs`: prints a normalised JSON snapshot of the schema;
  - `supabase/migrations/20261214100000_lines_and_stages_as_data.sql`;
  - `src/logic/migrationValues.sync.test.ts`.
- Modify:
  - `supabase/tests/rls.sql`: the fixture prelude and the cases `IN`;
  - `scripts/rls-pglite.mjs`, only if the prelude needs it;
  - `package.json`: `"db:snapshot": "node scripts/schema-snapshot.mjs"`, no new dependency.

**Step 1: inventory** (`enum-dependents.mjs`, output pasted in the task report and in `implementation-notes.md`):
- **Columns** whose `atttypid` is either type or its array type (`pg_attribute` join `pg_type`), with their defaults.
- **Functions** whose `proargtypes`, `proallargtypes` or `prorettype` use either type, and functions whose `prosrc` matches `public\.(business_line|career_stage)\M` (casts and plpgsql declarations, which `pg_depend` does not track).
- **Policies** (`pg_policy`) that depend on those columns or functions, through `pg_depend`, including policies on `storage.objects`.
- **Everything else:** constraints, indexes, triggers and views that depend on either. No view is expected; the grep of 14 Dec 2026 found none.
- **Expected** (from the grep of 14 Dec 2026, to be confirmed by the inventory):
  - **Columns:** `profiles.business_line`, `profiles.career_stage`, `user_roles.business_line`, `learnings.business_line`, `knowledge_bundles.business_line`, `contributions.business_line`, `contributions.audience_stage` (default `'Consultant'`), `curriculum_mappings.stage`, `trajectories.business_line`, `creator_rules.lines[]`, `review_policies.lines[]`.
  - **Functions by signature:** `can_manage_line`, `can_edit_content`, `can_write_trajectory`, `peer_candidates`, `rule_matches`, `can_grant_rule`, `rules_allow`, `may_create` (both overloads), `can_set_policy`, `policy_for`, `plan_draft_matches`, and the function that returns `business_line[]` (20261102080340).
  - **Functions by return table:** `waiting_submissions`, `attendance_roster` and the avatar-run listings (20261102102520, 20261102092834, 20261118210000).
  - **About 26 policy statements** that use these functions or columns.

**Step 2: the migration** (`20261214100000_lines_and_stages_as_data.sql`). One file, one transaction, no value named. In order:
1. **Reference tables.**
   - `public.business_lines (name text primary key check (char_length(name) between 1 and 80), position smallint not null unique check (position >= 0))`;
   - `public.career_stages (name text primary key check (char_length(name) between 1 and 80), position smallint not null unique check (position >= 0))`;
   - `revoke all … from anon, authenticated`; `grant select … to authenticated`;
   - RLS on, one policy each: `"business_lines: read"` and `"career_stages: read"`, `for select to authenticated using (true)`; no client writes.
2. **Seed from this database's own enums** (no literal):
   - `insert into public.business_lines (name, position) select e::text, (o - 1)::smallint from unnest(enum_range(null::public.business_line)) with ordinality as t(e, o);`
   - the same for stages.
   - On the live project this gives today's three lines and seven stages, in today's order: Director and Partner sort after Senior manager because of `add value … after` (20261101092543).
3. **Drop the dependent policies**, by name, from the inventory.
4. **Drop the functions** with enum signatures or return types, by full signature, **without `cascade`**.
5. **Convert the columns in place:**
   - `alter column … drop default` where there is one;
   - then `alter column … type text using col::text`, or `type text[] using col::text[]`.
   - Indexes are rebuilt by Postgres. Row values are unchanged.
6. **Drop the types:** `drop type public.business_line; drop type public.career_stage;`, again without `cascade`. A missed dependent aborts the whole migration here.
7. **Enforce the active set:**
   - foreign keys `references public.business_lines (name) on update cascade` (or `career_stages`) on every converted scalar column;
   - triggers, security definer with `search_path = ''` and `revoke execute … from public, anon, authenticated`:
     - `private.lines_active()` on `creator_rules` and `review_policies` (`lines`): raises `Unknown business line: %`;
     - `private.audience_active()` on `curriculum_mappings`: an audience that does not match `^(ind|tec|amb|pro):[a-z]+$` must be a row of `business_lines`;
     - `private.trajectory_maps_active()` on `trajectories` (`maps`): every map's audience passes the same rule, and its stage is in `career_stages`.
8. **Default stage:** `contributions.audience_stage set default private.default_stage()`, a stable definer function returning the stage at position 1. Today that is `Consultant`, so behaviour is unchanged.
9. **Recreate every dropped function** from its latest migration:
   - same name, argument names, `security definer`, volatility, `set search_path = ''`, body, `revoke`s and `grant`s;
   - only `public.business_line` / `public.career_stage` become `text` / `text[]`, and casts to them are removed.
   - Functions that only cast or declare the types in their body are `create or replace`d the same way.
10. **Recreate every dropped policy** verbatim from its latest migration.
11. **Replace the literal lists:**
    - `private.can_edit_audience(text)`, as 20261101141745, with `exists (select 1 from public.business_lines where name = audience)`;
    - `private.trajectory_maps_ok(jsonb)`, as 20261117190000: the shape check only. It stays immutable for the check constraint; audiences match `^(ind|tec|amb|pro):[a-z]+$` or are any non-empty name of at most 80 characters, and the active set is the trigger's job;
    - the `curriculum_mappings` audience check: dropped and re-added in the same shape form;
    - any legacy topic function of 20261102070424 still in the final schema: replaced or dropped when nothing calls it.

**Step 3: PGlite dry run** (no live contact):
- `node scripts/schema-snapshot.mjs before` runs the migrations up to `20261119130000` and writes a snapshot. The snapshot covers:
  - policies: table, name, command, roles, permissive, and the `using` and `with check` expressions with type names normalised;
  - functions: signature with types normalised, security, volatility, config, ACL, and a body hash with the type names normalised;
  - columns, defaults, constraints, indexes, triggers;
  - the grants on every table and column.
- `node scripts/schema-snapshot.mjs after` runs up to `20261214100000` and compares. The only allowed differences:
  - the column types;
  - the two new tables and their policies;
  - the new foreign keys, triggers and default;
  - the replaced literal functions and check.

  Anything else fails the dry run.
- **Data in place:** the PGlite run with `real` (`scripts/rls-pglite.mjs . real`) inserts accounts on every line. Row counts and the distinct line and stage values of every converted column are equal before and after.

**Rollback note** (in the task report and in `decisions.md`):
- **The push is all or nothing.** The migration is one transaction, so a failure leaves the live project untouched and unrecorded. Before the push, confirm with `supabase db push --dry-run` that the CLI runs the file as one transaction, and check that it holds no statement that cannot run in one.
- **Before the push:**
  - `supabase db dump --linked -f <outside the repo>/pre-20261214-schema.sql`;
  - `supabase db dump --linked --data-only -f <outside the repo>/pre-20261214-data.sql` (it contains personal data, so it is never committed and is deleted after a week);
  - confirm the latest daily backup in the dashboard.
- **After a successful push with a defect:**
  - fix forward with a new migration; the app is compatible both ways, so no frontend rollback is needed;
  - last resort, on the owner's decision: restore the daily backup or the dumps. Data written after the push is then lost.
- **When:** push at a quiet hour. Each column conversion takes a short exclusive lock on its table. The tables are small: seconds.

- [ ] **Failing tests first:**
  - `migrationValues.sync.test.ts`:
    - no migration after `20261119130000` contains any line or stage name of any instance file (`_shared/instances/*.ts`), as a quoted SQL string;
    - the frozen migrations are listed by name, so a new one is never exempt.
  - The PGlite final-schema check (in `rls.sql`, `IN`): no `pg_proc.prosrc` in `public` or `private`, no `pg_get_constraintdef` and no column default contains a quoted line or stage name of either instance.
  - `rls.sql`:
    - the prelude (fixture lines and stages, positions from 100, `on conflict do nothing`);
    - all existing cases pass on PGlite before and after the migration;
    - new `IN` cases:
      - an authenticated user reads both tables; anon reads neither; authenticated cannot write them;
      - `profiles.business_line = 'Nowhere'` is refused (foreign key), and the same for `career_stage`, `user_roles`, `learnings`, `knowledge_bundles`, `contributions`, `curriculum_mappings.stage` and `trajectories`;
      - a creation rule or review policy with `lines = '{Nowhere}'` is refused (trigger);
      - a curriculum mapping on audience `Nowhere` is refused, and on `ind:energy` it is accepted;
      - a trajectory map with stage `Nowhere` is refused;
      - `private.can_edit_audience` gives a Domain Admin rights on their line's audience only;
      - a contribution inserted without `audience_stage` gets the position-1 stage;
      - the seeded order of `career_stages` is the enum's old order.
  - The schema snapshot comparison passes.
- [ ] Implement, GREEN (PGlite, `npm test`, build, lint). Task review, then the whole-task review on the most capable model, with Review Focus lines 1 to 3. Commit.
- [ ] **Live push (v0.19.1):**
  - before:
    - take the dumps above;
    - record row counts and `select business_line, count(*) …` and `select career_stage, count(*) …` for every converted column;
  - `supabase db push` (linked: the current project);
  - after:
    - the same counts match;
    - run `npm run test:db` and `supabase db advisors --linked`;
    - smoke the live site: sign in, the map, Users, Curriculum mapping, Create (a draft with a line), a Domain Admin creating a user;
  - **no function deploy** (the functions only exchange strings);
  - **docs:** `decisions.md` (C2, the conversion, the rollback note), `implementation-notes.md` (the inventory and the reference tables), version 0.19.1, tag.

**Review Focus owned:** 1, 2 and 3 (no value in migrations).

### Task A.2: The instance files and the build-time choice
**Files:**
- Create:
  - `supabase/functions/_shared/instances/types.ts` (`Instance`, `Brand`, `InstanceCopy`);
  - `supabase/functions/_shared/instances/myprofessionalme.ts` and `clearstream.ts`;
  - `src/instance.ts`: `export { default as INSTANCE } from '#instance'`;
  - `src/instance.test.ts`.
- Modify:
  - `vite.config.ts`: the `resolve.alias` `#instance` and `#instance-seed`, resolved through `loadEnv(mode, process.cwd(), '')`. An unknown `VITE_INSTANCE` throws `Unknown instance "x"`, so the build fails. Vitest uses the same config, so the default instance applies;
  - `tsconfig.app.json`: `paths` for `#instance` and `#instance-seed` (type-checked against the default);
  - `src/vite-env.d.ts`: `VITE_INSTANCE?: string`;
  - `.env.example`: `# VITE_INSTANCE=myprofessionalme | clearstream (unset: myprofessionalme)`.

**Interfaces** (`Instance`):
- `id`, `appName`, `tagline`, `orgPhrase`;
- `lines: readonly string[]`, `defaultLine`;
- `stages`, `stageShort`, `stageShare`;
- `lineReach: Record<string, number | null>`;
- `industries` and `technologies: [key, name, reach: number | null][]`;
- `lineAccess: {key: 'tl'; line: string; label: string} | null`;
- `issuers`;
- `copy: InstanceCopy` (A.4);
- `brand: Brand`, `font: {family; href: string | null}` (A.5).

The `myprofessionalme` file holds today's literals. The `clearstream` file holds:
- the one line and the confirmed ladder with its shares;
- every reach `null`;
- industries `[['ind:cmi', 'Capital Markets Infrastructure', null]]`;
- technologies per owner question 1 (default: today's three);
- `lineAccess: null`;
- issuers `['ICMA', 'ISLA', 'Internal academy', 'Microsoft', 'Other']`.

- [ ] **Failing tests first** (`instance.test.ts` imports both files directly):
  - for each instance:
    - lines are non-empty and unique, and `defaultLine` is one of them;
    - the three stage arrays have the same length, and the shares sum to 1 (`toBeCloseTo(1, 10)`);
    - industry keys match `^ind:[a-z]+$`;
  - the instance rules that used to live in AGENTS.md:
    - `myprofessionalme` lines equal `['Consulting', 'Audit', 'Tax & Legal']` (Audit, never Advisory);
    - it has the seven current stages, Partner last;
  - `clearstream` has the one line and the seven confirmed stages in order, and shares `[.16, .22, .22, .18, .12, .07, .03]`;
  - the clearstream file contains none of the other instance's line or stage names that are not shared (and the reverse);
  - `INSTANCE.id` is `myprofessionalme` in the test run.
- [ ] Implement, GREEN, commit.

**Review Focus owned:** 3 and 4.

### Task A.3: The app and `manage-users` read lines and stages from the instance and the database
**Files:**
- Modify (the 6 non-test `src` files that name the lines, plus the stage readers):
  - `src/data.ts`: `STAGES`, `STAGE_FR`, `STG_SHORT`, `BLS`, `AUDS.bl/ind/tec` and `KB_ACCESS` from `INSTANCE`; `MAPS0` gets a `[]` entry for every instance line without a seed;
  - `src/config.ts`: `businessLine: string`, validated against `INSTANCE.lines`, default `INSTANCE.defaultLine`;
  - `src/lib/supabase.ts`: `BUSINESS_LINES = INSTANCE.lines`; `type BusinessLine = string`;
  - `src/App.tsx`, `src/model.ts`, `src/logic/team.ts`, `src/createSave.ts`, `src/trajectoryAiDraft.ts`: the `'Consulting'` fallbacks become `INSTANCE.defaultLine`;
  - `src/createGrounding.ts`: the `'tl'` rule uses `INSTANCE.lineAccess`;
  - `src/model.ts` `reachAt`: a `null` reach shows "Reach not known yet";
  - `src/logic/trajectoryView.ts`: `ISSUERS = INSTANCE.issuers`;
  - `supabase/functions/manage-users/index.ts`: `LINES` is read from `public.business_lines` with the admin client.
- Create:
  - `scripts/check-instance.ts`: reads a project's reference tables (`supabase db query --linked` or `--db-url`, JSON) and compares them with the instance file; exits 1 on a difference;
  - `src/test/instanceEnv.ts`: imports a module fresh with `#instance` mocked to a given file (`vi.doMock` + `vi.resetModules`);
  - `src/instance.screens.test.tsx`.

- [ ] **Failing tests first:**
  - The existing suite passes with the default instance and **no changed assertions** (Review Focus 4).
  - `instance.screens.test.tsx`, under `clearstream` with the fake client:
    - the Users screen's line select offers only "Triparty Collateral Management";
    - the profile's stage select lists the seven confirmed stages in order;
    - the map centre shows "Analyst → Associate" for an Analyst;
    - Curriculum mapping shows the Clearstream stage columns and the CMI audience with "Reach not known yet";
    - `readConfig('?bl=Audit')` falls back to the Clearstream line.
  - `manageUsersRules.test.ts`: a line missing from the reference rows gives "Choose a business line".
  - `checkInstance.test.ts`: equal rows pass; a different order or name fails, naming the difference.
- [ ] Implement, GREEN, commit.

**Review Focus owned:** 2 and 4.

### Task A.4: Copy, prompts and seed per instance; separate bundles
**Files:**
- Modify:
  - `src/App.tsx`, `src/screens/SignIn.tsx`, `src/main.tsx` (`document.title`): name and tagline;
  - `src/model.ts` (the prompts at 708 and 828), `src/logic/planPrompt.ts`, `src/logic/gamePrompt.ts`, `src/logic/stockLooks.ts`: `INSTANCE.appName` and `orgPhrase`;
  - `src/createVals.ts`: the rule example uses `INSTANCE.lines`;
  - `src/studioData.ts`: the exam-link choices and the example ideas that name tax topics come from `INSTANCE.copy`;
  - `src/data.ts`:
    - `TOPICS` and `PROGRAMS` come from the instance (Clearstream adds the group `cmi`: `cmi.tri`, `cmi.fmi`, `cmi.sfin`, and drops `tax.*` and `cons.*`);
    - the design seed that names the current company (`LEARN`, `MAPS0`, `AUD_MAPS0`, `BUNDLES0`, `MEDIA`, `OUTCOMES`, `SIGNALS`, `KEYWORDS`, `IMPORT_RESULTS`, `PUB`) moves to `_shared/instances/myprofessionalme.seed.ts` behind `#instance-seed`;
    - `clearstream.seed.ts` holds empty or neutral values, and `AVATARS` and `AVATAR_QUIZ` stay shared (role-play content);
  - `supabase/functions/_shared/avatarGuard.ts`, `avatarPrompt.ts`, `avatarScore.ts`: the firm phrase and app name come from `Deno.env.get('INSTANCE_ORG_PHRASE')` and `Deno.env.get('INSTANCE_APP_NAME')`. A missing secret fails the call with "Instance settings missing"; there is no default, so no company is named in function code.
- Create: `scripts/bundle-scan.mjs`, which scans `dist/` for the other instances' unique line and stage names and their `orgPhrase`.
- Not changed: `CLIENT_WORDS` and `private.blocked_term` (the design's fictional client names, the same in both; a shortcut recorded in `decisions.md`); `src/logic/ics.ts` `PRODID`.

- [ ] **Failing tests first:**
  - `instance.test.ts`: every `myprofessionalme` copy field equals the literal it replaced (a snapshot of the strings).
  - `instance.screens.test.tsx`: under `clearstream`, the rendered text of the map, Library, Create, Users, Knowledge and Admin library screens contains none of `Consulting`, `Tax & Legal`, `Audit`, `ITAA`, `IBR`, `Belgian` or `consulting, audit`, and it contains "Triparty Collateral Management".
  - Prompt tests: the default text is unchanged, and the avatar guards read the two secrets (missing gives the error).
  - The bundle scan, in CI form as `npm run build:scan`:
    - `VITE_INSTANCE=clearstream vite build` then `bundle-scan.mjs` finds none of the current company's unique names;
    - the default build finds none of Clearstream's.
- [ ] Implement, GREEN, commit.

**Review Focus owned:** 3 and 4.

### Task A.5: Brand tokens per instance
**Files:**
- Modify:
  - `src/styles/tokens/colors.css`:
    - new `--brand-*` primitives with today's values;
    - `--tc-green*` become aliases of them;
    - new `--success-*` tokens (today's green) for the status tokens, `FILL` and `HEAT`.
- Create:
  - `src/brand.ts`: `applyBrand(brand, font, root)` sets `--brand-*` and `--font-sans`, and adds the font link when `href` is set. It runs in `main.tsx` before the first render;
  - `src/logic/noBrandHex.test.ts`.
- Modify the 35 non-test files with brand hex literals:
  - inline styles use `var(--brand-…)` or `var(--success-…)`;
  - canvas and SVG code (`src/reel/drawSlide.ts`, `src/logic/covers.ts`, `src/logic/motionSvg.ts`, `src/fmtCover.ts` and others) reads `INSTANCE.brand`.

**Interfaces:** `Brand = {accent, accentHover, accentDeep, accentText, accentMid, accentInk, accent50, accent100, accent200, accent300, accent400, shell, shellActive, ring}`. The default equals today's `colors.css`. Clearstream's values come in D.1.

- [ ] **Failing tests first:**
  - `noBrandHex.test.ts`: no non-test file in `src` outside the tokens and instance files contains `#86BC25` or `rgba(134,188,37`.
  - `brand.test.ts`:
    - the default brand equals the `--brand-*` values parsed from `colors.css`;
    - `applyBrand` sets `--brand-accent`;
    - a `null` font `href` adds no link.
  - The existing screen tests pass unchanged.
- [ ] Implement, GREEN, commit.

**Review Focus owned:** 4 and 6.

### Task A.6: Phase A release (the current instance, v0.20.0)
- **Phase review** (A.2 to A.5, the most capable model available), with the Review Focus lines 2 to 4.
- **Docs:**
  - `decisions.md`:
    - the decisions block above;
    - the shortcuts: `CLIENT_WORDS` is shared, and reach is `null` for Clearstream.
  - `implementation-notes.md`: instances, aliases, the instance script and the bundle scan.
  - `AGENTS.md`:
    - the career-stage rule and "Audit not Advisory" become "per instance in `_shared/instances/<id>.ts`, checked by `instance.test.ts` and `check-instance.ts`";
    - add "no migration names a line or stage".
  - `functional-test-cases.md`: INS-001 onwards.
  - Version 0.20.0.
- **No migration in this release** (A.1 shipped it).
- **Set the function secrets** on the live project, before the deploy:
  - `INSTANCE_APP_NAME=MyProfessionalMe`;
  - `INSTANCE_ORG_PHRASE=a consulting, audit, tax and legal firm`;
  - both values identical to today's text.
- **Redeploy** `manage-users`, `ai`, `voice` and `avatar` (because `_shared/` changed).
- **Checks on the live project:**
  - `node --experimental-strip-types scripts/check-instance.ts myprofessionalme --linked` passes;
  - `npm run build:scan` is clean.
- **Live check, current instance:**
  - screenshots of the map, Users, Curriculum mapping, Create and the sidebar match the ones taken before A.1;
  - a Domain Admin of Audit creates a user in Audit;
  - an avatar practice turn passes the guard.
- **Merge, tag, release, deploy** (`vercel deploy --prod`, current project).

---

# Phase B: Infrastructure for Clearstream

### Task B.1: Cost and region, stated to the owner (gate)
- **Supabase:** read the Intelli-Select org's plan in the dashboard (Billing).
  - **On Pro:** the plan is $25 per month per organisation, with $10 of compute credit. A second project on Micro compute adds about $10 per month, because the current project already uses the credit.
  - **On Free:** at most two active projects, and they pause when idle. That is not suitable for a client instance; propose Pro.
  - Confirm the prices on https://supabase.com/pricing on the day.
- **Vercel:** read the current team's plan.
  - Hobby is for non-commercial use only, so a client instance needs Pro: $20 per member per month (confirm on https://vercel.com/pricing).
  - A second project in the same Pro team costs nothing extra, apart from usage.
- **AI, voice and video:** calls from the new instance spend on the owner's keys entered on its AI connections page (C6).
- **Region:** West EU (Paris), `eu-west-3`, the same as the current project, unless the owner names Ireland (`eu-west-1`).
- [ ] Write the statement (plan, monthly amount, region) to the owner. **Wait for an explicit yes** before B.2.

### Task B.2: Create the Supabase project and apply the schema
- **Create:** `supabase projects create myprofessionalme-clearstream --org-id arruuflsxkhwmypxqway --region eu-west-3 --size micro`.
  - The database password goes in the owner's password manager.
  - Record the new ref in `AGENTS.md`.
- **Auth config per project:** `supabase/config.toml` gets a `[remotes.clearstream]` block with `project_id = "<new ref>"`, its `[remotes.clearstream.auth]` `site_url` and `additional_redirect_urls` (the B.4 URL). The current values stay at the top level.
  - Run `supabase config push --project-ref <new ref>`.
  - Verify in the dashboard: sign-up closed as today, `[auth.email] enable_signup = true`, and the site URL.
  - If this CLI version ignores `remotes`, use `site_url = "env(SITE_URL)"` with the current value as the shell default, and record it.
- **Migrations:** `supabase db push --db-url "$CLEARSTREAM_DB_URL"`, all migrations up to `20261214100000`. The frozen ones still create the current company's enum values and seed rows; A.1 then turns them into reference rows, and the instance script removes them.
- **Instance script** (`scripts/instance-sql.ts clearstream > supabase/instances/clearstream.sql`, generated; written and tested in this task):
  - **Guard:** `do $$ begin if exists (select 1 from public.profiles) then raise exception 'Instance setup runs only on a new project'; end if; end $$;`.
  - **Then, in one transaction:**
    - delete every `curriculum_mappings` and `trajectories` row;
    - delete the `learnings` and `knowledge_bundles` rows with a non-null `business_line`;
    - for the remaining seeded rows: Phase C deletes what it does not copy;
    - replace all rows of `business_lines` and `career_stages` with the instance's values in order;
    - `update public.ai_uses set preamble = replace(replace(preamble, <the frozen preamble phrase>, <orgPhrase>), …)`;
    - `update supabase_migrations.schema_migrations set statements = null` (versions and names kept, so `supabase migration list` and later pushes still work; tried first on PGlite and on the new project with `supabase migration list`).
  - The current company's phrase and values appear only in the generated file in git, never in a migration.
- **Run it:** `supabase db query --db-url "$CLEARSTREAM_DB_URL" -f supabase/instances/clearstream.sql`, then a second time to show it is idempotent.
- **Failing tests first** (`instanceSql.test.ts` and PGlite):
  - the generated file equals the generator's output and starts with the guard;
  - on a fresh PGlite database after all migrations, it leaves one line and the seven confirmed stages;
  - run twice, it gives the same rows;
  - with one fixture profile, it raises;
  - afterwards, no reference row, function, constraint, default, preamble or migration statement holds a current-company line or stage name.
- **Checks:**
  - `scripts/check-instance.ts clearstream --db-url …` passes;
  - the **separation scan** (`scripts/instance-scan.sql`, generated per instance) finds no hit. It searches for the other instance's unique line and stage names (shared words such as Analyst and Director are left out) in every text, `text[]` and `jsonb` column of `public`, `private` and `supabase_migrations`, in `pg_proc`, constraints and defaults;
  - `private.bootstrap_admins` holds the owner's email;
  - `supabase db advisors --db-url …`, or the dashboard advisors when the flag is missing.
- [ ] Done when the checks above pass. Nothing is written to the current project.

**Review Focus owned:** 3.

### Task B.3: Edge functions, secrets and AI connections
- **Secrets:** `supabase secrets set INSTANCE_APP_NAME=MyProfessionalMe INSTANCE_ORG_PHRASE="Clearstream, the post-trade services provider of Deutsche Börse Group" --project-ref <new ref>`. List the current project's secret **names** (`supabase secrets list --project-ref njhrxshysipssjyeyivm`) and set any that are configuration in the new project. No value is copied into git.
- **Deploy** `manage-users`, `ai`, `voice` and `avatar` with `--project-ref <new ref> --use-api`.
- **AI connections:** the owner enters the AI provider key, the ElevenLabs key and the HeyGen LiveAvatar key on the new instance's AI connections page (S12). They go into Vault through `ai_connection_key()`, never into the app.
- [ ] Done when:
  - `manage-users` refuses `Consulting` and accepts the Clearstream line;
  - the profile chat answers and names Clearstream in its preamble;
  - an avatar practice turn passes the guard.

### Task B.4: The Vercel project, its environment and its URL
- **Create:** `vercel project add myprofessionalme-clearstream`, in the same team as the current project.
- **Environment** (Production and Preview), through `vercel env add` with `VERCEL_PROJECT_ID` and `VERCEL_ORG_ID` of the new project:
  - `VITE_SUPABASE_URL=https://<new ref>.supabase.co`;
  - `VITE_SUPABASE_PUBLISHABLE_KEY=<new publishable key>`;
  - `VITE_INSTANCE=clearstream`.
- **URL:** `https://myprofessionalme-clearstream.vercel.app` (C6; no custom domain). It is the `site_url` of B.2.
- **Deploy:** `VERCEL_PROJECT_ID=… VERCEL_ORG_ID=… vercel deploy --prod`. `.vercel/project.json` stays on the current project.
- [ ] Done when:
  - the new URL shows the sign-in with the instance's name;
  - the browser's network tab shows only the new Supabase ref;
  - the current URL still shows the current instance.

**Review Focus owned:** 3.

### Task B.5: The first System Admin and the RLS suite on the new project
- **Create the auth user** bart.jan.coppens@intelli-select.com in the new project's dashboard (Add user, auto-confirm, a temporary password told to the owner). `private.handle_new_user` makes the user System Admin from `bootstrap_admins`.
- **Check:** sign in on the new URL, see "System Admin", and change the temporary password.
- **RLS suite:** `supabase/tests/run.sh` takes an optional `SUPABASE_DB_URL` and then uses `supabase db query --db-url` instead of `--linked`. Run `SUPABASE_DB_URL=$CLEARSTREAM_DB_URL npm run test:db`. All cases pass, thanks to the fixture prelude; its fixture names exist only inside the rolled-back transaction. Then run `scripts/check-instance.ts` and the separation scan again.
- **Docs:** `AGENTS.md` Data & deploy gets the Clearstream project, its ref, its Vercel project and URL, and the targeted commands. Add a decisions entry: one codebase, two projects, the targeted commands.
- [ ] Done when the admin signs in and `test:db` passes on both projects.

---

# Phase C: Content for Clearstream

### Task C.1: The catalogue copy rule and the dry run
**Files:**
- Create:
  - `src/logic/catalogueCopy.ts` and `catalogueCopy.test.ts`: the pure rule;
  - `scripts/catalogue-copy.ts`: it reads the live catalogue as JSON from the current project (`supabase db query --linked`, read only) and prints the dry-run lists and the SQL.

**The rule** (what "the current professional-services and personal-growth content" selects):
- **Learnings:**
  - `status = 'published'`;
  - `business_line is null` (firm-wide; nothing owned by a line);
  - `domain in ('pers', 'prof', 'lead')` (Personal growth, Professional skills, Leadership);
  - no text field (`title`, `source`, `why`, `content::text`) matches the exclusion list as **whole words**: the source instance's line names, `ITAA`, `IBR`, `IRE`, `ACCA`, `Belgian`, `Belgium`, `Pillar Two`, `CSRD`, `VAT`, `consult*` (any case), `Tax & Legal academy`, the current instance's stage names that Clearstream does not share (Consultant, Senior consultant, Manager, Senior manager, Partner: C2) and the `CLIENT_WORDS`. Whole words matter: a substring match on `vat` excludes every "Avatar" row, which the dry run on the seed showed;
  - its `content` names no media path (`media/…`). Media files would have to be copied between storage projects, so those rows go to **review**.
- **Knowledge bundles:**
  - `business_line is null` and `access = 'all'`;
  - no source has sensitivity `client`;
  - no topic is in a dropped topic group (`tax.*`, `cons.*`);
  - the text passes the same exclusion list.
- **Not copied:**
  - curriculum mappings (the current lines and stages do not exist in Clearstream);
  - trajectories;
  - contributions, learner data, profiles;
  - `created_by` (null in the copy).
- **Output:** three lists, `copy`, `exclude` (with the matched reason) and `review` (media, Avatar learnings, borderline text).
  - **The seed, as an example** (the live catalogue decides the final lists):
    - `copy`: L7–L12, L27–L30, L32, L33, L36, L37, L43, L45, L47, L66, L68, and bundles B4 and B8;
    - `review`: the Avatar learnings L38–L41;
    - `exclude`: L42 ("Consulting peer"), and bundles B1, B3 and B5 (Consulting), B2 (`tl`, Belgian tax) and B7 (topic `tax.legal`).
  - **Consulting-flavoured rows the rule lets through:** L11, L12, L32, L47 and L68 (proposals, scope, SOW). The owner reviews the `copy` list too.
- **AVATARS** (`src/data.ts`, role-play content): an entry shows only when its learning is in the instance's catalogue, so copying L39 and L41 brings their role-plays and quizzes.

- [ ] **Failing tests first** (`catalogueCopy.test.ts`):
  - L44 "Pillar Two in 90 seconds" is excluded for `Pillar Two`;
  - L7 "Feedback that lands" is copied;
  - L39 "Giving hard feedback to a junior" (Avatar) is not excluded by `VAT` (whole words), and goes to review as an Avatar;
  - a `pers` learning owned by `Consulting` is excluded;
  - a learning whose content names `media/…` goes to review;
  - B2 (`tl`) is excluded;
  - the output carries no `created_by`.
- [ ] Implement, GREEN, commit. Run the dry run against the live catalogue (read only). **Send the three lists to the owner**, who moves review rows to copy or exclude.

**Review Focus owned:** 3.

### Task C.2: Apply the copy; the Capital Markets Infrastructure industry
- **Generate** `supabase/instances/clearstream-catalogue.sql` from the owner-approved lists. Its guard raises when any `learning_records` row or contribution exists (the System Admin's profile from B.5 is allowed).
  - Delete the seeded rows of the Clearstream project that are not in `copy`.
  - Upsert the `copy` rows with their ids, then run `setval('public.learnings_seq', …)` and `setval('public.knowledge_bundles_seq', …)` past the highest id, so new ids never collide.
- **Industry:** `ind:cmi` "Capital Markets Infrastructure" comes from the instance definition (A.1). There is no table: the audience catalogue lives in the app, as for `curriculum_mappings`.
- **Mappings (proposed, advised only, the owner reviews them on the Curriculum mapping screen):**
  - every copied learning is advised for the Triparty Collateral Management line at a stage by level: levels 1–2 at Analyst, 3 at Senior associate, 4–5 at Vice president;
  - nothing is mandatory until the owner says so.
- **Apply:** `supabase db query --db-url "$CLEARSTREAM_DB_URL" -f …`.
- [ ] Done when the Library on the new URL shows only the copied learnings, and the map shows the CMI industry.

### Task C.3: The Triparty Collateral Management knowledge bundle
- **Source check:** open each source of `research.md` §2 on the day. Record the retrieval date, and drop or replace a source whose content changed.
- **The bundle,** created in the Knowledge screen by the owner or under the owner's account:
  - name "Triparty collateral management: public sources";
  - line Triparty Collateral Management; access all creators;
  - topics `cmi.tri`, `cmi.fmi`, `cmi.sfin`;
  - one `web` source per URL.
- **Passages:** paraphrases of the opened pages only (for example the ICMA definition of tri-party repo, the agent's tasks, Clearstream's list of exposures, ECMS's role, SCoRE's three agreed areas, the PFMI scope). Each passage names its source and date. A number or date that is not on the opened page is not written.
- **Flag:** the bundle's description starts with "Public sources · awaiting the owner's review", and its status stays draft until the owner confirms.
- [ ] Done when the owner has the bundle for review (C4: the owner is the reviewer).

**Review Focus owned:** 5.

### Task C.4: Triparty Collateral Management learnings
- **Catalogue entries** (Admin library, status `review` shown as "Needs review", so learners do not see them). Each entry's `why` cites its sources by number from `research.md`:
  1. "What triparty repo is, and what the agent does" (Micro-guide, `ind`, level 1; sources 1, 3);
  2. "The triparty collateral lifecycle: selection, valuation, substitution" (E-learning, `tech`, level 2; sources 1, 3, 8);
  3. "Exposures collateralised through triparty" (Micro-guide, `tech`, level 2; source 1);
  4. "Eurosystem collateral: ECMS and triparty agents" (Micro-guide, `reg`, level 2; sources 4, 5);
  5. "SCoRE: the single triparty model for Europe" (Micro-guide, `reg`, level 3; source 4);
  6. "Market infrastructure standards: the PFMI" (Micro-guide, `reg`, level 3; source 6);
  7. "Securities lending collateral in triparty" (Micro-guide, `ind`, level 2; sources 3, 10);
  8. "Triparty collateral flash cards" (Flash cards, drafted from the C.3 bundle).
- **Bodies** are made in the studios through the contribution path:
  - check gate, client-words check and peer review;
  - "Made with AI" where AI drafted;
  - the bundle is the only grounding.
- **Publishing:** an entry is published only after the owner's review in the normal review flow.
- **After the owner confirms the bundle** it is set to Indexed before bodies are made. L101 to L108 are a worklist: delete each placeholder once its published body exists. Never re-run `clearstream-tcm.sql` after that (corrections go in a targeted fix file, e.g. `clearstream-tcm-fix-18.sql`).
- [ ] Done when the eight entries exist as "Needs review" and the owner has the review list.

**Review Focus owned:** 5.

### Task C.5: Content check
- **Learner view:** a test learner (created by the System Admin; removed afterwards) at "Analyst" sees only published copied learnings and advised mappings, and no TCM draft.
- **Map:** the CMI audience shows "Reach not known yet".
- **Language:** no page shows a current-company line, ITAA or Belgian wording.
- **Separation scan** (B.2) on the Clearstream project, after the copy:
  - no hit for the current company's lines or unique stages;
  - the copy's text fields included;
  - a hit is fixed by excluding or editing the row, never waived.
- **The reverse scan** on the live project: no hit for Clearstream's line or unique stages.
- [ ] Record the result in `functional-test-cases.md` (INS-020 onwards).

---

# Phase D: Clearstream branding, release and live walkthrough (release v0.21.0)

### Task D.1: Palette, font and corners
- **`clearstream.brand`** (from `research.md` §1):
  - `accent #245ca6`, `accentHover #00a5c0`, `accentDeep #1d4a85`, `accentText #1d4a85`, `accentInk #ffffff`;
  - tints `accent50` to `accent400` derived from `#245ca6` (computed tints, marked as derived, not from the source);
  - `shell #111111`, `shellActive rgba(36,92,166,.18)`, `ring 0 0 0 3px rgba(36,92,166,.45)`.
  - The secondary purple and magenta (`#564294`, `#ba408f`) are left unused unless the owner wants them for highlights.
- **Font:** `{family: "'Barlow', 'Helvetica Neue', Arial, sans-serif", href: 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&display=swap'}`.
- **Corners:** `--radius-md: 10px` and `--radius-lg: 15px` for Clearstream, through `applyBrand`, only where the DS already uses the radius tokens; no DS restructuring. The app's dense spacing stays.
- **Contrast:**
  - white on `#245ca6`, `#1d4a85` on white, and `#111111`-shell text: WCAG AA;
  - status colours stay distinct (green Completed, blue Awaiting counsellor).
- [ ] **Failing tests first:**
  - `brand.test.ts`: under `clearstream`, `applyBrand` sets `--brand-accent: #245ca6` and the Barlow link;
  - the contrast ratios above are at least 4.5 (one small pure function, `contrast(a, b)`);
  - `--status-accepted-dot` still resolves to the success green.
- [ ] Implement, GREEN. Show screenshots (map, Library, Create, sidebar) to the owner before D.3.

**Review Focus owned:** 6.

### Task D.2: The logo (after owner confirmation only)
- **Gate:** the owner confirms permission and supplies the logo files and the usage rules from Clearstream. **Nothing is downloaded from clearstream.com.**
- **Then:**
  - `Instance.logo: {src: string; alt: string} | null`;
  - the sidebar and sign-in show it beside the app name, following the supplied rules (clear space, minimum size, the white-on-dark version for the shell);
  - the file goes in `public/instances/clearstream/`.
  - Otherwise `BrandMark` stays.
- [ ] **Failing test first:** with `logo: null`, `BrandMark` renders; with a logo, an `img` with its `alt` renders.
- [ ] Implement, GREEN, commit. Skipped, and recorded as open, until the owner confirms.

### Task D.3: Release and live walkthrough
- **Phase review** (Phases B to D), with the Review Focus lines 3, 5 and 6.
- **Docs:**
  - `decisions.md`:
    - brand mapping and the Barlow choice;
    - the logo state;
    - the catalogue rule;
    - the shortcuts:
      - media-bearing learnings are not copied;
      - reach is unknown;
      - blocked terms are shared.
  - `implementation-notes.md`; `functional-test-cases.md`.
  - Version 0.21.0.
- **Deploy:**
  - the current instance with `vercel deploy --prod` (the brand refactor must leave it unchanged);
  - Clearstream with the targeted command of B.4.
  - The functions are redeployed to both projects only when `_shared/` changed.
- **Live walkthrough on the Clearstream URL:**
  1. the System Admin signs in;
  2. creates a Domain Admin for Triparty Collateral Management and a learner at Analyst with a counsellor;
  3. the learner sees the map with the Clearstream stages, the CMI industry and the copied learnings;
  4. the learner practises the L39 avatar;
  5. a creator with a rule for the line drafts a Micro-guide grounded in the TCM bundle, and it goes to review;
  6. the Knowledge screen shows the bundle flagged for the owner's review.
- **On the current URL:** the A.6 screenshots still match.
- **On both projects:** `check-instance.ts`, `npm run build:scan` and the separation scans are clean.
- **Release notes:** two instances from one codebase; what is per instance; how to deploy each.
- [ ] Done when both walkthroughs pass and the owner has the Clearstream URL.

---

### Owner questions
The 14 Dec 2026 answers settled the ladder, separation, branding, catalogue scope, URL, keys and reviewer (C1 to C6). One question is open:
1. **Lenses for Clearstream.** *Answered 14 Dec 2026:* drop the technology audiences (Data & Azure, SAP, Generative AI) and the consulting industries; keep Capital Markets Infrastructure only, reach shown as "not known yet". One value in `clearstream.ts` (A.2).

---

## Execution

The phases run in order with superpowers:subagent-driven-development: one implementer per task, a review per task, a whole-phase review, then the phase release.
- **Phase A** ships to the current instance first (v0.20.0).
- **Phase B** waits for the owner's yes on cost (B.1).
- **Phase A starts with A.1,** the live conversion: its own review, dry run and push (v0.19.1).
- **Phase C's** copy waits for the owner's review lists (C.1).
- **D.2** waits for the logo confirmation.
