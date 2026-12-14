// Dry run of the catalogue copy to Clearstream (C.1). Read-only: two SELECTs on the linked project through `supabase db query`.
// Writes the three lists (copy / review / exclude) as markdown to the path given. No SQL is generated or run against any target.
//   node --experimental-strip-types scripts/catalogue-copy.ts <output.md>
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import clearstream from '../supabase/functions/_shared/instances/clearstream.ts';
import myprofessionalme from '../supabase/functions/_shared/instances/myprofessionalme.ts';
import { buildCopyRules, classifyCatalogue, type BundleRow, type CopyEntry, type LearningRow } from '../src/logic/catalogueCopy.ts';

const output = process.argv[2];
if (!output) {
  console.error('Usage: catalogue-copy.ts <output.md>');
  process.exit(2);
}

const query = <T>(sql: string): T[] => JSON.parse(execFileSync('supabase', ['db', 'query', '--linked', '--agent=no', '-o', 'json', sql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).replace(/^[^[]*/, ''));

// src/data.ts cannot load outside the bundler, so the one CLIENT_WORDS list is read from its source line.
const clientWordsLine = readFileSync(new URL('../src/data.ts', import.meta.url), 'utf8').match(/export const CLIENT_WORDS = (\[.*?\]);/);
if (!clientWordsLine) {
  console.error('CLIENT_WORDS not found in src/data.ts');
  process.exit(2);
}
const clientWords: string[] = JSON.parse(clientWordsLine[1].replace(/'/g, '"'));

const learnings = query<LearningRow>('select id, title, domain, level, format, source, why, business_line, status, content from public.learnings order by id');
const bundles = query<BundleRow>('select id, business_line, access, data from public.knowledge_bundles order by id');
const lists = classifyCatalogue(learnings, bundles, buildCopyRules(myprofessionalme, clearstream, clientWords));

const cell = (v: string | number | null | undefined) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const naturalId = (a: CopyEntry, b: CopyEntry) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id, 'en', { numeric: true });
function section(name: string, entries: CopyEntry[], withReason: boolean): string {
  const head = '| id | title | domain | level | format |' + (withReason ? ' reason |' : '');
  const rows = [...entries].sort(naturalId).map((e) => '| ' + [e.id, e.title, e.domain, e.level, e.format, ...(withReason ? [e.reason] : [])].map(cell).join(' | ') + ' |');
  return ['## ' + name + ' (' + entries.length + ')', '', head, head.replace(/[^|]+/g, ' --- '), ...rows, ''].join('\n');
}
const count = (entries: CopyEntry[]) => entries.filter((e) => e.kind === 'learning').length + ' learnings, ' + entries.filter((e) => e.kind === 'bundle').length + ' bundles';

writeFileSync(output, [
  '# Catalogue copy to Clearstream: dry run',
  '',
  'Read from the current project (' + learnings.length + ' learnings, ' + bundles.length + ' knowledge bundles). Nothing has been copied.',
  'Bundles show the topic in the domain column.',
  '',
  '- copy: ' + count(lists.copy),
  '- review: ' + count(lists.review) + ' (the owner moves each to copy or exclude)',
  '- exclude: ' + count(lists.exclude),
  '',
  section('Copy', lists.copy, false),
  section('Review', lists.review, true),
  section('Exclude', lists.exclude, true),
].join('\n'));
console.log('copy ' + lists.copy.length + ', review ' + lists.review.length + ', exclude ' + lists.exclude.length + ' -> ' + output);
