import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import clearstream from '../../supabase/functions/_shared/instances/clearstream.ts';
import myprofessionalme from '../../supabase/functions/_shared/instances/myprofessionalme.ts';
import { namesOnlyInOthers } from '../../supabase/functions/_shared/instances/index.ts';
import { COPY_BUNDLE_IDS, COPY_LEARNING_IDS } from '../../supabase/instances/clearstream-catalogue.list.ts';
import { buildCatalogueSql, type CatalogueRow } from './catalogueSql.ts';

const learning = (id: string, level: number, extra: Partial<CatalogueRow> = {}): CatalogueRow => ({ id, title: 'T ' + id, level, business_line: null, created_by: 'someone', updated_at: '2026-11-01T14:18:46.499505+00:00', ...extra });
const bundle = { id: 'B4', access: 'all', business_line: null, created_by: 'someone', data: { name: "O'Brien $x" }, updated_at: '2026-11-01T14:18:46.499505+00:00' };
const options = { line: 'Triparty Collateral Management', stageByLevel: { 1: 'Analyst', 2: 'Analyst', 3: 'Senior associate', 4: 'Vice president', 5: 'Vice president' } };
const build = () => buildCatalogueSql({ learnings: [learning('L7', 2), learning('L8', 4)], bundles: [bundle], ...options });

describe('buildCatalogueSql', () => {
  it('is one transaction that starts with the guard', () => {
    const sql = build();
    expect(sql.indexOf('begin;')).toBeLessThan(sql.indexOf('raise exception'));
    expect(sql.trimEnd().endsWith('commit;')).toBe(true);
    for (const table of ['contributions', 'learner_learnings', 'learning_decisions', 'game_runs', 'avatar_runs', 'course_reflections', 'trajectory_plans']) expect(sql).toContain('public.' + table);
  });
  it('removes the mappings of the rows it removes before the rows, and only those not in the copy', () => {
    const sql = build();
    expect(sql).toContain("delete from public.curriculum_mappings where learning_id not in ('L7', 'L8')");
    expect(sql.indexOf('delete from public.curriculum_mappings')).toBeLessThan(sql.indexOf('delete from public.learnings'));
    expect(sql).toContain("delete from public.knowledge_bundles where id not in ('B4')");
  });
  it('writes the rows with created_by null and everything else as read', () => {
    const sql = build();
    expect(sql).not.toContain('someone');
    expect(sql).toContain('"created_by":null');
    expect(sql).toContain('"updated_at":"2026-11-01T14:18:46.499505+00:00"');
    expect(sql).toContain("O'Brien $x");
  });
  it('maps every copied learning as advised, by level', () => {
    const sql = build();
    expect(sql).toContain("when l.level <= 2 then 'Analyst' when l.level = 3 then 'Senior associate' else 'Vice president'");
    expect(sql).toContain("'advised'");
    expect(sql).not.toContain("'mandatory'");
    expect(sql).toContain('on conflict (audience, learning_id) do nothing');
  });
  it('moves both sequences past the highest id', () => {
    const sql = build();
    expect(sql).toContain("setval('public.learnings_seq'");
    expect(sql).toContain("setval('public.knowledge_bundles_seq'");
  });
  it('refuses a row that belongs to a business line, or a literal that would end the quoting', () => {
    expect(() => buildCatalogueSql({ learnings: [learning('L7', 2, { business_line: 'Audit' })], bundles: [bundle], ...options })).toThrow(/business_line/);
    expect(() => buildCatalogueSql({ learnings: [learning('L7', 2, { title: 'a $cc$ b' })], bundles: [bundle], ...options })).toThrow(/\$cc\$/);
  });
});

describe('the generated supabase/instances/clearstream-catalogue.sql', () => {
  const sql = readFileSync(new URL('../../supabase/instances/clearstream-catalogue.sql', import.meta.url), 'utf8');
  const rowData = [...sql.matchAll(/\$cc\$(.*?)\$cc\$/gs)].map((m) => m[1]).join('\n');

  it('carries exactly the approved rows, with no author', () => {
    const rows = [...sql.matchAll(/\$cc\$(.*?)\$cc\$/gs)].map((m) => JSON.parse(m[1]) as CatalogueRow[]);
    expect(rows[0].map((r) => r.id)).toEqual([...COPY_LEARNING_IDS].sort());
    expect(rows[1].map((r) => r.id)).toEqual([...COPY_BUNDLE_IDS]);
    expect(rows.flat().every((r) => r.created_by === null && r.business_line === null)).toBe(true);
  });
  it('names no line or stage of the other company in the copied rows', () => {
    const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const name of namesOnlyInOthers(clearstream, [myprofessionalme])) {
      expect(rowData, name).not.toMatch(new RegExp('(?<![\\p{L}\\p{N}_])' + escape(name) + '(?![\\p{L}\\p{N}_])', 'u'));
    }
  });
});
