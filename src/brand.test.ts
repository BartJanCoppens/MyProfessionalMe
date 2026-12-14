// @vitest-environment jsdom
/// <reference types="node" />
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { applyBrand, brandVars } from './brand';
import { SUCCESS } from './styles/tokens/success';
import { DEFAULT_BRAND } from '../supabase/functions/_shared/instances/brand.ts';
import clearstream from '../supabase/functions/_shared/instances/clearstream.ts';

const colours = readFileSync('src/styles/tokens/colors.css', 'utf8');
const cssValue = (name: string) => new RegExp('--' + name + ':\\s*([^;]+);').exec(colours)?.[1].trim();

describe('brand', () => {
  beforeEach(() => { document.head.innerHTML = ''; document.documentElement.removeAttribute('style'); });

  it('has a default that equals the --brand-* values of colors.css', () => {
    for (const [name, value] of Object.entries(brandVars(DEFAULT_BRAND))) expect(cssValue(name.slice(2)), name).toBe(value);
  });
  it('has success tokens in colors.css that equal the SUCCESS constants', () => {
    for (const [key, value] of Object.entries(SUCCESS)) expect(cssValue('success' + (key === 'base' ? '' : '-' + key)), key).toBe(value);
  });
  it('sets --brand-accent and --font-sans on the root', () => {
    const root = document.documentElement;
    applyBrand({ ...DEFAULT_BRAND, accent: '#123456' }, { family: 'Barlow, sans-serif', href: null }, root);
    expect(root.style.getPropertyValue('--brand-accent')).toBe('#123456');
    expect(root.style.getPropertyValue('--font-sans')).toBe('Barlow, sans-serif');
  });
  it('adds no link for a null font href, and one link for a href', () => {
    applyBrand(DEFAULT_BRAND, { family: 'x', href: null }, document.documentElement);
    expect(document.head.querySelectorAll('link')).toHaveLength(0);
    applyBrand(DEFAULT_BRAND, { family: 'x', href: 'https://fonts.example/barlow.css' }, document.documentElement);
    expect(document.head.querySelector('link')?.getAttribute('href')).toBe('https://fonts.example/barlow.css');
  });
  it('gives Clearstream the default brand until D.1', () => {
    expect(clearstream.brand).toEqual(DEFAULT_BRAND);
  });
});
