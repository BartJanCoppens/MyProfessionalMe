// The rule that picks which of one project's catalogue is copied to another instance (Clearstream, task C.1). Pure: the dry-run script feeds it rows.
// Not copied by design: curriculum mappings, trajectories, contributions, learner data, profiles, created_by.
import type { Instance } from '../../supabase/functions/_shared/instances/types.ts';
import { namesOnlyInOthers } from '../../supabase/functions/_shared/instances/index.ts';

export type LearningRow = {
  id: string; title: string; domain: string; level: number; format: string; source: string; why: string;
  business_line: string | null; status: string; content: unknown;
};
export type BundleRow = { id: string; business_line: string | null; access: string; data: Record<string, unknown> };

export type CopyEntry = { kind: 'learning' | 'bundle'; id: string; title: string; domain: string; level: number | null; format: string | null; reason?: string };
export type CopyLists = { copy: CopyEntry[]; review: CopyEntry[]; exclude: CopyEntry[] };
type Verdict = { list: keyof CopyLists; reason?: string };

export type CopyRules = {
  excludeWords: string[];      // whole words, case-sensitive
  excludeWordsAnyCase: string[]; // whole words, any case (client names)
  consultPrefix: boolean;      // consult* in any case
  reviewWords: string[];       // whole words, case-sensitive: industry and technology names the target drops
};

const COPY_DOMAINS = ['pers', 'prof', 'lead'];
const DROPPED_TOPIC_GROUPS = ['tax.', 'cons.'];
const DROPPED_INDUSTRY_PREFIX = 'ind.';
// Fixed by the brief; the instance's own names are added in buildCopyRules.
const FIXED_EXCLUDE_WORDS = ['ITAA', 'IBR', 'IRE', 'ACCA', 'Belgian', 'Belgium', 'Pillar Two', 'CSRD', 'VAT', 'Tax & Legal academy'];

export function buildCopyRules(source: Instance, target: Instance, clientWords: readonly string[]): CopyRules {
  const sourceNames = namesOnlyInOthers(target, [source]); // the source's lines and the stages the target does not share
  // Parts of "Data & Azure" or "Energy & utilities", short generic ones ("Data") dropped.
  const reviewWords = [...source.industries, ...source.technologies]
    .flatMap(([, name]) => name.split(' & '))
    .filter((part) => part.length >= 5 || part === part.toUpperCase());
  return {
    excludeWords: [...new Set([...sourceNames, ...FIXED_EXCLUDE_WORDS])],
    excludeWordsAnyCase: [...clientWords],
    consultPrefix: true,
    reviewWords: [...new Set(reviewWords)],
  };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORD_START = '(?<![\\p{L}\\p{N}])';
const WORD_END = '(?![\\p{L}\\p{N}])';
const wholeWord = (word: string, flags: string) => new RegExp(WORD_START + escape(word) + WORD_END, flags + 'u');

const matchReason = (hits: string[]) => 'text matches ' + hits.map((h) => '"' + h + '"').join(', ');

// Every exclusion word found in the text, so the owner sees the whole reason.
function exclusionHits(text: string, rules: CopyRules): string[] {
  const hits = [
    ...rules.excludeWords.filter((w) => wholeWord(w, '').test(text)),
    ...rules.excludeWordsAnyCase.filter((w) => wholeWord(w, 'i').test(text)),
  ];
  const consult = rules.consultPrefix ? text.match(new RegExp(WORD_START + 'consult\\p{L}*', 'iu')) : null;
  const all = consult ? [...hits, consult[0]] : hits;
  return all.filter((h, i) => all.findIndex((o) => o.toLowerCase() === h.toLowerCase()) === i);
}

const MEDIA_PATH = new RegExp(WORD_START + 'media/', 'u');
const asText = (value: unknown) => (value == null ? '' : typeof value === 'string' ? value : JSON.stringify(value));
const exclude = (reason: string): Verdict => ({ list: 'exclude', reason });

export function classifyLearning(row: LearningRow, rules: CopyRules): Verdict {
  const content = asText(row.content);
  const text = [row.title, row.source, row.why, content].join('\n');
  const hits = exclusionHits(text, rules);
  const excluded = [
    row.status !== 'published' ? 'status ' + row.status : '',
    row.business_line !== null ? 'owned by ' + row.business_line : '',
    !COPY_DOMAINS.includes(row.domain) ? 'domain ' + row.domain : '',
    hits.length ? matchReason(hits) : '',
  ].filter(Boolean);
  if (excluded.length) return exclude(excluded.join('; '));
  const reasons: string[] = [];
  if (MEDIA_PATH.test(content)) reasons.push('content names a media file that must be copied between storage projects');
  if (row.format === 'Avatar') reasons.push('Avatar learning: brings its role-play and quiz');
  const review = rules.reviewWords.find((w) => wholeWord(w, '').test(text));
  if (review) reasons.push('mentions "' + review + '", a topic Clearstream drops');
  return reasons.length ? { list: 'review', reason: reasons.join('; ') } : { list: 'copy' };
}

export function classifyBundle(row: BundleRow, rules: CopyRules): Verdict {
  if (row.business_line !== null) return exclude('owned by ' + row.business_line);
  if (row.access !== 'all') return exclude('access ' + row.access);
  const data = row.data;
  const sources = Array.isArray(data.sources) ? (data.sources as unknown[][]) : [];
  if (sources.some((s) => s[5] === 'client')) return exclude('has a client source');
  const topics = [data.topic, ...(Array.isArray(data.topics2) ? data.topics2 : [])].filter((t): t is string => typeof t === 'string');
  const dropped = topics.find((t) => DROPPED_TOPIC_GROUPS.some((g) => t.startsWith(g)));
  if (dropped) return exclude('topic ' + dropped + ' is in a dropped topic group');
  const hits = exclusionHits(asText(data), rules);
  if (hits.length) return exclude(matchReason(hits));
  const industry = topics.find((t) => t.startsWith(DROPPED_INDUSTRY_PREFIX));
  if (industry) return { list: 'review', reason: 'topic ' + industry + ' is an industry group Clearstream drops' };
  return { list: 'copy' };
}

// Only the listed fields leave this function: nothing else on a row (created_by, updated_at) is carried.
export function classifyCatalogue(learnings: LearningRow[], bundles: BundleRow[], rules: CopyRules): CopyLists {
  const lists: CopyLists = { copy: [], review: [], exclude: [] };
  const add = (entry: CopyEntry, verdict: Verdict) => lists[verdict.list].push(verdict.reason ? { ...entry, reason: verdict.reason } : entry);
  for (const l of learnings) add({ kind: 'learning', id: l.id, title: l.title, domain: l.domain, level: l.level, format: l.format }, classifyLearning(l, rules));
  for (const b of bundles) add({ kind: 'bundle', id: b.id, title: String(b.data.name ?? b.id), domain: String(b.data.topic ?? ''), level: null, format: null }, classifyBundle(b, rules));
  return lists;
}
