// The Clearstream seed: neutral values only. No example learnings, people or facts: the catalogue, mappings and bundles come from the database
// (Phase C writes the cited content). The design's example catalogue lives in myprofessionalme.seed.ts and never reaches this build.
import type { InstanceSeed } from '../../../../src/instanceSeed';

export const seed: InstanceSeed = {
  learn: [],
  lineMaps: {},
  audienceMaps: {},
  outcomes: {},
  signals: [],
  // Ambition words that point to a domain; only the ones that name no company's topic.
  keywords: [['sustain', 'Sustainability', 'reg'], ['data', 'Data analysis', 'tec'], ['coach', 'Coaching others', 'lead'], ['lead', 'Leading teams', 'lead'], ['abroad', 'Working abroad', 'pers'], ['writ', 'Writing', 'pers'], ['negoti', 'Negotiation', 'prof'], ['sell', 'Business development', 'prof']],
  importResults: [],
  media: {},
  publication: {},
  topicGroups: [['cmi', 'Capital markets infrastructure', [['cmi.tri', 'Triparty collateral management'], ['cmi.fmi', 'Financial market infrastructure'], ['cmi.sfin', 'Securities financing']]]],
  // The programmes that name no professional body. Nothing is connected yet, so none claims a sync.
  programs: [['Internal academy', 'manual', '#a0a69d'], ['Coursera / edX', 'manual', '#a0a69d'], ['Microsoft Learn', 'manual', '#a0a69d'], ['Books · O’Reilly, Perlego', 'manual', '#a0a69d'], ['Mentoring / coaching', 'manual', '#a0a69d']],
  programOf: { 'Internal academy': 'Internal academy', Coursera: 'Coursera / edX', edX: 'Coursera / edX', 'Microsoft Learn': 'Microsoft Learn', 'O’Reilly': 'Books · O’Reilly, Perlego', Perlego: 'Books · O’Reilly, Perlego', Coaching: 'Mentoring / coaching' },
  bundles: () => [],
  copilotScripts: [],
  chatScripts: [],
};
