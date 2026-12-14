// Data of the MyProfessionalMe prototype. What names a company (the example catalogue, mappings, bundles, topics, programmes) is the instance's seed.
import { INSTANCE } from './instance';
import { seed } from '#instance-seed';
import type { Learn, Mapping, CloudKey, CloudMeta, AvatarSpec, Signal, RagPreset, RagModel, Bundle, LearnMeta, Media, QuizQ } from './types';
import { SUCCESS } from './styles/tokens/success';
import { hexAlpha } from './brand';

export const DOMAINS: [string, string, string][] = [
  ['tech','Job technical skills','Tech skills'],['acad','Academic background','Academic'],['pers','Personal growth','Personal'],
  ['prof','Professional skills','Prof. skills'],['ind','Industry & market','Industry'],['reg','Regulations','Regulation'],
  ['corp','Corporate functions','Corp. fn.'],['tec','Technology','Technol.'],['lead','Leadership','Leading']];
export const LEVELS = ['Foundation','Practitioner','Advanced','Expert','Thought leader'];
export const STAGES: string[] = [...INSTANCE.stages];
export const BLS: string[] = [...INSTANCE.lines];
export const TARGET = [4,3,3,4,3,3,2,3,3];
// id,title,dom,lvl,format,source,hours,cpd,due,why (progress is per person, in Supabase)
export const LEARN: Learn[] = [...seed.learn];
// Seed mappings count only where the instance has the line and the stage; every instance line gets an entry, empty if it has no seed.
const seedMaps = (maps: Record<string, Mapping[]>, keys: string[]): Record<string, Mapping[]> =>
  Object.fromEntries(keys.map((k) => [k, (maps[k] || []).filter((m) => STAGES.includes(m[1]))]));
