import type { Instance } from './types.ts';

const instance: Instance = {
  id: 'clearstream',
  appName: 'MyProfessionalMe',
  tagline: 'Clearstream · Learning & growth',
  orgPhrase: 'a triparty collateral management business', // A.4
  lines: ['Triparty Collateral Management'],
  defaultLine: 'Triparty Collateral Management',
  stages: ['Analyst', 'Associate', 'Senior associate', 'Associate vice president', 'Vice president', 'Director', 'Managing director'],
  stageShort: ['Analyst', 'Associate', 'Sr associate', 'AVP', 'VP', 'Director', 'MD'],
  stageShare: [.16, .22, .22, .18, .12, .07, .03],
  lineReach: { 'Triparty Collateral Management': null },
  industries: [['ind:cmi', 'Capital Markets Infrastructure', null]],
  technologies: [],
  lineAccess: null,
  issuers: ['ICMA', 'ISLA', 'Internal academy', 'Microsoft', 'Other'],
  copy: {}, // A.4
  brand: {
    // A.5 and D.1 fill Clearstream's colours; these are today's values until then.
    accent: '#86BC25', accentHover: '#78aa1e', accentDeep: '#4c7a10', accentText: '#3f6a0a', accentMid: '#5c8a12', accentInk: '#10180a',
    accent50: '#fbfdf6', accent100: '#f6f9ef', accent200: '#eef7dc', accent300: '#c9e39a', accent400: '#b7d58a',
    shell: '#171a16', shellActive: 'rgba(134,188,37,.14)', ring: '0 0 0 3px rgba(134,188,37,.45)',
  },
  font: { family: "'IBM Plex Sans', system-ui, sans-serif", href: null }, // D.1: Barlow
};

export default instance;
