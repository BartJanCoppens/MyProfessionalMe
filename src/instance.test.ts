import { describe, expect, it } from 'vitest';
import { INSTANCE } from './instance';
import mpm from '../supabase/functions/_shared/instances/myprofessionalme';
import clearstream from '../supabase/functions/_shared/instances/clearstream';
import type { Instance } from '../supabase/functions/_shared/instances/types';

const both: [string, Instance][] = [['myprofessionalme', mpm], ['clearstream', clearstream]];
const names = (i: Instance) => [...i.lines, ...i.stages];
const unshared = (a: Instance, b: Instance) => names(a).filter((n) => !names(b).includes(n));

describe.each(both)('instance %s', (id, i) => {
  it('has its id', () => expect(i.id).toBe(id));
  it('has unique lines and a default line among them', () => {
    expect(i.lines.length).toBeGreaterThan(0);
    expect(new Set(i.lines).size).toBe(i.lines.length);
    expect(i.lines).toContain(i.defaultLine);
  });
  it('has aligned stage arrays whose shares sum to 1', () => {
    expect(i.stageShort).toHaveLength(i.stages.length);
    expect(i.stageShare).toHaveLength(i.stages.length);
    expect(i.stageShare.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });
  it('has industry keys of the form ind:name', () => {
    i.industries.forEach(([key]) => expect(key).toMatch(/^ind:[a-z]+$/));
  });
});

describe('myprofessionalme', () => {
  it('keeps its three lines (Audit, never Advisory)', () => expect(mpm.lines).toEqual(['Consulting', 'Audit', 'Tax & Legal']));
  it('keeps its seven stages, Partner last', () => {
    expect(mpm.stages).toEqual(['Analyst', 'Consultant', 'Senior consultant', 'Manager', 'Senior manager', 'Director', 'Partner']);
  });
  it('offers the line-restricted access as creators in the bundle\'s own line', () => {
    expect(mpm.lineAccess).toEqual({ key: 'tl', label: "Creators in the bundle's line" });
  });
});

describe('clearstream', () => {
  it('has the one line and the confirmed ladder', () => {
    expect(clearstream.lines).toEqual(['Triparty Collateral Management']);
    expect(clearstream.stages).toEqual(['Analyst', 'Associate', 'Senior associate', 'Associate vice president', 'Vice president', 'Director', 'Managing director']);
    expect(clearstream.stageShare).toEqual([.16, .22, .22, .18, .12, .07, .03]);
  });
  it('has no technology audiences, no reach and no line access', () => {
    expect(clearstream.technologies).toEqual([]);
    expect(clearstream.industries).toEqual([['ind:cmi', 'Capital Markets Infrastructure', null]]);
    expect(Object.values(clearstream.lineReach).every((r) => r === null)).toBe(true);
    expect(clearstream.lineAccess).toBeNull();
  });
  it('names none of the other instance\'s unshared lines and stages, and the reverse', () => {
    const text = (i: Instance) => JSON.stringify(i);
    unshared(mpm, clearstream).forEach((n) => expect(text(clearstream)).not.toContain(n));
    unshared(clearstream, mpm).forEach((n) => expect(text(mpm)).not.toContain(n));
  });
});

describe('the copy of each instance', () => {
  it('myprofessionalme: every field equals the literal it replaced', () => {
    expect({ appName: mpm.appName, tagline: mpm.tagline, orgPhrase: mpm.orgPhrase, copy: mpm.copy }).toEqual({
      appName: 'MyProfessionalMe', tagline: 'Learning & growth', orgPhrase: 'a consulting, audit, tax and legal firm',
      copy: {
        examLinks: ['ITAA accreditation', 'Azure data engineer', 'None'],
        studioIdeas: {
          podcast: { idea: 'How Pillar Two changes the year-end close', title: 'Pillar Two lands in the close' },
          game: { idea: 'A detective game: spot what is wrong on suspicious invoices, based on the Belgian VAT invoice rules', title: 'Invoice detective' },
          flash: { idea: 'Belgian VAT invoice essentials', title: 'Belgian VAT invoice essentials' },
          elearn: { idea: 'Cross-border services: where VAT is due and how to invoice it', title: 'Cross-border services: where is the VAT due?' },
        },
      },
    });
  });
  it('clearstream: its own phrase, no tax wording', () => {
    expect(clearstream.orgPhrase).toBe('Clearstream, the post-trade services provider of Deutsche Börse Group');
    expect(clearstream.appName).toBe('MyProfessionalMe');
    expect(JSON.stringify(clearstream.copy)).not.toMatch(/ITAA|VAT|Belgian|Pillar|IBR/);
    expect(Object.keys(clearstream.copy.studioIdeas).sort()).toEqual(Object.keys(mpm.copy.studioIdeas).sort());
  });
});

describe('INSTANCE', () => {
  it('is myprofessionalme in the test run', () => expect(INSTANCE.id).toBe('myprofessionalme'));
});
