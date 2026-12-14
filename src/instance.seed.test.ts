// What each instance's seed holds. Clearstream's holds neutral values only (no invented learnings, people or facts); the content arrives from the database.
import { describe, expect, it } from 'vitest';
import { seed as mpm } from '../supabase/functions/_shared/instances/myprofessionalme.seed';
import { seed as clearstream } from '../supabase/functions/_shared/instances/clearstream.seed';
import { importUnderInstance } from './test/instanceEnv';

describe('the clearstream seed', () => {
  it('holds no example catalogue, mappings, signals, media, bundles or import results', () => {
    expect(clearstream.learn).toEqual([]);
    expect(clearstream.signals).toEqual([]);
    expect(clearstream.importResults).toEqual([]);
    expect(clearstream.media).toEqual({});
    expect(clearstream.publication).toEqual({});
    expect(clearstream.bundles(() => [])).toEqual([]);
    expect(Object.values(clearstream.lineMaps).flat()).toEqual([]);
    expect(Object.values(clearstream.audienceMaps).flat()).toEqual([]);
  });
  it('holds no scripted copilot example (they name the first company\'s learnings and facts)', () => expect(clearstream.copilotScripts).toEqual([]));
  it('holds no scripted growth-chat example', () => expect(clearstream.chatScripts).toEqual([]));
  it('names none of the first company\'s lines, stages or bodies', () => {
    const text = JSON.stringify({ ...clearstream, bundles: clearstream.bundles(() => []) });
    ['Consulting', 'Tax & Legal', 'Audit', 'Consultant', 'Partner', 'ITAA', 'ACCA', 'IBR', 'Belgian', 'Delcroix'].forEach((w) => expect(text).not.toContain(w));
  });
  it('has the CMI topic group and its three topics', () => {
    expect(clearstream.topicGroups).toEqual([['cmi', 'Capital markets infrastructure', [['cmi.tri', 'Triparty collateral management'], ['cmi.fmi', 'Financial market infrastructure'], ['cmi.sfin', 'Securities financing']]]]);
  });
  it('drops the programme built on professional bodies and keeps the shared ones', () => {
    expect(clearstream.programs.map((p) => p[0])).toEqual(['Internal academy', 'Coursera / edX', 'Microsoft Learn', 'Books · O’Reilly, Perlego', 'Mentoring / coaching']);
  });
});

describe('the myprofessionalme seed', () => {
  it('keeps the consulting and tax topic groups', () => expect(mpm.topicGroups.map((g) => g[0])).toEqual(['cons', 'tax', 'ind']));
  it('keeps the three scripted copilot examples, in order', () => expect(mpm.copilotScripts.map((c) => c[0].source)).toEqual(['business dev|bizdev|sell', 'energy', 'public|lighter|light']));
  it('keeps the scripted energy answer of the growth chat', () => expect(mpm.chatScripts.map((c) => c[0].source)).toEqual(['energy']));
  it('keeps its catalogue', () => expect(mpm.learn.length).toBe(57));
});

describe('data.ts under clearstream', () => {
  it('has the cmi group first, then the groups both instances share, and no tax, consulting or industry topic', async () => {
    const d = await importUnderInstance('clearstream', () => import('./data'));
    expect(d.TOPICS.map((g) => g[0])).toEqual(['cmi', 'tec', 'ppl']);
    expect(Object.keys(d.TOPIC_BY).filter((k) => /^(tax|cons|ind)\./.test(k))).toEqual([]);
    expect(d.LEARN).toEqual([]);
    expect(d.PROGRAMS.map((p) => p[0])).not.toContain('Professional bodies');
    expect(d.MAPS0).toEqual({ 'Triparty Collateral Management': [] });
  });
});

describe('the reach of ambition and profile audiences', () => {
  it('is today\'s numbers in the default instance and not known in clearstream', async () => {
    const m = await importUnderInstance('myprofessionalme', () => import('./data'));
    expect(m.AUDS.amb.map((a) => a[2])).toEqual([47, 88, 59, 36]);
    expect(m.AUDS.pro.map((a) => a[2])).toEqual([121, 74, 96, 83]);
    const c = await importUnderInstance('clearstream', () => import('./data'));
    expect([...c.AUDS.amb, ...c.AUDS.pro].map((a) => a[2])).toEqual(Array(8).fill(null));
  });
});

describe('data.ts under the default instance', () => {
  it('keeps the topic groups in the order they had', async () => {
    const d = await importUnderInstance('myprofessionalme', () => import('./data'));
    expect(d.TOPICS.map((g) => g[0])).toEqual(['cons', 'tax', 'ind', 'tec', 'ppl']);
  });
});
