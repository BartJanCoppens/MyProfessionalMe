// One company's settings. The app picks one at build time (VITE_INSTANCE); see vite.config.ts.
export type Brand = {
  accent: string; accentHover: string; accentDeep: string; accentText: string; accentMid: string; accentInk: string;
  accent50: string; accent100: string; accent200: string; accent300: string; accent400: string;
  shell: string; shellActive: string; ring: string;
};

// Text the instance words differently: the choices and example ideas of the studios that name a company's own exams and topics.
export type InstanceCopy = {
  // The "link to a trajectory exam" choices of the flash card and exam studio.
  examLinks: readonly string[];
  // The example idea and title of the studios whose example names a topic of one company (by studio id).
  studioIdeas: Record<'podcast' | 'game' | 'flash' | 'elearn', { idea: string; title: string }>;
};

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
  // People per ambition and profile audience (keyed by audience key); a key left out is not known.
  audienceReach: Record<string, number | null>;
  industries: AudienceRow[];
  technologies: AudienceRow[];
  // Bundle access 'tl': creators in the bundle's own line. Null when the instance has no such access.
  lineAccess: { key: 'tl'; label: string } | null;
  issuers: readonly string[];
  copy: InstanceCopy;
  brand: Brand;
  font: { family: string; href: string | null };
  // Corner radii for the --radius-md and --radius-lg tokens; left out, the token files' values stay.
  radius?: { md: string; lg: string };
};
