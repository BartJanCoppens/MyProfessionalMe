import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import clearstream from '../../supabase/functions/_shared/instances/clearstream.ts';
import myprofessionalme from '../../supabase/functions/_shared/instances/myprofessionalme.ts';
import { namesOnlyInOthers } from '../../supabase/functions/_shared/instances/index.ts';
import { COPY_BUNDLE_IDS, COPY_LEARNING_IDS } from '../../supabase/instances/clearstream-catalogue.list.ts';
import { TCM, type TcmContent } from '../../supabase/instances/clearstream-tcm.data.ts';
import { mkModels } from '../data';
import { buildTcmSql, tcmRows } from './tcmSql.ts';

const models = mkModels(['precise']);
const small: TcmContent = {
  line: 'Triparty Collateral Management', retrieved: '14 Dec 2026', updatedAt: '2026-12-14T00:00:00+00:00',
  sources: [{ n: 1, title: "O'Brien page", url: 'https://example.org/a', kind: 'web page' }, { n: 3, title: 'Other', url: 'https://example.org/b', kind: 'PDF' }],
  passages: [[3, 'Passage on b.'], [1, 'Passage on a.'], [3, 'Second on b.']],
  bundle: { id: 'B101', name: 'Bundle', desc: "Public sources · awaiting the owner's review. Test.", topic: 'cmi.tri', topics2: ['cmi.fmi'], tags: ['triparty'] },
  entries: [{ id: 'L101', title: 'One', format: 'Micro-guide', domain: 'ind', level: 1, sources: [1, 3], about: 'About one.' }],
};

