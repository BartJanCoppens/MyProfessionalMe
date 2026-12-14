// data.ts and config.ts read the instance at import time; load them fresh under clearstream and see what they hold.
import { describe, expect, it } from 'vitest';
import { importUnderInstance } from './test/instanceEnv';

const LINE = 'Triparty Collateral Management';

describe('data.ts under the clearstream instance', () => {
  it('holds the instance lines, stages and audiences, and no first-company seed', async () => {
    const d = await importUnderInstance('clearstream', () => import('./data'));
    expect(d.BLS).toEqual([LINE]);
    expect(d.STAGES).toHaveLength(7);
    expect(d.STAGES[1]).toBe('Associate');
    expect(d.AUDS.bl).toEqual([[LINE, LINE, null]]);
    expect(d.AUDS.ind).toEqual([['ind:cmi', 'Capital Markets Infrastructure', null]]);
    expect(d.MAPS0).toEqual({ [LINE]: [] });
    expect(d.AUD_MAPS0['ind:cmi']).toEqual([]);
    expect(d.SIGNALS).toEqual([]);
  });
  it('has no line-access entry in KB_ACCESS', async () => {
    const d = await importUnderInstance('clearstream', () => import('./data'));
    expect(d.KB_ACCESS.map((a) => a[0])).toEqual(['all', 'admins']);
  });
  it('readConfig falls back to the instance line', async () => {
    const c = await importUnderInstance('clearstream', () => import('./config'));
    expect(c.readConfig('?bl=Audit').businessLine).toBe(LINE);
  });
});
