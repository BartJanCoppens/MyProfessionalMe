// Lines and career stages are per-instance data (Clearstream plan, C2): no migration after the conversion may name a
// line or stage of any instance, so neither company's database holds the other's names. The migrations up to
// 20261119130000 are frozen history (pushed, never edited) and are listed by name, so a new file is never exempt.
// Until the instance files exist (Task A.2), the current instance's names come from BUSINESS_LINES and STAGES and
// Clearstream's from owner decision C1; A.2 switches this test to supabase/functions/_shared/instances/*.ts.
import { describe, expect, it } from 'vitest';
import { STAGES } from '../data';
import { BUSINESS_LINES } from '../lib/supabase';

const migrations = import.meta.glob('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const name = (path: string) => path.split('/').pop()!.replace(/\.sql$/, '');
const files = Object.keys(migrations).sort();

const CLEARSTREAM_LINES = ['Triparty Collateral Management'];
const CLEARSTREAM_STAGES = ['Analyst', 'Associate', 'Senior associate', 'Associate vice president', 'Vice president', 'Director', 'Managing director'];
const NAMES = new Set([...BUSINESS_LINES, ...STAGES, ...CLEARSTREAM_LINES, ...CLEARSTREAM_STAGES]);

const FROZEN = [
  '20261030210558_auth_and_roles',
  '20261030210928_tighten_table_grants',
  '20261030212931_harden_admin_scope',
  '20261101072648_learner_data',
  '20261101072856_merge_permissive_policies',
  '20261101073229_guard_counsellor_and_accept',
  '20261101080326_atomic_learning_and_manageable',
  '20261101092543_director_partner_stages',
  '20261101141744_general_admin_role',
  '20261101141745_content_tables',
  '20261101144300_content_review_fixes',
  '20261101144515_guard_shared_learnings',
  '20261101194209_owner_answers_v041',
  '20261102061842_podcasts_and_reels',
  '20261102062208_self_complete_published_only',
  '20261102070424_create_and_share',
  '20261102074427_general_admin_reads_people',
  '20261102080340_creation_rules',
  '20261102084117_peers_from_either_line',
  '20261102092324_ai_connections',
  '20261102092834_learning_record',
  '20261102093739_ai_preambles_and_limits',
  '20261102102520_completion_per_type',
  '20261102122925_several_domain_experts',
  '20261102125639_projects_and_personality',
  '20261117140000_format_content',
  '20261117150000_format_completion',
  '20261117160000_ai_teach_back',
  '20261117170000_trajectories',
  '20261117180000_flash_and_exam_contributions',
  '20261117190000_audience_members',
  '20261117200000_trajectory_decisions',
  '20261117210000_credential_renewal',
  '20261117220000_studio_formats',
  '20261117230000_studio_rows_and_content',
  '20261117240000_explainer_studio',
  '20261117250000_motion_studio',
  '20261117260000_studio_review_fixes',
  '20261117270000_media_storage',
  '20261117280000_voice_adapter',
  '20261117290000_horizon_presentations',
  '20261117300000_slides_studio',
  '20261117310000_podcast_studio',
  '20261118100000_game_studio',
  '20261118110000_game_runs',
  '20261118120000_game_ai_uses',
  '20261118130000_game_review',
  '20261118140000_game_role',
  '20261118150000_trajectory_delete',
  '20261118160000_voice_words',
  '20261118170000_stock_looks',
  '20261118180000_reel_studio',
  '20261118190000_avatar_format',
  '20261118200000_avatar_runs',
  '20261118210000_avatar_scores',
  '20261118220000_avatar_video',
  '20261118230000_trajectory_plans',
  '20261118240000_plan_steps',
  '20261118250000_plan_drafts',
  '20261119100000_elearning_studio',
  '20261119110000_course_reflections',
  '20261119120000_course_embeds',
  '20261119130000_course_images',
];
const CONVERSION = '20261214100000_lines_and_stages_as_data';

// The names a migration quotes: every single-quoted literal, and each element of an array literal such as '{a,b}'.
function quotedNames(sql: string): string[] {
  const literals = Array.from(sql.matchAll(/'((?:[^']|'')*)'/g), (m) => m[1].replace(/''/g, "'"));
  return literals.flatMap((l) => [l, ...(/^\{.*\}$/.test(l) ? l.slice(1, -1).split(',').map((e) => e.trim().replace(/^"|"$/g, '')) : [])])
    .filter((v) => NAMES.has(v));
}

describe('no migration after the conversion names a line or stage of any instance', () => {
  it('lists the frozen migrations by name: every other file is checked', () => {
    expect(files.map(name).filter((f) => f <= '20261119130000_~')).toEqual(FROZEN);
  });
  it('finds a quoted name, also inside an array literal (the check itself works)', () => {
    expect(quotedNames("select 'Audit', '{Consulting,\"Tax & Legal\"}', 'Analyst level'")).toEqual(['Audit', 'Consulting', 'Tax & Legal']);
  });
  it('no new migration quotes a line or stage name', () => {
    const named = files.filter((f) => !FROZEN.includes(name(f))).map((f) => [name(f), quotedNames(migrations[f])] as const).filter(([, n]) => n.length);
    expect(named).toEqual([]);
  });
  it('no new migration names a line or stage anywhere, comments included (whole words, as written)', () => {
    const escape = (n: string) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const anywhere = new RegExp('(?<![\\w])(' + [...NAMES].map(escape).join('|') + ')(?![\\w])', 'g');
    expect(Array.from('-- Consultant here; Auditor and Partners are not names'.matchAll(anywhere), (m) => m[1])).toEqual(['Consultant']);
    const named = files.filter((f) => !FROZEN.includes(name(f))).map((f) => [name(f), Array.from(migrations[f].matchAll(anywhere), (m) => m[1])] as const).filter(([, n]) => n.length);
    expect(named).toEqual([]);
  });
  it('the conversion seeds the reference tables from the database\'s own enums and drops the types without cascade', () => {
    const sql = migrations[files.find((f) => name(f) === CONVERSION)!] ?? '';
    expect(sql).toContain('from unnest(enum_range(null::public.business_line)) with ordinality');
    expect(sql).toContain('from unnest(enum_range(null::public.career_stage)) with ordinality');
    expect(sql).toMatch(/drop type public\.business_line;/);
    expect(sql).toMatch(/drop type public\.career_stage;/);
    expect(sql).not.toMatch(/\bdrop\b[^;]*\bcascade\b/i);
  });
});
