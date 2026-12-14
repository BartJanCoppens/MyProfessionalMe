// @vitest-environment jsdom
// A done mark is a status: under another company's brand it stays the success green and does not follow the accent.
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoverArt } from './screens/Cover';
import type { Cover } from './logic/covers';

vi.mock('#instance', async () => ({ default: (await import('../supabase/functions/_shared/instances/clearstream.ts')).default }));
vi.mock('#instance-seed', async () => ({ seed: (await import('../supabase/functions/_shared/instances/clearstream.seed.ts')).seed }));

afterEach(cleanup);

describe('done marks under the clearstream instance', () => {
  it('the cover tick is success green', () => {
    render(<CoverArt cv={{ kind: 'pod', cvDone: true, cvTag: 'Podcast', cvBg: '#fff', cvFg: '#000', cvLine: '#ccc', cvSub: '#000', cvMeta: '', cvMeta2: '', eq: [] } as unknown as Cover} title="t" avInit="" />);
    expect(screen.getByText('✓').style.background).toBe('var(--success)');
  });
});
