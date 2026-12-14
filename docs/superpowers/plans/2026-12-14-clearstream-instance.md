# Clearstream Instance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run a second instance of MyProfessionalMe for Clearstream, built from the same codebase. It has:
- its own business line (Triparty Collateral Management) and its own career stages;
- its own name, branding and copy;
- its own Supabase project and Vercel project;
- the current professional-skills and personal-growth content, plus new Triparty Collateral Management content and a Capital Markets Infrastructure industry.

The current instance (`myprofessionalme`, ref `njhrxshysipssjyeyivm`) behaves exactly as today. Every later fix reaches both instances, because both are built from one codebase.

**Architecture:** One codebase, with the instance chosen at build time.
- **Instance definitions.** `supabase/functions/_shared/instances.ts` is the one copy, shared by the app and the edge functions, as `promptData.ts` already is. It holds each instance's:
  - name and organisation phrase;
  - business lines and career stages (with short labels and reach shares);
  - industries and topic groups;
  - copy that names the company;
  - brand palette and font.
- **Which instance runs:**
  - the app reads `import.meta.env.VITE_INSTANCE` (a Vercel build env; unset means `myprofessionalme`);
  - the edge functions read the `INSTANCE` function secret (also unset means `myprofessionalme`).
- **In the database,** business lines and career stages become per-instance data:
  - two reference tables, `public.business_lines` and `public.career_stages`;
  - foreign keys from every column of the two enum types, and triggers for the array and JSON columns;
  - the current values seeded by a migration. A new project gets its own values from a generated, guarded instance script (`supabase/instances/<id>.sql`).
- **Unchanged:** the schema, the migrations and the RLS suite are the same for both projects.

**Tech Stack:** React 19, Vite, TypeScript, Supabase (Postgres, RLS, Auth, Edge Functions, Storage), Vitest, the PGlite RLS runner, Supabase CLI 2.95, Vercel CLI 54. No new dependency. Fonts: Google Fonts, as today.

**Spec:**
- **Owner answers** (binding): `.superpowers/sdd/clearstream/owner-answers.md` (14 Dec 2026).
- **Research:** `.superpowers/sdd/clearstream/research.md`, with Clearstream's branding (from the site's CSS), 10 public sources on triparty collateral and market infrastructure, and the career titles seen in Deutsche Börse Group job postings.

## Owner decisions this plan relies on

| # | Decision | Source |
|---|---|---|
| C1 | Own business lines and career stages. One line: "Triparty Collateral Management". The stage ladder is proposed here and confirmed by the owner **before** any enum value is pushed (enum values cannot be removed). | Owner, 14 Dec 2026 (1) |
| C2 | Branding from clearstream.com: colours, typography, look. The logo only after the owner confirms. | Owner (2) |
| C3 | Content: the current professional-services and personal-growth content, plus Triparty Collateral Management content and a Capital Markets Infrastructure industry. | Owner (3) |
| C4 | First System Admin: bart.jan.coppens@intelli-select.com. | Owner (4) |
| C5 | One codebase, settings per instance. The current instance behaves exactly as today. | Owner (5) |
| C6 | A new Supabase project (Intelli-Select org `arruuflsxkhwmypxqway`, West EU) and a new Vercel project. The cost tier is stated before anything billable is confirmed. | Owner (6) |

