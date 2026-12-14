import type { Instance } from './types.ts';

const instance: Instance = {
  id: 'clearstream',
  appName: 'MyProfessionalMe',
  tagline: 'Clearstream · Learning & growth',
  orgPhrase: 'Clearstream, the post-trade services provider of Deutsche Börse Group',
  lines: ['Triparty Collateral Management'],
  defaultLine: 'Triparty Collateral Management',
  stages: ['Analyst', 'Associate', 'Senior associate', 'Associate vice president', 'Vice president', 'Director', 'Managing director'],
  stageShort: ['Analyst', 'Associate', 'Sr associate', 'AVP', 'VP', 'Director', 'MD'],
  stageShare: [.16, .22, .22, .18, .12, .07, .03],
  lineReach: { 'Triparty Collateral Management': null },
  audienceReach: {},
  industries: [['ind:cmi', 'Capital Markets Infrastructure', null]],
  technologies: [],
  lineAccess: null,
  issuers: ['ICMA', 'ISLA', 'Internal academy', 'Microsoft', 'Other'],
  copy: {
    examLinks: ['Azure data engineer', 'None'],
    // Hypothetical examples of how to use each studio: no facts about Clearstream.
    studioIdeas: {
      podcast: { idea: 'How a team hands over a task so nothing gets lost', title: 'A clear handover' },
      game: { idea: 'A detective game: spot what is wrong on suspicious documents', title: 'Document detective' },
      flash: { idea: 'Key terms for a new joiner', title: 'Key terms for a new joiner' },
      elearn: { idea: 'Writing a clear status update for a colleague or client', title: 'Writing a clear status update' },
    },
  },
  brand: {
    // A.5 and D.1 fill Clearstream's colours; these are today's values until then.
    accent: '#86BC25', accentHover: '#78aa1e', accentDeep: '#4c7a10', accentText: '#3f6a0a', accentMid: '#5c8a12', accentInk: '#10180a',
    accent50: '#fbfdf6', accent100: '#f6f9ef', accent200: '#eef7dc', accent300: '#c9e39a', accent400: '#b7d58a',
    shell: '#171a16', shellActive: 'rgba(134,188,37,.14)', ring: '0 0 0 3px rgba(134,188,37,.45)',
  },
  font: { family: "'IBM Plex Sans', system-ui, sans-serif", href: null }, // D.1: Barlow
};

export default instance;
