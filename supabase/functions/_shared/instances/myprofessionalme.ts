import type { Instance } from './types.ts';
import { DEFAULT_BRAND } from './brand.ts';

// Today's values of the MyProfessionalMe instance.
const instance: Instance = {
  id: 'myprofessionalme',
  appName: 'MyProfessionalMe',
  tagline: 'Learning & growth',
  orgPhrase: 'a consulting, audit, tax and legal firm',
  lines: ['Consulting', 'Audit', 'Tax & Legal'],
  defaultLine: 'Consulting',
  stages: ['Analyst', 'Consultant', 'Senior consultant', 'Manager', 'Senior manager', 'Director', 'Partner'],
  stageShort: ['Analyst', 'Consultant', 'Senior', 'Manager', 'Sr manager', 'Director', 'Partner'],
  stageShare: [.19, .25, .26, .15, .08, .04, .03],
  lineReach: { 'Consulting': 508, 'Audit': 412, 'Tax & Legal': 366 },
  audienceReach: { 'amb:sust': 47, 'amb:people': 88, 'amb:expert': 59, 'amb:bizdev': 36, 'pro:blue': 121, 'pro:red': 74, 'pro:green': 96, 'pro:yellow': 83 },
  industries: [['ind:energy', 'Energy & utilities', 84], ['ind:health', 'Healthcare', 61], ['ind:whole', 'Wholesale & retail', 97], ['ind:public', 'Public sector', 73]],
  technologies: [['tec:data', 'Data & Azure', 118], ['tec:sap', 'SAP', 64], ['tec:ai', 'Generative AI', 142]],
  lineAccess: { key: 'tl', label: "Creators in the bundle's line" },
  issuers: ['ITAA', 'ACCA', 'IBR-IRE', 'Microsoft', 'Internal academy', 'Other'],
  copy: {
    examLinks: ['ITAA accreditation', 'Azure data engineer', 'None'],
    studioIdeas: {
      podcast: { idea: 'How Pillar Two changes the year-end close', title: 'Pillar Two lands in the close' },
      game: { idea: 'A detective game: spot what is wrong on suspicious invoices, based on the Belgian VAT invoice rules', title: 'Invoice detective' },
      flash: { idea: 'Belgian VAT invoice essentials', title: 'Belgian VAT invoice essentials' },
      elearn: { idea: 'Cross-border services: where VAT is due and how to invoice it', title: 'Cross-border services: where is the VAT due?' },
    },
  },
  brand: DEFAULT_BRAND,
  font: { family: "'IBM Plex Sans', system-ui, sans-serif", href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap' },
};

export default instance;
