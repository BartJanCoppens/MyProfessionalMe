import type { Instance } from './types.ts';
import { DEFAULT_BRAND } from './brand.ts';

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
  brand: DEFAULT_BRAND, // D.1: Clearstream colours
  font: { family: "'IBM Plex Sans', system-ui, sans-serif", href: null }, // D.1: Barlow
};

export default instance;