**Decisions settled here** (recorded in `decisions.md` at each release):
- **Lines and stages: keep the enums, add reference tables.** The `public.business_line` and `public.career_stage` enums stay the column types, and each holds the union of every instance's values. Per project, `public.business_lines(name, position)` and `public.career_stages(name, position)` list the active values, and every enum column has a foreign key to them.
  - **Why:** the enums appear in about 15 function signatures and return types, the columns of 10 tables (two of them arrays), and the policies built on `private.may_create`, `rules_allow`, `can_edit_content` and others. Converting them to text means `drop function … cascade`, which drops the dependent policies, and then copying the latest body of every function and policy back. That risk falls on the live project. Keeping the enums leaves every function, policy and live row as it is.
  - **Cost:**
    - the current database's enum also lists Clearstream's values, but its foreign keys refuse them;
    - a future instance adds its values through a migration that reaches every project;
    - the enum's own sort order means nothing any more (order comes from `position`; nothing in SQL compares stages).
  - **Alternatives refused:**
    - text columns with reference tables (the drop-and-recreate risk above);
    - per-instance enum renames (the schema would differ per project, and `Audit` and `Tax & Legal` could never be removed from Clearstream's enum).
- **Instance definitions: one file.** `_shared/instances.ts` is imported by the app (`src/instance.ts`) and by the functions, the pattern of `promptData.ts`. Each project's reference rows and the Clearstream preambles are generated from it by `scripts/instance-sql.ts`; a sync test compares the generated file with the checked-in one.
- **The instance script refuses a populated project.** `supabase/instances/<id>.sql` starts with a guard that raises when `public.profiles` has any row, so it can never run on the live project.
- **The RLS suite runs on any instance.** `supabase/tests/rls.sql` first adds the fixture lines and stages (`Consulting`, `Audit`, `Tax & Legal` and the seven current stages) to the reference tables. This happens inside its rolled-back transaction, with `on conflict do nothing` and positions from 100, so the 4,600 existing lines of cases run unchanged on both projects.
- **Status colours are not brand colours.** "Completed" stays green in both instances: new `--success-*` tokens hold today's green. Brand tokens (`--brand-*`) carry the accent. Without this, Clearstream's blue accent would collide with the blue "Awaiting counsellor" status.
- **Recommended ladder for Clearstream.** Research (Deutsche Börse Group job postings) shows the corporate titles Senior Associate, Associate Vice President, Vice President and Director, not Senior Analyst or Senior Manager. The recommendation, in the app's sentence case:

  | Stage | Short label | Reach share |
  |---|---|---|
  | Analyst | Analyst | 0.16 |
  | Associate | Associate | 0.22 |
  | Senior associate | Sr associate | 0.22 |
  | Associate vice president | AVP | 0.18 |
  | Vice president | VP | 0.12 |
  | Director | Director | 0.07 |
  | Managing director | MD | 0.03 |

  The shares sum to 1.00. "Analyst" and "Managing director" were not seen in the postings; they are the usual ends of a bank ladder (owner question 1).
  - **Fallback:** the owner's proposal in sentence case: Associate 0.18, Analyst 0.24, Senior analyst 0.22, Manager 0.17, Senior manager 0.10, Director 0.06, Managing director 0.03 (sums to 1.00).
  - **Enum values:** the recommendation adds five (Associate, Senior associate, Associate vice president, Vice president, Managing director). Analyst and Director already exist.
- **Fonts:** Clearstream uses DIN Pro, a commercial font served from its own site, so it is not reused. Clearstream's theme uses **Barlow** (Google Fonts, SIL OFL), unless Clearstream provides a web licence (owner question 3).

**Reused, not rebuilt** (owner rule: nothing is programmed twice):

| Need | Reused |
|---|---|
| One copy for app and functions | The `_shared/` pattern (`promptData.ts` re-exported by `src/logic/items.ts`) |
| Generated seed SQL from TS | The pattern of `scripts/seed-content.ts` |
| Line lists in screens | `BUSINESS_LINES` (`src/lib/supabase.ts`), `BLS` (`src/data.ts`), `readConfig` (`src/config.ts`): kept as names, their values come from the instance |
| Stage lists and reach | `STAGES`, `STAGE_FR`, `STG_SHORT` (`src/data.ts`), kept as names |
| First System Admin | `private.bootstrap_admins` (20261030210558), which already holds the owner's email on a new project |
| Catalogue, mappings, bundles | `public.learnings`, `public.curriculum_mappings`, `public.knowledge_bundles`, the Admin library, Curriculum mapping and Knowledge screens |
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
  - the live check in A.6 compares screens before and after.
- **Migrations:** new files only, after `20261119130000`; never edit a pushed one. Verify with PGlite. Push to the live project at A.6 (owner's standing permission of 17 Nov 2026), then run `npm run test:db` and `supabase db advisors --linked`.
- **Every infrastructure command names its target explicitly:**
  - `--project-ref` or `--db-url` for Supabase;
  - `VERCEL_PROJECT_ID` and `VERCEL_ORG_ID` for Vercel.

  The repo's own links (`supabase/.temp/project-ref`, `.vercel/project.json`) stay on the current instance.
- **No secret in git:** the Clearstream database password and keys go in the owner's password manager. `.env.example` adds `VITE_INSTANCE` only.
- **No Clearstream logo or DIN Pro file** in the repo until the owner confirms permission (C2).
- **No invented facts:** every Triparty Collateral Management passage cites a source in `research.md`, opened on the day it is written. All such content stays unpublished until a subject-matter expert (SME) reviews it.
- **No personal data crosses instances:** the catalogue copy carries no `created_by`, contributions, learner records or profiles.

## Review Focus

1. **The current instance is unchanged.**
   - Same lines, stages, copy, colours and prompts.
   - Every RLS case passes on the live project.
   - The migration changes no live row.
   - Tests in A.1 to A.5; live check in A.6.
2. **Instance facts are enforced in the database.**
   - A value outside the active set is refused by a foreign key or trigger, also through `manage-users`.
   - No function or constraint in the final schema names a line or stage literal.
   - Tests in A.2 and A.3.
3. **Safety of the instance script.** It cannot run on a project with profiles, and it is idempotent on a new one. Tests in A.2 and B.2.
4. **Separation.**
   - Separate projects, keys and URLs.
   - Each Vercel build points to its own Supabase URL.
   - The catalogue copy carries no personal data.
   - Checks in B.4 and C.1.
5. **Content provenance.**
   - Every TCM learning and passage names its public source.
   - It is unpublished until SME review.
   - AI help is labelled "Made with AI".
   - Checks in C.3 and C.4.
6. **Brand and licence.**
   - Only colours and an open font are used.
   - No logo before confirmation.
   - Status colours stay distinguishable.
   - Checks in A.5 and D.1.

---

# Phase A: Instance settings in the one codebase (release v0.20.0, current instance unchanged)

### Task A.1: The instance definitions and the build-time choice
**Files:**
- Create:
  - `supabase/functions/_shared/instances.ts`: types and the two definitions;
  - `src/instance.ts`: `INSTANCE`, chosen from `import.meta.env.VITE_INSTANCE`;
  - `src/instance.test.ts`.
- Modify:
  - `src/vite-env.d.ts` (`VITE_INSTANCE?: string`);
  - `.env.example` (`# VITE_INSTANCE=myprofessionalme | clearstream (unset: myprofessionalme)`).

**Interfaces** (`_shared/instances.ts`):
- `type InstanceId = 'myprofessionalme' | 'clearstream'`.
- `type Instance = {...}`, with these fields:
  - `id: InstanceId`, `appName: string`, `tagline: string`;
  - `orgPhrase: string` ("a consulting, audit, tax and legal firm" / "Clearstream, the post-trade services provider of Deutsche Börse Group");
  - `lines: readonly string[]`, `defaultLine: string`;
  - `stages: readonly string[]`, `stageShort: readonly string[]`, `stageShare: readonly number[]`;
  - `lineReach: Record<string, number | null>`;
  - `industries: [key: string, name: string, reach: number | null][]`, `technologies: [key: string, name: string, reach: number | null][]`;
  - `lineAccess: {key: 'tl'; line: string; label: string} | null` (the knowledge-bundle access "Tax & Legal creators");
  - `issuers: readonly string[]`;
  - `copy: InstanceCopy` (A.4);
  - `brand: Brand`, `font: {family: string; href: string | null}` (A.5).
- `INSTANCES: Record<InstanceId, Instance>`.
- `instanceById(id: string | undefined): Instance`. Unset gives `myprofessionalme`; an unknown id throws `Unknown instance "x"`, so the build fails.
- `myprofessionalme` holds today's literals:
  - the lines `['Consulting', 'Audit', 'Tax & Legal']`;
  - the seven `STAGES`, `STG_SHORT` and `STAGE_FR`;
  - the reach numbers and the industries and technologies of `AUDS`;
  - the issuers of `ISSUERS`.
- `clearstream`:
  - lines `['Triparty Collateral Management']`;
  - the ladder confirmed by the owner (the recommended one until then; see the decisions above);
  - `lineReach` and every reach `null`;
  - industries `[['ind:cmi', 'Capital Markets Infrastructure', null]]`;
  - technologies as today (`tec:data`, `tec:sap`, `tec:ai`, unless the owner says otherwise);
  - `lineAccess: null`;
  - issuers `['ICMA', 'ISLA', 'Internal academy', 'Microsoft', 'Other']` (proposed).

- [ ] **Failing tests first** (`src/instance.test.ts`):
  - for every instance:
    - lines are non-empty and unique, and `defaultLine` is one of them;
    - `stages`, `stageShort` and `stageShare` have the same length;
    - the shares sum to 1 (`toBeCloseTo(1, 10)`);
    - every industry key matches `^ind:[a-z]+$`;
  - the instance rules that used to live in AGENTS.md:
    - `myprofessionalme` lines equal `['Consulting', 'Audit', 'Tax & Legal']`: Audit, never Advisory;
    - it has exactly the seven current stages, Partner last;
  - `clearstream` has the one line and seven stages;
  - `instanceById(undefined).id` is `myprofessionalme`, and `instanceById('acme')` throws.
- [ ] Implement, GREEN, commit.

**Honest UI:** a `null` reach shows "Reach not known yet" (A.3), never an invented number.

**Review Focus owned:** 1.

### Task A.2: Lines and stages as per-instance data in the database
**Files:**
- Create:
  - `supabase/migrations/20261214100000_instance_enum_values.sql`: enum values only, in their own transaction. This waits for the owner's ladder answer;
  - `supabase/migrations/20261214110000_instance_lines_and_stages.sql`;
  - `scripts/instance-sql.ts`: prints `supabase/instances/<id>.sql`;
  - `supabase/instances/clearstream.sql` (generated);
  - `src/logic/instance.sync.test.ts`.
- Modify:
  - `supabase/tests/rls.sql`: the fixture prelude and the cases `IN`;
  - `scripts/rls-pglite.mjs` (no change expected; it runs the new migrations).

**SQL** (`20261214100000`):
- `alter type public.business_line add value if not exists 'Triparty Collateral Management';`
- `alter type public.career_stage add value if not exists …` for each new stage of the confirmed ladder.

**SQL** (`20261214110000`):
- **Tables:**
  - `public.business_lines (name public.business_line primary key, position smallint not null unique check (position >= 0))`;
  - `public.career_stages (name public.career_stage primary key, position smallint not null unique check (position >= 0))`.
  - **Seed:** today's three lines and seven stages in today's order. Both projects get these rows; Clearstream's instance script replaces them.
- **Grants and RLS:**
  - `revoke all … from anon, authenticated`; `grant select … to authenticated`;
  - RLS on, one policy each: `"business_lines: read"` and `"career_stages: read"`, `for select to authenticated using (true)`;
  - no client writes.
- **Foreign keys** to the reference tables from every column of the two types:
  - `profiles.business_line`, `profiles.career_stage`;
  - `user_roles.business_line`;
  - `learnings.business_line`, `knowledge_bundles.business_line`;
  - `contributions.business_line`, `contributions.audience_stage`;
  - `curriculum_mappings.stage`;
  - `trajectories.business_line`;
  - any other column a catalogue query finds (`pg_attribute` where `atttypid` is one of the two types).
  - The live rows hold only today's values, so validation passes.
- **Active-set triggers** (security definer, `search_path = ''`, `revoke execute … from public, anon, authenticated`):
  - `private.lines_active()` before insert or update of `lines` on `creator_rules` and `review_policies`. It raises `Unknown business line: %` for an element not in `business_lines`.
  - `private.audience_active()` before insert or update on `curriculum_mappings`. An audience that does not match `^(ind|tec|amb|pro):[a-z]+$` must be in `business_lines`.
  - `private.trajectory_maps_active()` before insert or update of `maps` on `trajectories`. Every map's audience passes the same audience rule, and its stage must be in `career_stages`.
- **Functions and constraints that name literals**, replaced as new versions:
  - `private.can_edit_audience(text)`, as 20261101141745, with `exists (select 1 from public.business_lines where name::text = audience)` in place of the literal list;
  - `private.trajectory_maps_ok(jsonb)`, as 20261117190000, with `(m ->> 0) = any (enum_range(null::public.business_line)::text[])` in place of the literal list (the shape stays immutable; the triggers check the active set);
  - the `curriculum_mappings` audience check: dropped and re-added with the same enum-range form;
  - any legacy topic function of 20261102070424 still in the final schema: replaced the same way, or recorded as dead code when nothing calls it.
- **Default stage:** `contributions.audience_stage` gets `default private.default_stage()`, a stable function that returns the stage at position 1. Today that is `Consultant`, so behaviour is unchanged.

**Instance script** (`scripts/instance-sql.ts clearstream > supabase/instances/clearstream.sql`):
- A guard: `do $$ begin if exists (select 1 from public.profiles) then raise exception 'Instance setup runs only on a new project'; end if; end $$;`.
- Then, in one transaction:
  - delete the seeded rows that are bound to lines or stages outside the instance:
    - every `curriculum_mappings` row (the seeded maps are the current company's);
    - every `trajectories` row;
    - `knowledge_bundles` and `learnings` whose `business_line` is not null;
  - replace the rows of `business_lines` and `career_stages` with the instance's values in order;
  - `update public.ai_uses set preamble = replace(preamble, <myprofessionalme orgPhrase>, <instance orgPhrase>)`, and the same for the app name when it differs.
- Running it twice gives the same result: delete-then-insert, inside the guard.

- [ ] **Failing tests first:**
  - `instance.sync.test.ts`:
    - every instance's lines and stages appear among the enum values that the migrations create or add;
    - the seed rows of `20261214110000` equal `myprofessionalme` in order;
    - `supabase/instances/clearstream.sql` equals `scripts/instance-sql.ts clearstream` output;
    - the script starts with the profiles guard.
  - PGlite (`scripts/rls-pglite.mjs`), new checks in `rls.sql` under `IN`:
    - an authenticated user reads both reference tables; anon reads neither;
    - authenticated cannot insert, update or delete in them;
    - setting `profiles.business_line` to an enum value missing from `business_lines` is refused. The value is chosen at run time: `(select e from unnest(enum_range(null::public.business_line)) e where e not in (select name from public.business_lines) limit 1)`;
    - the same for `career_stage`, a creation rule's `lines`, a curriculum mapping's audience and a trajectory map;
    - `private.can_edit_audience` gives a Domain Admin of a line rights on that line's audience, and not on another;
    - a contribution inserted without `audience_stage` gets the position-1 stage;
    - no `pg_proc.prosrc` in `public` or `private`, and no `pg_get_constraintdef`, contains `'Consulting'`, `'Tax & Legal'` or `'Audit'`.
  - The `rls.sql` prelude: the fixture lines and stages are inserted at positions 100 and up, `on conflict do nothing`. All existing cases pass on PGlite after the migrations.
  - PGlite with the instance script: on a fresh database, `clearstream.sql` leaves exactly one line and the seven Clearstream stages. Run twice, it gives the same rows. After one fixture profile is inserted, it raises.
- [ ] Implement, GREEN (PGlite, `npm test`, build, lint), commit.

**Review Focus owned:**
- **1:** the migration changes no live row; every existing case passes.
- **2:** the reference tables, foreign keys and triggers.
- **3:** the instance script.

### Task A.3: The app and `manage-users` read lines and stages from the instance
**Files:**
- Modify (the 6 non-test `src` files that name the lines, plus the stage readers):
  - `src/data.ts`: `STAGES`, `STAGE_FR`, `STG_SHORT`, `BLS`, `AUDS.bl/ind/tec` and `KB_ACCESS` from `INSTANCE`. `MAPS0` gets a `[]` entry for every instance line that has no seed;
  - `src/config.ts`: `businessLine: string`, validated against `INSTANCE.lines`, default `INSTANCE.defaultLine`;
  - `src/lib/supabase.ts`: `BUSINESS_LINES = INSTANCE.lines`; `type BusinessLine = string`;
  - `src/App.tsx`, `src/model.ts`, `src/logic/team.ts`, `src/createSave.ts`, `src/trajectoryAiDraft.ts`: the `'Consulting'` fallbacks become `INSTANCE.defaultLine`;
  - `src/createGrounding.ts`: the `'tl'` rule uses `INSTANCE.lineAccess` (no `tl` bundles when it is null);
  - `src/model.ts` `reachAt`: a `null` reach gives `null`, shown as "Reach not known yet";
  - `src/logic/trajectoryView.ts`: `ISSUERS = INSTANCE.issuers`;
  - `supabase/functions/manage-users/index.ts`: `LINES` is read from `public.business_lines` with the admin client, so the database stays the authority.
- Create: `src/test/instanceEnv.ts`, a helper that runs `vi.stubEnv('VITE_INSTANCE', id)` and `vi.resetModules()` and imports a module fresh; `src/instance.screens.test.tsx`.

- [ ] **Failing tests first:**
  - The existing suite passes with the default instance and **no changed assertions**. This is the proof for Review Focus 1.
  - `instance.screens.test.tsx`, under `clearstream` with the fake client of `src/test/setup.ts`:
    - the Users screen's line select offers only "Triparty Collateral Management";
    - the profile's stage select lists the seven Clearstream stages in order;
    - the growth map's centre shows "Analyst → Associate" for an Analyst;
    - Curriculum mapping shows the Clearstream stage columns and the CMI audience, with "Reach not known yet";
    - `readConfig('?bl=Audit')` falls back to the Clearstream line.
  - `manageUsersRules.test.ts`: a create with a line missing from the reference rows gives "Choose a business line". The fake admin client returns the rows.
  - `noPersona.test.ts` still passes for both instances.
- [ ] Implement, GREEN, commit.

**Review Focus owned:** 1 and 2 (`manage-users`).

### Task A.4: Copy and prompts that name the company
**Files:**
- Modify:
  - `_shared/instances.ts`: `InstanceCopy`;
  - `src/App.tsx` and `src/screens/SignIn.tsx`: brand name and tagline;
  - `src/main.tsx`: `document.title = INSTANCE.appName`;
  - `src/model.ts`: the prompts at 708 and 828 use `INSTANCE.orgPhrase` and `appName`;
  - `src/logic/planPrompt.ts`, `src/logic/gamePrompt.ts` and `src/logic/stockLooks.ts`: the app name and organisation phrase;
  - `src/createVals.ts`: the creation-rule example uses `INSTANCE.lines`;
  - `src/studioData.ts`: the exam-link choices use `INSTANCE.copy.examLinks`;
  - `src/data.ts`: `TOPICS` and `PROGRAMS` come from the instance (Clearstream adds the topic group `cmi`: `cmi.tri` Triparty collateral, `cmi.fmi` Market infrastructure rules, `cmi.sfin` Securities financing; it drops `tax.*` and `cons.*`);
  - `supabase/functions/_shared/avatarGuard.ts`, `avatarPrompt.ts` and `avatarScore.ts`: the firm phrase and app name come from `instanceById(Deno.env.get('INSTANCE'))`.
- Not changed: `src/logic/ics.ts` `PRODID` (an identifier, not copy); `CLIENT_WORDS` and `private.blocked_term`. The list stays the same in both instances; this is a shortcut, recorded in `decisions.md`, and a production version keeps blocked terms per instance in a table.

**Interfaces:** `InstanceCopy = {examLinks: string[]; topicGroups: string[]; programs: [string, string, string][]; ruleExample: string}`. `myprofessionalme` holds today's strings verbatim.

- [ ] **Failing tests first:**
  - `instance.test.ts`: every `myprofessionalme` copy field equals the literal it replaced. Snapshot the strings, so a change is visible.
  - `instance.screens.test.tsx`: under `clearstream`, the rendered text of the map, Library, Create, Users, Knowledge and Admin library screens contains none of `Consulting`, `Tax & Legal`, `Audit`, `ITAA`, `IBR`, `Belgian` or `consulting, audit`. It does contain "Triparty Collateral Management". Seeded catalogue rows come from the fake client: the clearstream fixture has none of the current company's rows.
  - Prompt tests (`planPrompt.test.ts`, the avatar guard tests): the default text is unchanged; under `clearstream` it names Clearstream.
- [ ] Implement, GREEN, commit.

**Review Focus owned:** 1.

### Task A.5: Brand tokens per instance
**Files:**
- Modify:
  - `src/styles/tokens/colors.css`:
    - new `--brand-*` primitives (accent, accent-hover, accent-deep, accent-text, accent-mid, accent-ink, accent-50 to accent-400, shell, shell-active, ring) with today's values;
    - `--tc-green*` become aliases of `--brand-*`, so the DS components are unchanged;
    - new `--success-*` tokens with today's green, used by the status tokens, `FILL`, `HEAT` and `--status-accepted-*`.
- Create:
  - `src/brand.ts`: `applyBrand(brand, font, root)` sets the `--brand-*` variables and `--font-sans`, and adds the font's stylesheet `<link>` when `href` is set. It runs in `main.tsx` before the first render;
  - `src/logic/noBrandHex.test.ts`.
- Modify the 35 non-test files with brand hex literals (`#86BC25`, `rgba(134,188,37,…)` and their shades):
  - inline styles use `var(--brand-…)` or `var(--success-…)`;
  - canvas and SVG code (`src/reel/drawSlide.ts`, `src/logic/covers.ts`, `src/logic/motionSvg.ts`, `src/fmtCover.ts` and others) reads `INSTANCE.brand`, because canvas cannot read CSS variables.

**Interfaces:** `Brand = {accent, accentHover, accentDeep, accentText, accentMid, accentInk, accent50, accent100, accent200, accent300, accent400, shell, shellActive, ring: string}`. `myprofessionalme.brand` equals today's `colors.css` values. `clearstream.brand` comes in D.1; until then it equals the default.

- [ ] **Failing tests first:**
  - `noBrandHex.test.ts`: no non-test file in `src` outside `colors.css` and `_shared/instances.ts` contains `#86BC25` or `rgba(134,188,37` in any case, except the success tokens' definitions.
  - `brand.test.ts`:
    - `myprofessionalme.brand` equals the `--brand-*` values parsed from `colors.css`;
    - `applyBrand` sets `--brand-accent` on the root;
    - a `null` font `href` adds no link.
  - The existing screen tests pass unchanged.
- [ ] Implement, GREEN, commit.

**Review Focus owned:**
- **1:** the default colours are identical.
- **6:** status colours are separate from the brand.

### Task A.6: Phase A release (the current instance)
- **Gate:** the owner has confirmed the ladder (question 1) before `20261214100000` is pushed. Enum values cannot be removed.
- **Phase review** (whole phase, the most capable model available), with the Review Focus lines 1, 2 and 3.
- **Docs:**
  - `decisions.md`: C1 to C6; the decisions block above; the shortcuts:
    - the enum holds every instance's values;
    - `CLIENT_WORDS` is shared;
    - reach is `null` for Clearstream.
  - `implementation-notes.md`: instances, reference tables and the instance script.
  - `AGENTS.md`:
    - the career-stage rule and "Audit not Advisory" become "per instance in `_shared/instances.ts`; `instance.test.ts` holds each instance's facts";
    - Data & deploy names the Clearstream project once Phase B creates it.
  - `functional-test-cases.md`: INS-001 onwards.
  - Version 0.20.0.
- **Push** `20261214100000` and `20261214110000` to the live project with `supabase db push` (linked: the current project). Then run `npm run test:db` and `supabase db advisors --linked`.
- **Deploy `manage-users`** to the live project. The `ai`, `voice` and `avatar` functions are redeployed together because `_shared/` changed. `INSTANCE` stays unset.
- **Live check, current instance:**
  - screenshots of the map, Users, Curriculum mapping, Create and the sidebar, before and after the deploy, are identical;
  - a Domain Admin of Audit creates a user in Audit;
  - the profile-chat preamble is unchanged in `ai_uses`.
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
- **AI, voice and video:** calls from the new instance spend on the keys entered on its AI connections page (question 6).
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
- **Migrations:** `supabase db push --db-url "$CLEARSTREAM_DB_URL"`, all migrations up to `20261214110000`.
- **Instance script:** `supabase db query --db-url "$CLEARSTREAM_DB_URL" -f supabase/instances/clearstream.sql`. Then run it again to show it is idempotent.
- **Checks:**
  - `select * from public.business_lines` gives the one line;
  - `career_stages` gives the seven stages;
  - `private.bootstrap_admins` holds the owner's email;
  - `supabase db advisors --db-url …`, or the dashboard advisors when the flag is missing.
- [ ] Done when the checks above pass. Nothing is written to the current project.

**Review Focus owned:** 3.

### Task B.3: Edge functions, secrets and AI connections
- **Secret:** `supabase secrets set INSTANCE=clearstream --project-ref <new ref>`. List the current project's secret **names** (`supabase secrets list --project-ref njhrxshysipssjyeyivm`) and set any that are configuration in the new project. No value is copied into git.
- **Deploy** `manage-users`, `ai`, `voice` and `avatar` with `--project-ref <new ref> --use-api`.
- **AI connections:** the owner enters the AI provider key, the ElevenLabs key and the HeyGen LiveAvatar key on the new instance's AI connections page (S12). They go into Vault through `ai_connection_key()`, never into the app.
- [ ] Done when:
  - `manage-users` refuses `Consulting` and accepts the Clearstream line;
  - the profile chat answers and names Clearstream in its preamble.

### Task B.4: The Vercel project, its environment and its URL
- **Create:** `vercel project add myprofessionalme-clearstream`, in the same team as the current project.
- **Environment** (Production and Preview), through `vercel env add` with `VERCEL_PROJECT_ID` and `VERCEL_ORG_ID` of the new project:
  - `VITE_SUPABASE_URL=https://<new ref>.supabase.co`;
  - `VITE_SUPABASE_PUBLISHABLE_KEY=<new publishable key>`;
  - `VITE_INSTANCE=clearstream`.
- **URL:** `https://myprofessionalme-clearstream.vercel.app` (owner question 6 for a custom domain). It is the `site_url` of B.2.
- **Deploy:** `VERCEL_PROJECT_ID=… VERCEL_ORG_ID=… vercel deploy --prod`. `.vercel/project.json` stays on the current project.
- [ ] Done when:
  - the new URL shows the sign-in with the instance's name;
  - the browser's network tab shows only the new Supabase ref;
  - the current URL still shows the current instance.

**Review Focus owned:** 4.

### Task B.5: The first System Admin and the RLS suite on the new project
- **Create the auth user** bart.jan.coppens@intelli-select.com in the new project's dashboard (Add user, auto-confirm, a temporary password told to the owner). `private.handle_new_user` makes the user System Admin from `bootstrap_admins`.
- **Check:** sign in on the new URL, see "System Admin", and change the temporary password.
- **RLS suite:** `supabase/tests/run.sh` takes an optional `SUPABASE_DB_URL` and then uses `supabase db query --db-url` instead of `--linked`. Run `SUPABASE_DB_URL=$CLEARSTREAM_DB_URL npm run test:db`. All cases pass, thanks to the fixture prelude.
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
  - no text field (`title`, `source`, `why`, `content::text`) matches the exclusion list as **whole words**: the source instance's line names, `ITAA`, `IBR`, `IRE`, `ACCA`, `Belgian`, `Belgium`, `Pillar Two`, `CSRD`, `VAT`, `consult*` (any case), `Tax & Legal academy` and the `CLIENT_WORDS`. Whole words matter: a substring match on `vat` excludes every "Avatar" row, which the dry run on the seed showed;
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

**Review Focus owned:** 4.

### Task C.2: Apply the copy; the Capital Markets Infrastructure industry
- **Generate** `supabase/instances/clearstream-catalogue.sql` from the owner-approved lists. It runs under the same profiles guard, before any learner exists, or with the guard relaxed to "no learner records" and stated in the file.
  - Delete the seeded rows of the Clearstream project that are not in `copy`.
  - Upsert the `copy` rows with their ids, then run `setval('public.learnings_seq', …)` and `setval('public.knowledge_bundles_seq', …)` past the highest id, so new ids never collide.
- **Industry:** `ind:cmi` "Capital Markets Infrastructure" comes from the instance definition (A.1). There is no table: the audience catalogue lives in the app, as for `curriculum_mappings`.
- **Mappings (proposed, advised only, the owner reviews them on the Curriculum mapping screen):**
  - every copied learning is advised for the Triparty Collateral Management line at a stage by level: levels 1–2 at Analyst, 3 at Senior associate, 4–5 at Vice president (with the confirmed ladder's equivalents);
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
- **Flag:** the bundle's description starts with "Public sources · awaiting SME review", and its status stays draft until the SME confirms.
- [ ] Done when the SME is named by the owner and has the bundle.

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
- **Publishing:** an entry is published only after the SME's review in the normal review flow.
- [ ] Done when the eight entries exist as "Needs review" and the SME has the review list.

**Review Focus owned:** 5.

### Task C.5: Content check
- **Learner view:** a test learner (created by the System Admin; removed afterwards) at "Analyst" sees only published copied learnings and advised mappings, and no TCM draft.
- **Map:** the CMI audience shows "Reach not known yet".
- **Language:** no page shows a current-company line, ITAA or Belgian wording.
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
- **Phase review** (Phases B to D), with the Review Focus lines 3 to 6.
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
  6. the Knowledge screen shows the bundle flagged for SME review.
- **On the current URL:** the A.6 screenshots still match.
- **Release notes:** two instances from one codebase; what is per instance; how to deploy each.
- [ ] Done when both walkthroughs pass and the owner has the Clearstream URL.

---

### Owner questions
1. **Career ladder.** Research shows Senior Associate, Associate Vice President, Vice President and Director in Deutsche Börse Group postings. **Recommended:** Analyst, Associate, Senior associate, Associate vice president, Vice president, Director, Managing director (sentence case, as the app writes stages). The alternative is your proposal (Associate, Analyst, Senior analyst, Manager, Senior manager, Director, Managing director). This must be confirmed before A.6, because enum values cannot be removed.
2. **Name and logo.** What does the Clearstream instance call itself, and may it show Clearstream's logo? **Default:** "MyProfessionalMe" with the tagline "Clearstream · Learning & growth", and no logo until Clearstream gives permission and the files.
3. **Font.** Clearstream's DIN Pro is a licensed commercial font. **Default:** Barlow (Google Fonts, open licence), unless Clearstream provides a DIN Pro web licence for this app.
4. **Catalogue scope.** "Professional-services and personal-growth content" is read as the firm-wide Personal growth, Professional skills and Leadership learnings, with nothing that names the current company's lines, tax bodies, Belgium or consulting. **Default:** yes, and you decide the review list (media-bearing and Avatar learnings) from the C.1 dry run.
5. **Lenses.** Should Clearstream keep the technology audiences (Data & Azure, SAP, Generative AI) beside the new Capital Markets Infrastructure industry, and leave reach "not known yet" rather than estimated? **Default:** keep the technologies, show no reach numbers, and drop the consulting industries.
6. **URL, keys and SME.**
   - **URL:** `myprofessionalme-clearstream.vercel.app`, no custom domain.
   - **Keys:** the AI, ElevenLabs and HeyGen keys are separate per instance. **Default:** your same keys, entered on the new AI connections page, with its own daily limits.
   - **SME:** who reviews the Triparty Collateral Management content? There is no default; C.3 and C.4 wait for a name.

---

## Execution

The phases run in order with superpowers:subagent-driven-development: one implementer per task, a review per task, a whole-phase review, then the phase release.
- **Phase A** ships to the current instance first (v0.20.0).
- **Phase B** waits for the owner's yes on cost (B.1).
- **Phase C's** copy waits for the owner's review lists (C.1).
- **D.2** waits for the logo confirmation.