export const MAPS0: Record<string, Mapping[]> = seedMaps(seed.lineMaps, BLS);
export const OUTCOMES: Record<string, string[]> = seed.outcomes;
export const FILL: Record<string, string> = { accepted:SUCCESS.base, 'in-progress':'#e0a100', submitted:'#2f7fc1', 'not-started':'#fff' };
export const STATE_LABEL: Record<string, string> = { accepted:'Completed', 'in-progress':'In progress', submitted:'Awaiting counsellor', 'not-started':'Not started' };
export const OB_TONE: Record<string, string> = { mandatory:'neutral', advised:'blue', chosen:'green', open:'muted' };
export const OB_LABEL: Record<string, string> = { mandatory:'Mandatory', advised:'Advised', chosen:'Chosen by me', open:'Open' };
export const HEAT = ['#eef0ec', SUCCESS[200], SUCCESS[300], SUCCESS[400], SUCCESS.base, SUCCESS.deep];
export const AV_SWATCHES: [string, string, string][] = [['#1a1d18','#fff','Ink'],[INSTANCE.brand.accent,INSTANCE.brand.accentInk,INSTANCE.starters.swatchNames[0]],['#2f7fc1','#fff','Blue'],['#8a5a8c','#fff','Plum'],[INSTANCE.brand.accentDeep,'#fff',INSTANCE.starters.swatchNames[1]]];
export const AVATARS: Record<string, AvatarSpec> = {
 L38:{ persona:'Marc Verhoeven', role:'Procurement director, energy utility', initials:'MV', brief:'Polite, well prepared and relentless. Reopens scope that was agreed in the last steering committee.', skills:['Assertiveness','Clarity','Listening'], target:4, attempts:[] },
 L39:{ persona:'Noah Claes', role:'Analyst, eight months in', initials:'NC', brief:'Capable and well liked. Missed two deadlines and thinks the plan was unrealistic.', skills:['Directness','Empathy','Next steps'], target:4, attempts:[] },
 L40:{ persona:'Hilde Jacobs', role:'CFO, wholesale trader', initials:'HJ', brief:'Has read the engagement letter twice. Asks for the number behind every number.', skills:['Clarity','Calm','Relationship'], target:4, attempts:[] },
 L41:{ persona:'Pieter Wouters', role:'Operations director, logistics client', initials:'PW', brief:'A go-live slipped and he is under pressure from his own board.', skills:['Calm','Empathy','Ownership'], target:4, attempts:[] }
};
// Evaluation quiz after the practice session (owner, 2 Nov 2026): three questions per avatar learning, written from its
// brief and skills, in the style of a reel's check. All three right completes the learning (trust-based, like reels).
export const AVATAR_QUIZ: Record<string, QuizQ[]> = {
 L38:[
  { q:'The procurement director asks to add two sites “within the agreed fee”. What do you say first?', opts:['Agree, to keep the relationship warm','Point to the scope the steering committee agreed and offer to price the two sites as a change','Say you will check with your partner and come back later'], a:1 },
  { q:'Which move shows you listened before you hold the line?', opts:['Sum up his concern in your own words, then answer','Read the contract clause out word for word','Move straight on to the next agenda item'], a:0 },
  { q:'He says “every other adviser would include this”. What keeps your answer clear?', opts:['Explain at length why other firms work differently','Offer a discount so the question goes away','One sentence: what is in scope, what is not, and how to add it as a change request'], a:2 }],
 L39:[
  { q:'How do you open the conversation with the analyst?', opts:['Talk about the team lunch first to keep it light','Hint that some people have been late with their work','Name the two missed deadlines plainly and say you want to understand what happened'], a:2 },
  { q:'He says the plan was unrealistic. What shows empathy without dropping the point?', opts:['Acknowledge the pressure, ask what made it unrealistic, and keep the missed deadlines on the table','Agree the plan was wrong and move on','Tell him every analyst works to the same plan'], a:0 },
  { q:'How do you close the conversation?', opts:['Say you trust him to sort it out','Agree one concrete next step and a date to check in together','Send a summary to his counsellor without telling him'], a:1 }],
 L40:[
  { q:'How do you present the fee increase to the CFO?', opts:['Lead with the new total and the two drivers behind it','Start with the history of the engagement','Send the number by email after the meeting'], a:0 },
  { q:'She asks for the number behind a figure you do not have to hand. What do you do?', opts:['Estimate on the spot to keep the momentum','Move on to the next slide','Say calmly that you will send the breakdown by a set time, and do it'], a:2 },
  { q:'Which line protects the relationship?', opts:['“This is standard; every client accepts it.”','“Here is what the increase buys you, and where we can phase it.”','“If the fee is a problem, we can stop the work.”'], a:1 }],
 L41:[
  { q:'The operations director opens the call angry about the slipped go-live. Your first response?', opts:['Explain why the delay was not your fault','Stay calm, acknowledge what it means for him and his board, and let him finish','Interrupt to correct his facts'], a:1 },
  { q:'What shows ownership?', opts:['Point to the client data that arrived late','Promise the date will never slip again, whatever happens','Say what your team will do, by when, and who he can call'], a:2 },
  { q:'He has to report to his board tomorrow. What do you offer?', opts:['A short note with the cause, the new date and the steps that protect it','Nothing until the new plan is final','The full project log'], a:0 }]
};
export const LEARN_BY: Record<string, Learn> = {}; LEARN.forEach((r) => { LEARN_BY[r[0]] = r; });
// Owning business line and status per learning; filled from the database (seed data: firm-wide, published).
export const LEARN_META: Record<string, LearnMeta> = {};
// The catalogue lives in Supabase. Loading it replaces LEARN, LEARN_BY and LEARN_META in place, so every module keeps its import.
export function setCatalogue(rows: [Learn, LearnMeta][]) {
  LEARN.splice(0, LEARN.length, ...rows.map((r) => r[0]));
  [LEARN_BY, LEARN_META].forEach((o) => Object.keys(o).forEach((k) => delete o[k]));
  rows.forEach(([r, m]) => { LEARN_BY[r[0]] = r; LEARN_META[r[0]] = m; });
}
// key, label, colour, canMand, who belongs, obligation policy, rule field
export const LENSES: [string, string, string, boolean, string, string, string][] = [
 ['bl','Business line','#1a1d18',true,'Everyone whose contract sits in the business line, at their current stage.','Mandatory or advised.','business_line'],
 ['ind','Industry','#2f7fc1',true,'People with 300 or more charged hours in the sector over the last 12 months, from staffing data.','Mandatory or advised. Keep mandatory for sector regulation.','industry'],
 ['tec','Technology','#b5762a',true,'People who hold the skill tag, or charged hours on a project that uses the technology.','Mandatory or advised.','technology'],
 ['amb','Ambition',INSTANCE.brand.accentDeep,false,'People who saved a matching ambition in My profile, matched on its text and domains.','Suggested only. Ambitions are personal and never create obligations.','ambition'],
 ['pro','Profile','#8a5a8c',false,'People who chose to share a personality profile with their counsellor. Unshared profiles are never read.','Suggested only. Personality data never makes a learning mandatory and never affects readiness.','profile']
];
// audience key, name, reach (people)
export const AUDS: Record<string, [string, string, number | null][]> = {
 bl: INSTANCE.lines.map((l) => [l, l, INSTANCE.lineReach[l] ?? null]),
 ind: INSTANCE.industries,
 tec: INSTANCE.technologies,
 amb: [['amb:sust','Sustainability lead'],['amb:people','People leader'],['amb:expert','Deep specialist'],['amb:bizdev','Business developer']].map(([k, n]) => [k, n, INSTANCE.audienceReach[k] ?? null]),
 pro: [['pro:blue','Cool blue first'],['pro:red','Fiery red first'],['pro:green','Earth green first'],['pro:yellow','Sunshine yellow first']].map(([k, n]) => [k, n, INSTANCE.audienceReach[k] ?? null])
};
export const AUD_INFO: Record<string, { lens: string; name: string; reach: number | null }> = {}; Object.keys(AUDS).forEach((l) => AUDS[l].forEach((a) => { AUD_INFO[a[0]] = { lens: l, name: a[1], reach: a[2] }; }));
// Share of an audience at each stage, for reach estimates (sums to 1).
export const STAGE_FR: number[] = [...INSTANCE.stageShare];
export const STG_SHORT: string[] = [...INSTANCE.stageShort];
export const AUD_MAPS0: Record<string, Mapping[]> = seedMaps(seed.audienceMaps, Object.keys(AUD_INFO).filter((k) => !BLS.includes(k)));
export const SIGNALS: Signal[] = seed.signals.filter((g) => AUD_INFO[g.op.aud] && (!g.op.stage || STAGES.includes(g.op.stage)));
export const CLOUD_META: Record<CloudKey, CloudMeta> = {
 proj:{ label:'Projects', long:'From project evaluations', laneLabel:'Project-led path', laneSub:'advice from your evaluations', color:'#2f7fc1', text:'#1d5a8f', wash:'rgba(47,127,193,.14)', anchor:3, frac:.55, screen:'projects', goLabel:'Open projects →' },
 pers:{ label:'Personality', long:'From personality profiles', laneLabel:'Personal style path', laneSub:'from your profiles', color:'#8a5a8c', text:'#6e4370', wash:'rgba(138,90,140,.14)', anchor:2, frac:.55, screen:'profile', goLabel:'Open profiles →' },
 amb:{ label:'Ambitions', long:'Toward your ambitions', laneLabel:'Ambition path', laneSub:'your ambitions and interests', color:INSTANCE.brand.accentDeep, text:INSTANCE.brand.accentText, wash:hexAlpha(INSTANCE.brand.accentDeep, .14), anchor:4, frac:.72, screen:'profile', goLabel:'Open ambitions →' }
};


