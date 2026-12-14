import { describe, expect, it } from 'vitest';
import { contrast } from './contrast';
import myprofessionalme from '../../supabase/functions/_shared/instances/myprofessionalme.ts';
import clearstream from '../../supabase/functions/_shared/instances/clearstream.ts';

describe('contrast', () => {
  it('matches the WCAG reference values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrast('#fff', '#000')).toBeCloseTo(21, 5);
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });
  it('does not depend on the order of the colours', () => {
    expect(contrast('#245ca6', '#ffffff')).toBe(contrast('#ffffff', '#245ca6'));
  });
  it.each([['myprofessionalme', myprofessionalme], ['clearstream', clearstream]])('%s: button text stays AA on the hover fill, and the shell marks are 3:1 on the shell', (_id, instance) => {
    const { brand } = instance;
    expect(contrast(brand.accentInk, brand.accentHover), 'ink on hover').toBeGreaterThanOrEqual(4.5);
    expect(contrast(brand.shell, brand.shellMark), 'shell mark on shell').toBeGreaterThanOrEqual(3);
  });
  it('keeps Clearstream text and fills at WCAG AA (4.5)', () => {
    const { brand } = clearstream;
    expect(contrast(brand.accentInk, brand.accent), 'white on accent').toBeGreaterThanOrEqual(4.5);
    expect(contrast(brand.accentText, '#ffffff'), 'accent text on white').toBeGreaterThanOrEqual(4.5);
    expect(contrast('#c9cec5', brand.shell), 'shell text on shell').toBeGreaterThanOrEqual(4.5);
  });
});
