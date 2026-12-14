// scripts/check-instance: a database's reference rows must equal the instance file, in order.
import { describe, expect, it } from 'vitest';
import { compareReference } from '../../scripts/check-instance-compare.ts';

const instance = { lines: ['Alpha', 'Beta'], stages: ['One', 'Two', 'Three'] };
const rows = (names: string[]) => names.map((name, position) => ({ name, position }));

describe('compareReference', () => {
  it('passes when lines and stages match in order', () => {
    expect(compareReference(instance, { lines: rows(['Alpha', 'Beta']), stages: rows(['One', 'Two', 'Three']) })).toEqual([]);
  });
  it('names a different order', () => {
    const diff = compareReference(instance, { lines: rows(['Beta', 'Alpha']), stages: rows(['One', 'Two', 'Three']) });
    expect(diff).toEqual(['business_lines: expected Alpha, Beta but found Beta, Alpha']);
  });
  it('names a different name and a missing row', () => {
    const diff = compareReference(instance, { lines: rows(['Alpha', 'Beta']), stages: rows(['One', 'Deux']) });
    expect(diff).toEqual(['career_stages: expected One, Two, Three but found One, Deux']);
  });
  it('sorts rows by position before comparing', () => {
    const shuffled = [{ name: 'Beta', position: 1 }, { name: 'Alpha', position: 0 }];
    expect(compareReference(instance, { lines: shuffled, stages: rows(['One', 'Two', 'Three']) })).toEqual([]);
  });
});
