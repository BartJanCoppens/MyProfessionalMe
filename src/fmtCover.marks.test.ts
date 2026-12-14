// The step dots of a cover: success green only for steps actually seen; the first-step marker of an unseen item keeps the brand colour.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEARN, LEARN_BY, LEARN_META } from './data';
import { parseFormatContent } from './lib/contentStore';
import { SUCCESS } from './styles/tokens/success';
import { harness, person, stubWindow, withProgress } from './test/harness';
import type { Learn } from './types';

vi.mock('#instance', async () => ({ default: (await import('../supabase/functions/_shared/instances/clearstream.ts')).default }));
vi.mock('#instance-seed', async () => ({ seed: (await import('../supabase/functions/_shared/instances/clearstream.seed.ts')).seed }));
vi.mock('./lib/learnerStore', () => ({
  addAmbition: vi.fn(async () => ({})), addInterest: vi.fn(async () => {}), removeAmbition: vi.fn(async () => {}),
  removeInterest: vi.fn(async () => {}), saveProgress: vi.fn(async () => {}), savePrefs: vi.fn(async () => {}), loadLearner: vi.fn(),
}));

const STEPS = [{ label: 'One', text: 'a' }, { label: 'Two', text: 'b' }, { label: 'Three', text: 'c' }];
const row: Learn = ['L980', 'Steps', 'reg', 2, 'Interactive explainer', 'Peer contribution', 0.25, 0, '', ''];
beforeAll(() => { LEARN.push(row); LEARN_BY.L980 = row; LEARN_META.L980 = { line: null, status: 'published', content: parseFormatContent({ kind: 'explainer', style: 'Step-through', depth: 'Overview', steps: STEPS, end: 'Nothing' }) }; });
afterAll(() => { LEARN.splice(LEARN.findIndex((r) => r[0] === 'L980'), 1); delete LEARN_BY.L980; delete LEARN_META.L980; });
beforeEach(() => stubWindow());

const dots = (detail?: { last: boolean }) => {
  const data = withProgress({ L980: 'not-started' });
  if (detail) data.progress.L980.detail = detail;
  return harness({ subject: person({ data, businessLine: 'Triparty Collateral Management', stage: 'Analyst' }), state: { screen: 'detail', detailId: 'L980' } }).vm().libItems.find((i) => i.id === 'L980')!.stepDots!.map((d) => d.bg);
};

describe('cover step dots under the clearstream brand', () => {
  it('an unseen item marks its first step in the brand colour, not the success green', () => {
    expect(dots()).toEqual(['#245ca6', '#fff', '#fff']);
  });
  it('a seen item marks every step in the success green', () => {
    expect(dots({ last: true })).toEqual([SUCCESS.base, SUCCESS.base, SUCCESS.base]);
  });
});
