// @vitest-environment jsdom
/// <reference types="node" />
// The green tag and the success banner are status colours: they read --success-*, not the brand alias, so they stay green under any brand and apart from the blue tag.
import { cleanup, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { Banner, Tag } from '.';
import { SUCCESS } from '../styles/tokens/success';
import { DEFAULT_BRAND } from '../../supabase/functions/_shared/instances/brand.ts';
import clearstream from '../../supabase/functions/_shared/instances/clearstream.ts';

afterEach(cleanup);
const colours = readFileSync('src/styles/tokens/colors.css', 'utf8');
const cssValue = (name: string) => new RegExp('--' + name + ':\\s*([^;]+);').exec(colours)?.[1].trim();

describe('status tones', () => {
  it('the green tag and the success banner use the success tokens', () => {
    render(<><Tag tone="green">g</Tag><Banner tone="success">b</Banner></>);
    expect(screen.getByText('g').style.background).toBe('var(--success-200)');
    expect(screen.getByText('g').style.color).toBe('var(--success-text)');
    expect(screen.getByText('b').closest('div')!.style.background).toBe('var(--success-200)');
    expect(screen.getByText('b').closest('div')!.style.border).toContain('var(--success-300)');
  });
  it('the current instance keeps the same values: its brand tints equal the success tokens', () => {
    expect(DEFAULT_BRAND.accent200).toBe(SUCCESS[200]);
    expect(DEFAULT_BRAND.accent300).toBe(SUCCESS[300]);
    expect(DEFAULT_BRAND.accentText).toBe(SUCCESS.text);
  });
  it('under the Clearstream brand the green tag differs from the blue tag, and is not the brand blue', () => {
    expect(clearstream.brand.accent200).not.toBe(SUCCESS[200]);
    const greenBg = cssValue('success-200'), blueBg = cssValue('tc-blue-bg');
    expect(greenBg).toBeTruthy();
    expect(greenBg).not.toBe(blueBg);
    expect(SUCCESS.text).not.toBe(clearstream.brand.accentText);
  });
});