// ---------- Knowledge library (design v3; admin, in memory like the catalogue) ----------
export const KB_TYPES: Record<string, string> = { upload: 'Upload', sharepoint: 'SharePoint', confluence: 'Confluence', web: 'Website', lms: 'LMS course' };
export const TOPICS: [string, string, [string, string][]][] = [
 ...seed.topicGroups,
 ['tec','Technology',[['tec.data','Data & analytics'],['tec.cloud','Cloud'],['tec.ai','Generative AI']]],
 ['ppl','People & leadership',[['ppl.fb','Feedback & coaching'],['ppl.fac','Facilitation'],['ppl.pers','Personality frameworks']]]
];
export const FIRST_TOPIC = TOPICS[0][2][0][0];
export const TOPIC_BY: Record<string, { group: string; groupLabel: string; label: string }> = {}; TOPICS.forEach((g) => g[2].forEach((tp) => { TOPIC_BY[tp[0]] = { group: g[0], groupLabel: g[1], label: tp[1] }; }));
export const RAG_PRESETS: Record<string, RagPreset> = {
 precise: { name:'Precise · cite everything', embed:'e5', chunk:'800', overlap:'10', topk:'5', hybrid:30, thresh:'0.70', rerank:true, gen:'sonnet', temp:'0', cite:'sentence' },
 broad: { name:'Broad exploration', embed:'te3', chunk:'1200', overlap:'20', topk:'8', hybrid:20, thresh:'0.55', rerank:false, gen:'sonnet', temp:'0.5', cite:'paragraph' },
 legal: { name:'Legal strict', embed:'e5', chunk:'400', overlap:'20', topk:'3', hybrid:70, thresh:'0.80', rerank:true, gen:'sonnet', temp:'0', cite:'sentence' },
 quick: { name:'Quick answers', embed:'e5', chunk:'400', overlap:'0', topk:'3', hybrid:40, thresh:'0.65', rerank:false, gen:'haiku', temp:'0.2', cite:'paragraph' }
};
export const RAG_OPTS: Record<string, [string, string][]> = {
 embed:[['e5','Multilingual E5 large · NL/FR/EN'],['te3','OpenAI text-embedding-3-large'],['voyage','Voyage 3']],
 chunk:[['400','400 tokens'],['800','800 tokens'],['1200','1,200 tokens']], overlap:[['0','None'],['10','10%'],['20','20%']],
 topk:[['3','3 passages'],['5','5 passages'],['8','8 passages'],['12','12 passages']], thresh:[['0.55','0.55 · loose'],['0.65','0.65'],['0.70','0.70'],['0.80','0.80 · strict']],
 gen:[['sonnet','Claude Sonnet'],['haiku','Claude Haiku'],['gpt41','Azure OpenAI GPT-4.1']], temp:[['0','0 · factual'],['0.2','0.2'],['0.5','0.5 · varied']],
 cite:[['sentence','Every sentence'],['paragraph','Every paragraph'],['optional','When available']]
};
export const ragOptLabel = (k: string, v: string) => ((RAG_OPTS[k].find((o) => o[0] === v) || [v, v])[1]);
export const mkModels = (keys: string[]): RagModel[] => keys.map((k, i) => Object.assign({ id: 'M' + k + i, def: i === 0 }, RAG_PRESETS[k]));
export const BUNDLES0: Bundle[] = seed.bundles(mkModels);
export const PROGRAM_OF: Record<string, string> = seed.programOf;
export const PROGRAMS: [string, string, string][] = seed.programs;
export const PUB: Record<string, [string, string]> = seed.publication;
export const KEYWORDS: [string, string, string][] = seed.keywords;
export const IMPORT_RESULTS: [string, string][] = seed.importResults;
// Podcast and reel players: host, length, duration (s), chapters or captions and a one-question check.
export const MEDIA: Record<string, Media> = seed.media;
export const KB_ACCESS: [string, string][] = [['all','All creators'], ...(INSTANCE.lineAccess ? [[INSTANCE.lineAccess.key, INSTANCE.lineAccess.label] as [string, string]] : []), ['admins','Admins only']];
export const slugify = (s: string) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'item';
export const isoDate = (d: string) => { const M: Record<string, string> = { Jan:'01',Feb:'02',Mar:'03',Apr:'04',May:'05',Jun:'06',Jul:'07',Aug:'08',Sep:'09',Oct:'10',Nov:'11',Dec:'12' }; const p = String(d).split(' '); return (p[2] || '2026') + '-' + (M[p[1]] || '10') + '-' + String(p[0]).padStart(2, '0'); };
export const yamlList = (a: string[]) => '[' + a.map((x) => (/[:,#[\]]/.test(x) ? JSON.stringify(x) : x)).join(', ') + ']';
export const yq = (s: string) => (/[:#"']/.test(s) ? JSON.stringify(s) : s);
// Create & share (design v3). REVIEW_WHO describes each step by role; reviewers are real accounts, never named here.
export const REVIEW_STAGES = ['Draft','Peer review','Expert review','Quality & risk','Published'];
export const REVIEW_WHO = ['You · only you can see it','Two colleagues in the same domain · 5 working days','A subject-matter expert · accuracy and level','Learning team · client confidentiality, sources, captions','In the library · admins can map it to paths'];
export const NEW_TYPES = [['Reel','Vertical video up to 90 s, one takeaway'],['Podcast','Audio up to 30 min, with a transcript'],['Micro-guide','Up to a 6-minute read'],['Case write-up','Anonymised lessons from a project'],['Avatar','A role-play brief for the avatar studio'],['Flash cards','A deck the AI drafts from a bundle; you check every card'],['Practice exam','Exam-style questions with answers and explanations'],['Presentation','A presentation made in Horizon: upload its .horizon file (up to 50 MB)']];
export const CLIENT_WORDS = ['delcroix','brabant','hoverna','flemish care'];
export const RUBRIC = ['Accurate and current','One clear takeaway','Pitched at the stated level','Safe to share: no client names or confidential numbers'];
