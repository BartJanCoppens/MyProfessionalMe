// The colours both companies use until a company has its own (Clearstream's arrive in D.1). Mirrors the --brand-* values in src/styles/tokens/colors.css; src/brand.test.ts checks they agree.
import type { Brand } from './types.ts';

export const DEFAULT_BRAND: Brand = {
  accent: '#86BC25', accentHover: '#78aa1e', accentDeep: '#4c7a10', accentText: '#3f6a0a', accentMid: '#5c8a12', accentInk: '#10180a',
  accent50: '#fbfdf6', accent100: '#f6f9ef', accent200: '#eef7dc', accent300: '#c9e39a', accent400: '#b7d58a',
  shell: '#171a16', shellActive: 'rgba(134,188,37,.14)', ring: '0 0 0 3px rgba(134,188,37,.45)', shellMark: '#86BC25',
};
