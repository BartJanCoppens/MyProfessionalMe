import type { Instance } from './types.ts';
import type { Brand } from './types.ts';

// From https://www.clearstream.com/ (14 Dec 2026, research.md section 1): accent, accentDeep, accentText, accentInk, shell, and shellMark (the site's cyan #00a5c0, which reads on the dark shell).
// accentHover is accentDeep, not the site's cyan: white text on #00a5c0 is 2.94:1, below WCAG AA (D.1 fix round 1).
// Derived, not from the source: accent50 to accent400 (#245ca6 mixed with white at 96, 92, 86, 56 and 40 %), accentMid (halfway between accent and accentDeep),
// shellActive and ring (the accent at .18 and .45). The secondary purple and magenta (#564294, #ba408f) are left unused.
const CLEARSTREAM_BRAND: Brand = {
  accent: '#245ca6', accentHover: '#1d4a85', accentDeep: '#1d4a85', accentText: '#1d4a85', accentMid: '#215396', accentInk: '#ffffff',
  accent50: '#f6f8fb', accent100: '#edf2f8', accent200: '#e0e8f3', accent300: '#9fb7d8', accent400: '#7c9dca',
  shell: '#111111', shellActive: 'rgba(36,92,166,.18)', ring: '0 0 0 3px rgba(36,92,166,.45)', shellMark: '#00a5c0',
};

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
    examLinks: ['None'],
    // Hypothetical examples of how to use each studio: no facts about Clearstream.
    studioIdeas: {
      podcast: { idea: 'How a team hands over a task so nothing gets lost', title: 'A clear handover' },
      game: { idea: 'A detective game: spot what is wrong on suspicious documents', title: 'Document detective' },
      flash: { idea: 'Key terms for a new joiner', title: 'Key terms for a new joiner' },
      elearn: { idea: 'Writing a clear status update for a colleague or client', title: 'Writing a clear status update' },
    },
  },
  starters: {
    swatchNames: ['Brand blue', 'Navy'],
    studioRows: {
      podcast: [['Chapter 1 · 0:00', 'Your topic'], ['Host', 'Your opening question'], ['Guest', 'Your answer']],
      game: [['Concept', 'Your topic', 'Win: your winning condition'], ['Round 1', 'Your first scene', 'Your first answer']],
      flash: [['Card', 'Your term', 'Your definition'], ['Card', 'Your second term', 'Your second definition']],
      elearn: [['Lesson 1', 'Your topic', 'One sentence on what it covers'], ['Lesson 2', 'Your second topic', 'One sentence on what it covers']],
    },
    growthPrompts: ['Where could I be in five years?', 'What do my evaluations say?'],
    copilotPrompts: ['Where does a learning arrive twice?'],
    copilotExample: '“people at one stage” or “a learning you want to add”',
  },
  brand: CLEARSTREAM_BRAND,
  // Barlow is an open font (SIL OFL) that stands in for Clearstream's licensed DIN Pro; it loads from Google Fonts by URL and no font file is kept here.
  // Owner-supplied artwork (permission confirmed 14 Dec 2026), unmodified.
  logo: { src: '/instances/clearstream/clearstream-dbg.png', alt: 'Clearstream, Deutsche Börse Group' },
  font: { family: "'Barlow', 'Helvetica Neue', Arial, sans-serif", href: 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&display=swap' },
  // Clearstream's cards and images round at 15 px and its small controls at about 10 px.
  radius: { md: '10px', lg: '15px' },
};

export default instance;
