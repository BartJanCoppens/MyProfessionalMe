import { describe, expect, it } from 'vitest';

// The brand green (#86BC25, in any case, and rgba(134,188,37,…) with any spacing) lives only in the token files and the instance files.
// Everything else reads var(--brand-…), var(--success-…) or INSTANCE.brand, so another company's colours reach every screen.
const sources = import.meta.glob(['../**/*.ts', '../**/*.tsx', '../**/*.css', '!../**/*.test.ts', '!../**/*.test.tsx', '!../styles/tokens/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('source code', () => {
  it('has no brand hex outside the tokens and the instance files', () => {
    const hits = Object.entries(sources).filter(([, text]) => /#86bc25|rgba\(\s*134\s*,\s*188\s*,\s*37/i.test(text)).map(([path]) => path);
    expect(hits).toEqual([]);
  });
  // The brand-derived shades of the first company's green. They are read from the brand (or from the success tokens where they mean done or ok), never typed in.
  it('has no brand-derived green shade outside the tokens and the instance files', () => {
    const shades = /#4c7a10|#3f6a0a|#c9e39a|#fbfdf6|#f6f9ef|#eef7dc|#b7d58a|rgba\(\s*76\s*,\s*122\s*,\s*16/i;
    const hits = Object.entries(sources).filter(([, text]) => shades.test(text)).map(([path]) => path);
    expect(hits).toEqual([]);
  });
  it('has no hard-coded font family or font import outside the tokens and the instance files', () => {
    const hits = Object.entries(sources).filter(([path, text]) => !path.includes('/horizon/') && /IBM Plex/i.test(text)).map(([path]) => path);
    expect(hits).toEqual([]);
  });
});
