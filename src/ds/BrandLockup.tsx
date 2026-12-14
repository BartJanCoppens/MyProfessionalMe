import type { CSSProperties } from 'react';

export function BrandMark({ size = 28, style }: { size?: number; style?: CSSProperties }) {
  const g = Math.round(size * 16 / 28);
  return (
    <span style={{ width: size, height: size, borderRadius: Math.round(size * 6 / 28), background: 'var(--tc-green)', display: 'inline-grid', placeItems: 'center', flex: 'none', ...style }}>
      <svg width={g} height={g} viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" style={{ fill: 'none', stroke: 'var(--tc-green-ink)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }} /></svg>
    </span>
  );
}

// The brand block of the sidebar and sign-in: the company logo above the app name, or the brand mark beside it.
// Logo rules (none supplied by the company): clear space of at least its lowercase height (about 0.3 of its height), never under 20 px high, aspect ratio kept.
export function BrandLockup({ logo, logoHeight, appName, tagline, nameColor, taglineColor }: { logo: { src: string; alt: string } | null; logoHeight: number; appName: string; tagline: string; nameColor?: string; taglineColor: string }) {
  const height = Math.max(20, logoHeight);
  const text = (
    <div>
      <div style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.1, color: nameColor }}>{appName}</div>
      <div style={{ fontSize: 11, color: taglineColor, letterSpacing: '.04em', textTransform: 'uppercase' }}>{tagline}</div>
    </div>
  );
  if (!logo) return <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><BrandMark />{text}</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
      <img src={logo.src} alt={logo.alt} style={{ height, width: 'auto', maxWidth: '100%', margin: Math.ceil(height * 0.3) + 'px 0', display: 'block' }} />
      {text}
    </div>
  );
}
