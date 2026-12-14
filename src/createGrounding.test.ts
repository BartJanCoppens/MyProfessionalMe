import { describe, expect, it } from 'vitest';
import { usableBundles, bundlePicker } from './createGrounding';
import { KB_ACCESS } from './data';
import type { Bundle } from './types';

const bundle = (id: string, access: string, line: string | null): Bundle => ({
  id, name: id, owner: 'o', topic: 't', topics2: [], desc: '', access, fresh: '12', status: 'indexed', updated: '', usedBy: 0,
  tags: [], sugg: [], models: [], sources: [], chunks: [], concepts: [], line,
});

describe('usableBundles with line access', () => {
  const bundles = [bundle('open', 'all', null), bundle('tl-audit', 'tl', 'Audit'), bundle('admin', 'admins', null)];
  it('offers a line-restricted bundle to a creator in the same line', () => {
    expect(usableBundles(bundles, 'Audit').map((b) => b.id)).toEqual(['open', 'tl-audit']);
  });
  it('does not offer it to a creator in another line', () => {
    expect(usableBundles(bundles, 'Tax & Legal').map((b) => b.id)).toEqual(['open']);
  });
  it('does not offer it to a creator without a line, or when the bundle has none', () => {
    expect(usableBundles(bundles, null).map((b) => b.id)).toEqual(['open']);
    expect(usableBundles([bundle('tl-none', 'tl', null)], 'Audit')).toEqual([]);
  });
});

describe('the picker label for line access', () => {
  it('shows the bundle\'s own line', () => {
    const usable = [bundle('tl-audit', 'tl', 'Audit')];
    const v = bundlePicker({ usable, picked: ['tl-audit'], query: '', piece: { title: '', dom: 'tech', line: 'Audit' }, setQuery: () => {}, add: () => {}, remove: () => {}, none: '', popular: '' });
    expect(v.nwKbPicked[0].meta).toBe('Audit');
  });
});

describe('KB_ACCESS', () => {
  it('offers line access as creators in the bundle\'s line', () => {
    expect(KB_ACCESS).toEqual([['all', 'All creators'], ['tl', "Creators in the bundle's line"], ['admins', 'Admins only']]);
  });
});