describe('tcmRows', () => {
  const { bundle, learnings } = tcmRows(small, models);
  const data = bundle.data as { sources: unknown[][]; chunks: [number, string][]; status: string; desc: string; models: unknown };

  it('gives one public web source per URL, named with its number and URL, with its passage count', () => {
    expect(data.sources).toEqual([["[1] O'Brien page · https://example.org/a", 'web', 'web page', 1, '14 Dec', 'public'], ['[3] Other · https://example.org/b', 'web', 'PDF', 2, '14 Dec', 'public']]);
  });
  it('points every passage at its source and ends it with the source number and retrieval date', () => {
    expect(data.chunks).toEqual([[1, 'Passage on b. (Source 3, retrieved 14 Dec 2026)'], [0, 'Passage on a. (Source 1, retrieved 14 Dec 2026)'], [1, 'Second on b. (Source 3, retrieved 14 Dec 2026)']]);
  });
  it('keeps the bundle a draft for all creators of the line, with the given models', () => {
    expect(bundle).toMatchObject({ id: 'B101', access: 'all', business_line: 'Triparty Collateral Management', created_by: null });
    expect(data.status).toBe('draft');
    expect(data.models).toEqual(models);
  });
  it('makes each entry a Needs-review learning without a body, citing its sources by number', () => {
    expect(learnings).toEqual([{ id: 'L101', title: 'One', domain: 'ind', level: 1, format: 'Micro-guide', source: 'Internal academy', hours: 0.1, cpd: 0, due: '',
      why: 'About one. Sources 1, 3 (research.md §2, opened 14 Dec 2026). The body is made in the studios from the bundle "Bundle" only.',
      business_line: 'Triparty Collateral Management', status: 'review', created_by: null, updated_at: '2026-12-14T00:00:00+00:00', content: null, ai_made: false }]);
  });
  it('refuses a passage or entry that cites an unknown source, a repeated URL, or a description without the review flag', () => {
    expect(() => tcmRows({ ...small, passages: [[2, 'x']] }, models)).toThrow(/source 2/);
    expect(() => tcmRows({ ...small, entries: [{ ...small.entries[0], sources: [9] }] }, models)).toThrow(/source 9/);
    expect(() => tcmRows({ ...small, sources: [small.sources[0], { ...small.sources[1], url: 'https://example.org/a' }] }, models)).toThrow(/URL/);
    expect(() => tcmRows({ ...small, bundle: { ...small.bundle, desc: 'Reviewed.' } }, models)).toThrow(/awaiting the owner's review/);
  });
});

describe('buildTcmSql', () => {
  const sql = buildTcmSql(small, models);
  it('is one transaction that starts with the guard', () => {
    expect(sql.indexOf('begin;')).toBeLessThan(sql.indexOf('raise exception'));
    expect(sql.trimEnd().endsWith('commit;')).toBe(true);
  });
  it('refuses to run without the line, or when an id holds another row', () => {
    expect(sql).toContain("not exists (select 1 from public.business_lines where name = 'Triparty Collateral Management')");
    expect(sql).toContain("('L101', 'One')");
    expect(sql).toContain("b.id = 'B101' and b.data ->> 'name' is distinct from 'Bundle'");
  });
  it('upserts both tables and moves both sequences past the highest id', () => {
    expect(sql).toContain('insert into public.learnings select * from jsonb_populate_recordset');
    expect(sql).toContain('insert into public.knowledge_bundles select * from jsonb_populate_recordset');
    expect(sql).toContain("setval('public.learnings_seq'");
    expect(sql).toContain("setval('public.knowledge_bundles_seq'");
  });
});

describe('the generated supabase/instances/clearstream-tcm.sql', () => {
  const sql = readFileSync(new URL('../../supabase/instances/clearstream-tcm.sql', import.meta.url), 'utf8');
  const { bundle, learnings } = tcmRows(TCM, models);

  it('is the build of the data module (regenerate with scripts/tcm-sql.ts)', () => expect(sql).toBe(buildTcmSql(TCM, models)));
  it('holds the eight C.4 entries as briefed, after the copied ids', () => {
    expect(learnings.map((l) => [l.id, l.title, l.format, l.domain, l.level])).toEqual([
      ['L101', 'What triparty repo is, and what the agent does', 'Micro-guide', 'ind', 1],
      ['L102', 'The triparty collateral lifecycle: selection, valuation, substitution', 'E-learning', 'tech', 2],
      ['L103', 'Exposures collateralised through triparty', 'Micro-guide', 'tech', 2],
      ['L104', 'Eurosystem collateral: ECMS and triparty agents', 'Micro-guide', 'reg', 2],
      ['L105', 'SCoRE: the single triparty model for Europe', 'Micro-guide', 'reg', 3],
      ['L106', 'Market infrastructure standards: the PFMI', 'Micro-guide', 'reg', 3],
      ['L107', 'Securities lending collateral in triparty', 'Micro-guide', 'ind', 2],
      ['L108', 'Triparty collateral flash cards', 'Flash cards', 'tech', 1],
    ]);
    expect(TCM.entries.map((e) => e.sources)).toEqual([[1, 3], [1, 3, 8], [1], [4, 5], [4], [6], [3, 10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]);
    expect(learnings.every((l) => l.status === 'review' && l.content === null && !(COPY_LEARNING_IDS as readonly string[]).includes(l.id))).toBe(true);
    expect((COPY_BUNDLE_IDS as readonly string[]).includes(bundle.id)).toBe(false);
  });
  it('is the briefed bundle: name, line, access, topics, one web source per URL, draft and flagged', () => {
    const data = bundle.data as { name: string; desc: string; status: string; topic: string; topics2: string[]; sources: string[][]; chunks: [number, string][] };
    expect([data.name, bundle.business_line, bundle.access, data.status, data.topic, data.topics2]).toEqual(
      ['Triparty collateral management: public sources', 'Triparty Collateral Management', 'all', 'draft', 'cmi.tri', ['cmi.fmi', 'cmi.sfin']]);
    expect(data.desc.startsWith("Public sources · awaiting the owner's review")).toBe(true);
    expect(data.sources.every((s) => s[1] === 'web' && s[5] === 'public')).toBe(true);
    expect(data.chunks.every(([, text]) => / \(Source (10|[1-9]), retrieved 14 Dec 2026\)$/.test(text))).toBe(true);
  });
  it('names no line or stage of the other company', () => {
    const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const name of namesOnlyInOthers(clearstream, [myprofessionalme])) {
      expect(sql, name).not.toMatch(new RegExp('(?<![\\p{L}\\p{N}_])' + escape(name) + '(?![\\p{L}\\p{N}_])', 'iu'));
    }
  });
});

describe('the B101 label', () => {
  const label = 'Made with AI from the listed public sources.';
  it('says in the bundle description that the content was made with AI', () => expect(TCM.bundle.desc).toContain(label));
  it('has a fix file that sets the reviewed description on B101 only', () => {
    const fix = readFileSync(new URL('../../supabase/instances/clearstream-tcm-fix-ai-label.sql', import.meta.url), 'utf8');
    expect(fix.match(/^update /gm)).toHaveLength(1);
    expect(fix).toContain("where id = 'B101'");
    expect(fix).toContain("Public sources · reviewed by the owner.");
    expect(fix).toContain(label);
    expect(fix).toContain("data ->> 'desc' = '" + TCM.bundle.desc.replace(label, '').trimEnd().replaceAll("'", "''") + "'");
  });
});
