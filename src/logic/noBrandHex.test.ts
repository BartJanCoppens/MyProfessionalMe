import { describe, expect, it } from 'vitest';

// The brand green (#86BC25, in any case, and rgba(134,188,37,…) with any spacing) lives only in the token files and the instance files.
// Everything else reads var(--brand-…), var(--success-…) or INSTANCE.brand, so another company's colours reach every screen.
const sources = import.meta.glob(['../**/*.ts', '../**/*.tsx', '../**/*.css', '!../**/*.test.ts', '!../**/*.test.tsx', '!../styles/tokens/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('source code', () => {
  it('has no brand hex outside the tokens and the instance files', () => {
    const hits = Object.entries(sources).filter(([, text]) => /#86bc25|rgba\(\s*134\s*,\s*188\s*,\s*37/i.test(text)).map(([path]) => path);
    expect(hits).toEqual([]);
  });
});
