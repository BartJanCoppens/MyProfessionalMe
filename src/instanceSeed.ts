// The design seed of one instance: the example catalogue, mappings, bundles and the like. Each instance has its own file
// (supabase/functions/_shared/instances/<id>.seed.ts), chosen at build time through the `#instance-seed` alias, so a build holds one company's names only.
import type { Bundle, Learn, Mapping, Media, Op, Proposal, RagModel, Signal } from './types';

export type InstanceSeed = {
  learn: Learn[];
  lineMaps: Record<string, Mapping[]>;
  audienceMaps: Record<string, Mapping[]>;
  outcomes: Record<string, string[]>;
  signals: Signal[];
  keywords: [string, string, string][];
  importResults: [string, string][];
  media: Record<string, Media>;
  publication: Record<string, [string, string]>;
  // Topic groups that differ per instance; data.ts appends the groups both instances share.
  topicGroups: [string, string, [string, string][]][];
  // name, sync note, dot colour
  programs: [string, string, string][];
  programOf: Record<string, string>;
  // The scripted answers of the growth chat, tried after the generic ones: a pattern on the learner's words and the reply with the ambition it proposes.
  chatScripts: [RegExp, { reply: string; interests: []; ambition: Proposal['ambition'] }][];
  // The scripted answers of the curriculum copilot: a pattern on the admin's words and the answer (`has` tells whether an audience already maps a learning).
  copilotScripts: [RegExp, (has: (audience: string, learning: string) => boolean) => { reply: string; ops: Op[] }][];
  bundles: (mkModels: (keys: string[]) => RagModel[]) => Bundle[];
};
