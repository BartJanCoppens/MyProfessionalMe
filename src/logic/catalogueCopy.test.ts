import { describe, expect, it } from 'vitest';
import clearstream from '../../supabase/functions/_shared/instances/clearstream.ts';
import myprofessionalme from '../../supabase/functions/_shared/instances/myprofessionalme.ts';
import { CLIENT_WORDS } from '../data';
import { buildCopyRules, classifyBundle, classifyCatalogue, classifyLearning, type BundleRow, type LearningRow } from './catalogueCopy';

const rules = buildCopyRules(myprofessionalme, clearstream, CLIENT_WORDS);
const learning = (over: Partial<LearningRow>): LearningRow => ({
  id: 'L0', title: 'A title', domain: 'pers', level: 2, format: 'E-learning', source: 'Internal academy', why: '',
  business_line: null, status: 'published', content: null, ...over,
});
const bundle = (over: Partial<BundleRow>): BundleRow => ({
  id: 'B0', business_line: null, access: 'all',
  data: { name: 'Writing standards', owner: 'Learning team', topic: 'ppl.fac', topics2: [], desc: 'How we write.', tags: [], sources: [['Style guide', 'upload', '1 MB', 10, '1 Oct', 'internal']], chunks: [], concepts: [] },
  ...over,
});

describe('classifyLearning', () => {
  it('excludes Pillar Two for the matched phrase', () => {
    const r = classifyLearning(learning({ id: 'L44', title: 'Pillar Two in 90 seconds', domain: 'reg', format: 'Reel', source: 'Tax & Legal academy' }), rules);
    expect(r.list).toBe('exclude');
    expect(r.reason).toContain('Pillar Two');
  });
  it('copies a plain personal-growth learning', () => {
    expect(classifyLearning(learning({ id: 'L7', title: 'Feedback that lands', format: 'Game' }), rules).list).toBe('copy');
  });
  it('does not match VAT inside Avatar; an Avatar learning goes to review', () => {
    const r = classifyLearning(learning({ id: 'L39', title: 'Giving hard feedback to a junior', domain: 'lead', format: 'Avatar', source: 'Avatar studio' }), rules);
    expect(r.list).toBe('review');
    expect(r.reason).toMatch(/Avatar/);
  });
  it('excludes a learning owned by a business line, a draft and a technical domain', () => {
    expect(classifyLearning(learning({ business_line: 'Consulting' }), rules).list).toBe('exclude');
    expect(classifyLearning(learning({ status: 'draft' }), rules).list).toBe('exclude');
    expect(classifyLearning(learning({ domain: 'tec' }), rules).list).toBe('exclude');
  });
  it('excludes whole words only: consult* in any case, client names, stage names', () => {
    expect(classifyLearning(learning({ title: 'Working with Consultants' }), rules).list).toBe('exclude');
    expect(classifyLearning(learning({ why: 'Recorded with Brabant Energy' }), rules).list).toBe('exclude');
    expect(classifyLearning(learning({ why: 'Mandatory before Manager' }), rules).list).toBe('exclude');
    expect(classifyLearning(learning({ why: 'Managing up and Manager-level' }), rules).reason).toContain('Manager');
    expect(classifyLearning(learning({ why: 'Managing your time' }), rules).list).toBe('copy');
  });
  it('names a word once when a line name and consult* both match', () => {
    expect(classifyLearning(learning({ why: 'Consulting seniors' }), rules).reason).toBe('text matches "Consulting"');
  });
  it('reads the content text too', () => {
    expect(classifyLearning(learning({ content: { cards: [['ITAA exam', 'x']] } }), rules).list).toBe('exclude');
  });
  it('sends a learning whose content names a media path to review', () => {
    const r = classifyLearning(learning({ content: { audio: 'media/L43.mp3' } }), rules);
    expect(r.list).toBe('review');
    expect(r.reason).toMatch(/media/);
  });
  it('sends a technology or industry name to review, not copy', () => {
    expect(classifyLearning(learning({ why: 'Most programmes land on Azure' }), rules).list).toBe('review');
  });
});

describe('classifyBundle', () => {
  it('copies a firm-wide, open bundle with no dropped topic', () => {
    expect(classifyBundle(bundle({ data: { ...bundle({}).data, topic: 'cmi.tri' } }), rules).list).toBe('copy');
    expect(classifyBundle(bundle({}), rules).list).toBe('copy');
  });
  it('excludes a line-access bundle, an owned bundle, a client source and dropped topic groups', () => {
    expect(classifyBundle(bundle({ access: 'tl' }), rules).list).toBe('exclude');
    expect(classifyBundle(bundle({ business_line: 'Consulting' }), rules).list).toBe('exclude');
    expect(classifyBundle(bundle({ data: { ...bundle({}).data, sources: [['Files', 'sharepoint', '1', 0, '1 Oct', 'client']] } }), rules).list).toBe('exclude');
    expect(classifyBundle(bundle({ data: { ...bundle({}).data, topic: 'tax.legal' } }), rules).list).toBe('exclude');
    expect(classifyBundle(bundle({ data: { ...bundle({}).data, topics2: ['cons.cost'] } }), rules).list).toBe('exclude');
  });
  it('sends an industry topic to review', () => {
    expect(classifyBundle(bundle({ data: { ...bundle({}).data, topic: 'ind.energy' } }), rules).list).toBe('review');
  });
  it('sends an industry topic to review', () => {
    expect(classifyBundle(bundle({ data: { ...bundle({}).data, topic: 'ind.energy' } }), rules).list).toBe('review');
  });
  it('excludes bundle text that matches the exclusion list', () => {
    expect(classifyBundle(bundle({ data: { ...bundle({}).data, owner: 'Consulting learning team' } }), rules).list).toBe('exclude');
  });
});

describe('classifyCatalogue', () => {
  it('carries no created_by and keeps only the listed fields', () => {
    const row = { ...learning({ id: 'L7', title: 'Feedback that lands' }), created_by: 'user-uuid-1' } as LearningRow;
    const out = classifyCatalogue([row], [{ ...bundle({ id: 'B9' }), created_by: 'user-uuid-2' } as BundleRow], rules);
    expect(JSON.stringify(out)).not.toMatch(/created_by|user-uuid/);
    expect(out.copy.map((e) => e.id)).toEqual(['L7', 'B9']);
    expect(Object.keys(out.copy[0]).sort()).toEqual(['domain', 'format', 'id', 'kind', 'level', 'title']);
  });
});
