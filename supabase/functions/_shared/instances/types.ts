// One company's settings. The app picks one at build time (VITE_INSTANCE); see vite.config.ts.
export type Brand = {
  accent: string; accentHover: string; accentDeep: string; accentText: string; accentMid: string; accentInk: string;
  accent50: string; accent100: string; accent200: string; accent300: string; accent400: string;
  shell: string; shellActive: string; ring: string;
};

// Text the instance words differently. Filled in Task A.4.
export type InstanceCopy = Record<string, string>;

// key, name, reach (people; null while not known)
export type AudienceRow = [key: string, name: string, reach: number | null];

export type Instance = {
  id: string;
  appName: string;
  tagline: string;
  orgPhrase: string;
  lines: readonly string[];
  defaultLine: string;
  stages: readonly string[];
  stageShort: readonly string[];
  stageShare: readonly number[];
  lineReach: Record<string, number | null>;
  industries: AudienceRow[];
  technologies: AudienceRow[];
  // Bundle access 'tl': creators in the bundle's own line. Null when the instance has no such access.
  lineAccess: { key: 'tl'; label: string } | null;
  issuers: readonly string[];
  copy: InstanceCopy;
  brand: Brand;
  font: { family: string; href: string | null };
};
