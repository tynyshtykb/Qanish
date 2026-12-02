// Data integrity checks for the research base. Runs before every build.
//   npm run validate-data
// Fails (exit 1) on errors; prints warnings for things worth a human look.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const sources = load('src/data/sources.json');
const places = load('src/data/places.json');
const disputes = load('src/data/disputes.json');
const timeline = load('src/data/timeline.json');
const tour = load('src/data/tour.json');
const quiz = load('src/data/quiz.json');
const survey = load('src/data/survey.json');
const unverified = load('src/data/unverified.json');
const dict = { kk: load('src/i18n/kk.json'), en: load('src/i18n/en.json'), ru: load('src/i18n/ru.json') };

const LANGS = ['kk', 'en', 'ru'];
const sourceIds = new Set(sources.map((s) => s.id));
const disputeIds = new Set(disputes.map((d) => d.id));
const placeIds = new Set(places.map((p) => p.id));

// --- sources
if (sourceIds.size !== sources.length) err('sources.json: duplicate ids');
for (const s of sources) {
  if (!s.title || !s.publisher) err(`source ${s.id}: missing title/publisher`);
  if (s.type !== 'print' && !/^https?:\/\//.test(s.url)) err(`source ${s.id}: url must be http(s)`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.accessed)) err(`source ${s.id}: accessed must be YYYY-MM-DD`);
  if (!['academic', 'state', 'museum', 'press', 'encyclopedia', 'print'].includes(s.type)) err(`source ${s.id}: bad type ${s.type}`);
}

// --- helpers
const cites = (text) => [...String(text).matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
function checkL10n(obj, where, { allowEmpty = false } = {}) {
  if (!obj || typeof obj !== 'object') return err(`${where}: missing localised text`);
  for (const l of LANGS) {
    if (typeof obj[l] !== 'string' || (!allowEmpty && !obj[l].trim())) err(`${where}: missing "${l}"`);
  }
  for (const l of LANGS) for (const n of cites(obj[l] || '')) if (!sourceIds.has(n)) err(`${where} (${l}): cites unknown source [${n}]`);
  // the same citations should appear in every language
  const sig = (l) => cites(obj[l] || '').sort((a, b) => a - b).join(',');
  if (sig('kk') !== sig('en') || sig('kk') !== sig('ru')) warn(`${where}: citations differ between languages (kk:${sig('kk')} en:${sig('en')} ru:${sig('ru')})`);
  checkSpelling(obj, where);
}

// Name-spelling rule: kk «Сәтбаев», en "Satbayev", ru «Сатпаев».
// (Source titles in sources.json are quoted verbatim and are not checked.)
function checkSpelling(obj, where) {
  if (/Сатпаев|Satpayev|Satpaev/.test(obj.kk || '')) err(`${where} (kk): use «Сәтбаев»`);
  if (/Satpayev|Satpaev|Сатпаев|Сәтбаев/.test(obj.en || '')) err(`${where} (en): use "Satbayev"`);
  if (/Сәтбаев|Сатбаев|Satbayev/.test((obj.ru || '').replace(/Satbayev University/g, ''))) err(`${where} (ru): use «Сатпаев»`);
}
const checkIds = (ids, where) => {
  for (const n of ids || []) if (!sourceIds.has(n)) err(`${where}: unknown source id ${n}`);
};

// --- places
const used = new Set();
for (const p of places) {
  const w = `place ${p.id}`;
  for (const k of ['name', 'story', 'today', 'why']) checkL10n(p[k], `${w}.${k}`);
  checkIds(p.sourceIds, w);
  const cited = new Set([...LANGS.flatMap((l) => [...cites(p.story[l]), ...cites(p.today[l]), ...cites(p.why[l])])]);
  for (const n of cited) { used.add(n); if (!p.sourceIds.includes(n)) warn(`${w}: cites [${n}] in text but it is not in sourceIds`); }
  for (const n of p.sourceIds) if (!cited.has(n)) warn(`${w}: sourceIds has ${n} but no text cites it`);
  for (const v of p.variants || []) if (!disputeIds.has(v)) err(`${w}: unknown dispute ${v}`);
  if (!['confirmed', 'sources-differ', 'unverified'].includes(p.dateConfidence)) err(`${w}: bad dateConfidence`);
  const [lat, lng] = p.coords;
  if (!(lat > -90 && lat < 90 && lng > -180 && lng < 180)) err(`${w}: bad coords`);
  if (p.image) {
    for (const k of ['alt', 'caption']) checkL10n(p.image[k], `${w}.image.${k}`);
    if (!p.image.author || !p.image.licence || !p.image.sourceUrl) err(`${w}.image: author, licence and sourceUrl are required`);
    if (p.image.src && !/^https?:/.test(p.image.src) && !existsSync(join(root, 'public', p.image.src))) err(`${w}.image: file public/${p.image.src} not found`);
  }
  if (p.archive) checkL10n(p.archive, `${w}.archive`);
  if (p.quote) { checkL10n(p.quote.text, `${w}.quote`); if (!sourceIds.has(p.quote.sourceId)) err(`${w}.quote: quote without a valid source`); }
}
const orders = places.map((p) => p.order).sort((a, b) => a - b);
if (orders.some((o, i) => o !== i)) err('places.json: "order" must be 0..N-1 without gaps');

// --- disputes
for (const d of disputes) {
  checkL10n(d.topic, `dispute ${d.id}.topic`);
  if (d.variants.length < 2) err(`dispute ${d.id}: needs at least two variants`);
  d.variants.forEach((v, i) => { checkL10n(v.value, `dispute ${d.id}.variant${i}`); checkIds(v.sourceIds, `dispute ${d.id}.variant${i}`); if (!v.sourceIds.length) err(`dispute ${d.id}.variant${i}: no source`); });
  if (d.note) checkL10n(d.note, `dispute ${d.id}.note`);
}

// --- timeline
for (const t of timeline) {
  const w = `timeline ${t.id}`;
  checkL10n(t.title, `${w}.title`); checkL10n(t.text, `${w}.text`); checkIds(t.sourceIds, w);
  if (t.placeId !== null && !placeIds.has(t.placeId)) err(`${w}: unknown place ${t.placeId}`);
  for (const v of t.variants || []) if (!disputeIds.has(v)) err(`${w}: unknown dispute ${v}`);
  if (!t.final && !t.sourceIds.length) err(`${w}: a factual milestone needs at least one source`);
  for (const n of cites(t.text.en)) used.add(n);
}
if (!timeline.at(-1).final) err('timeline: last node must be the final 2026 node');

// --- tour
let total = 0;
for (const s of tour) {
  checkL10n(s.caption, `tour ${s.id}`);
  if (s.placeId !== null && !placeIds.has(s.placeId)) err(`tour ${s.id}: unknown place`);
  total += s.durationMs;
}
if (total < 60000 || total > 90000) err(`tour: total ${total / 1000}s, must be 60–90 s`);

// --- quiz
if (quiz.length < 6 || quiz.length > 8) err(`quiz: ${quiz.length} questions, need 6–8`);
for (const q of quiz) {
  checkL10n(q.question, `quiz ${q.id}`); checkL10n(q.explain, `quiz ${q.id}.explain`);
  q.options.forEach((o, i) => checkL10n(o, `quiz ${q.id}.option${i}`));
  if (!(q.correct >= 0 && q.correct < q.options.length)) err(`quiz ${q.id}: bad correct index`);
  checkIds(q.sourceIds, `quiz ${q.id}`);
  if (!q.sourceIds.length) err(`quiz ${q.id}: question must be based on a sourced fact`);
}

// --- survey (must ship without invented numbers unless the author fills them in)
for (const it of survey.items) {
  checkL10n(it.label, `survey ${it.id}`);
  for (const k of ['before', 'after']) {
    const v = it[k];
    if (v !== null && !(typeof v === 'number' && v >= 0 && v <= 100)) err(`survey ${it.id}.${k}: must be null or 0–100`);
  }
}

// --- unverified list
for (const u of unverified) { checkL10n(u.topic, `unverified ${u.id}.topic`); checkL10n(u.note, `unverified ${u.id}.note`); }

// --- i18n dictionaries: same keys in all languages, spelling rule
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, p + k + '.') : [[p + k, v]]));
const keys = Object.fromEntries(LANGS.map((l) => [l, new Map(flat(dict[l]))]));
for (const l of LANGS) for (const k of keys.kk.keys()) if (!keys[l].has(k)) err(`i18n/${l}.json: missing key ${k}`);
for (const l of LANGS) for (const k of keys[l].keys()) if (!keys.kk.has(k)) warn(`i18n/${l}.json: extra key ${k}`);
for (const k of keys.kk.keys()) checkSpelling({ kk: keys.kk.get(k), en: keys.en.get(k) ?? '', ru: keys.ru.get(k) ?? '' }, `i18n key ${k}`);

const unused = sources.filter((s) => !used.has(s.id)).map((s) => s.id);
if (unused.length) warn(`sources not cited in places/timeline (listed as further reading): ${unused.join(', ')}`);

for (const w of warnings) console.warn('  warn:', w);
if (errors.length) {
  for (const e of errors) console.error('  ERROR:', e);
  console.error(`\nData validation failed: ${errors.length} error(s).`);
  process.exit(1);
}
console.log(`Data OK — ${places.length} places, ${sources.length} sources, ${timeline.length} milestones, ${quiz.length} quiz questions, tour ${total / 1000}s.`);
