import type { Brand } from '../supabase/functions/_shared/instances/types.ts';
import { INSTANCE } from './instance';

// '--brand-accent-hover' from 'accentHover', '--brand-accent-50' from 'accent50'
const varName = (key: string) => '--brand-' + key.replace(/[A-Z]|\d+/g, (m) => '-' + m.toLowerCase());

export const brandVars = (brand: Brand): Record<string, string> => Object.fromEntries(Object.entries(brand).map(([key, value]) => [varName(key), value]));

// Sets the instance's colours, font and (when it has them) corner radii on the root before the first render, and links the font file when the instance has one.
export function applyBrand(brand: Brand, font: { family: string; href: string | null }, root: HTMLElement, radius?: { md: string; lg: string }): void {
  for (const [name, value] of Object.entries(brandVars(brand))) root.style.setProperty(name, value);
  root.style.setProperty('--font-sans', font.family);
  if (radius) { root.style.setProperty('--radius-md', radius.md); root.style.setProperty('--radius-lg', radius.lg); }
  if (!font.href) return;
  const link = root.ownerDocument.createElement('link');
  link.rel = 'stylesheet';
  link.href = font.href;
  root.ownerDocument.head.appendChild(link);
}

// The instance's accent at an opacity, for canvas, SVG and generated colour ramps that cannot use a CSS variable.
export function accentAlpha(alpha: number): string { return hexAlpha(INSTANCE.brand.accent, alpha); }

// Any #rrggbb at an opacity, for the same places.
export function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${alpha})`;
}
