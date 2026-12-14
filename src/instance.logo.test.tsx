// @vitest-environment jsdom
// The company logo: shown unmodified beside the app name when the instance has one; without one the mark stays.
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrandLockup } from './ds';
import { contrast } from './logic/contrast';
import { SignInScreen } from './screens/SignIn';
import clearstream from '../supabase/functions/_shared/instances/clearstream.ts';

vi.mock('#instance', async () => ({ default: (await import('../supabase/functions/_shared/instances/clearstream.ts')).default }));
vi.mock('#instance-seed', async () => ({ seed: (await import('../supabase/functions/_shared/instances/clearstream.seed.ts')).seed }));

afterEach(cleanup);

const text = { appName: 'MyProfessionalMe', tagline: 'Tagline', nameColor: '#fff', taglineColor: '#999' };
const logo = clearstream.logo!;

describe('BrandLockup', () => {
  it('without a logo it shows the brand mark and no image', () => {
    const { container } = render(<BrandLockup logo={null} logoHeight={24} {...text} />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('MyProfessionalMe')).toBeTruthy();
  });

  it('with a logo it shows the image with its alt, the app name and the tagline', () => {
    const { container } = render(<BrandLockup logo={logo} logoHeight={24} {...text} />);
    const img = screen.getByRole('img', { name: 'Clearstream, Deutsche Börse Group' }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/instances/clearstream/clearstream-dbg.png');
    expect(img.style.width).toBe('auto');
    expect(img.style.height).toBe('24px');
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByText('MyProfessionalMe')).toBeTruthy();
    expect(screen.getByText('Tagline')).toBeTruthy();
  });

  it('never renders the logo below 20 px high', () => {
    render(<BrandLockup logo={logo} logoHeight={12} {...text} />);
    expect((screen.getByRole('img') as HTMLImageElement).style.height).toBe('20px');
  });
});

describe('instances', () => {
  it('clearstream has a logo', () => {
    expect(logo.src).toBe('/instances/clearstream/clearstream-dbg.png');
  });

  it('the sign-in screen shows the logo', () => {
    render(<SignInScreen />);
    expect(screen.getByRole('img', { name: 'Clearstream, Deutsche Börse Group' })).toBeTruthy();
  });

  // The artwork's grey (#868d8f, sampled from the file) and teal (#00a2b2) on the dark shell: 3:1 is the WCAG minimum for a graphic.
  it('the logo grey and teal reach 3:1 on the dark shell', () => {
    for (const ink of ['#868d8f', '#00a2b2']) for (const shell of [clearstream.brand.shell, '#171a16']) expect(contrast(ink, shell)).toBeGreaterThanOrEqual(3);
  });
});
