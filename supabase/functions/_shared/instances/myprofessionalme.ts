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
  starters: {
    swatchNames: ['Green', 'Moss'],
    studioRows: {
      podcast: [['Chapter 1 · 0:00', 'Why Pillar Two lands in the close, not only in tax'], ['Host', 'Most finance teams think this is a tax problem. Why is it a close problem?'], ['Guest', 'Half of the data sits in consolidation, the other half in local ledgers nobody maps.'],
     ['Chapter 2 · 0:30', 'Three things to fix before the first filing'], ['Host', 'What should a team fix first?'], ['Guest', 'Entity data, deferred taxes and a sign-off owner. In that order.']],
      game: [['Concept', 'You audit a supplier suspected of a fake-invoice scheme. Every invoice hides one flaw.', 'Win: find four flaws before the supplier’s manager leaves'], ['Round 1', 'Invoice 2026-031 shows the supplier’s name and address, but no VAT number.', 'Supplier VAT number missing'], ['Round 2', 'Invoice 2026-032 carries the delivery date but no invoice date.', 'Invoice date missing'], ['Round 3', 'Two invoices carry the same number, 2026-033.', 'Invoice number not unique'], ['Round 4', 'A book is invoiced at 21 % VAT.', 'Wrong rate: books are taxed at 6 %']],
      flash: [['Card', 'Standard Belgian VAT rate', '21 %'], ['Card', 'Reduced Belgian VAT rates', '6 % and 12 %'], ['Card', 'VAT rate on books in Belgium', '6 %'], ['Card', 'Must a Belgian B2B invoice show the supplier’s VAT number?', 'Yes'], ['Card', 'Since when is structured e-invoicing mandatory for Belgian B2B?', '1 January 2026'], ['Card', 'Network used for Belgian e-invoices', 'Peppol']],
      elearn: [['Lesson 1', 'Where is a service taxed?', 'The general B2B and B2C rules, and the main exceptions'], ['Lesson 2', 'Reverse charge on the invoice', 'What the invoice must say and who pays the VAT'], ['Lesson 3', 'Reporting it', 'The intra-Community listing and how to file it']],
    },
    growthPrompts: ['Where could I be in five years?', 'I enjoyed the energy client most', 'What do my evaluations say?'],
    copilotPrompts: ['What do Energy seniors still miss?', 'Where does a learning arrive twice?', 'Draft a path for the Business developer ambition'],
    copilotExample: '“Energy & utilities seniors” or “people with a people-leader ambition”',
  },
  brand: DEFAULT_BRAND,
  logo: null,
  font: { family: "'IBM Plex Sans', system-ui, sans-serif", href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap' },
};

export default instance;
