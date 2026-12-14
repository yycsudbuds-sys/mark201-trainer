// MARK 201 FINAL course pack: the second marketing war. The final is not cumulative, so this is its own course with
// its own ids (prefix "mark201f-"), its own mastery, readiness, exam simulation and campaign. It marches the same eight
// provinces of the Roman world as the midterm campaign, one per lecture block of the final:
// 2 Italia, 3 Hispania, 4 Gallia, 5 Britannia, 13 Germania, 14 Graecia, 15 Asia, 16 (Ethics & CSR lecture) Aegyptus.
// Content lives in data.js (tools/build_mark201f.py, from content/mark201f/).
import { CONTENT } from './data.js';
import { PROV as BASE_PROV, ROADS as BASE_ROADS, SEA_LANES, RIDGES } from '../../geo.js';

/** final chapter -> the midterm campaign chapter whose province it borrows */
const BORROW = { 2: 1, 3: 6, 4: 7, 5: 8, 13: 9, 14: 10, 15: 11, 16: 12 };
const BACK = Object.fromEntries(Object.entries(BORROW).map(([k, v]) => [v, Number(k)]));
const ALL_ORDER = [2, 3, 4, 5, 13, 14, 15, 16];
/** Chapters present in the bundle, in campaign order (a partial build still gives a working map). */
export const ORDER = ALL_ORDER.filter(n => CONTENT.chapters.some(c => c.chapter === n));
export const ROMAN = { 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 13: 'XIII', 14: 'XIV', 15: 'XV', 16: 'XVI' };
const LABEL = { 16: 'Ethics & CSR' };
const META = {
  2: { icon: 'map', scene: 'italia' },
  3: { icon: 'person', scene: 'hispania' },
  4: { icon: 'eye', scene: 'gallia' },
  5: { icon: 'wagon', scene: 'britannia' },
  13: { icon: 'horn', scene: 'germania' },
  14: { icon: 'hand', scene: 'graecia' },
  15: { icon: 'standard', scene: 'asia' },
  16: { icon: 'scale', scene: 'aegyptus' },
};
const COLORS = { 2: '#C9A227', 3: '#C8683A', 4: '#6FA0B8', 5: '#8FAA5A', 13: '#D28C3C', 14: '#A98BC9', 15: '#B5483A', 16: '#4FA3A5' };

export const PROV = {};
for (const n of ALL_ORDER) PROV[n] = Object.assign({}, BASE_PROV[BORROW[n]], { name: LABEL[n] || `Chapter ${n}` });
// Roads between capitals follow the campaign order; only legs whose two ends are both in the bundle are drawn.
export const ROADS = BASE_ROADS.map(r => ({ from: BACK[r.from], to: BACK[r.to], pts: r.pts })).filter(r => ORDER.includes(r.from) && ORDER.includes(r.to));

const PLAN = [
  { day: 'First 3 hours: learn it', items: [
    ['Campaign: Chapter 2 → 3 → 4 → 5', 'Each topic: flip through the cards (definition, plain English, example, trap), then pass the checkpoint quiz. About 20 minutes a chapter. Do not linger: the quizzes do the teaching.'],
    ['Campaign: Chapter 13 (the biggest: two lectures)', 'Advertising, media, sales promotion, PR, direct response, personal selling. Use the cheat sheet tables, then Build & Sort.'],
    ['Campaign: Chapters 14, 15 and Ethics & CSR', 'CRM and loyalty, BCG and Ansoff, the three phases of the strategic marketing process, the ethics frameworks.'],
  ] },
  { day: 'Next 2 hours: prove it', items: [
    ['Final Exam Simulation #1 (70 Q, real pace)', 'Deferred feedback like the real paper. Review every miss, then "retake the lost ground".'],
    ['Weak Spot Hunter until no pursuits remain', 'Every miss opens a pursuit: three more questions on that concept from other angles.'],
    ['Chapter bosses for your two weakest chapters', '90% clears a boss. The Progress page shows which chapters are weakest.'],
  ] },
  { day: 'Last hour', items: [
    ['Smart Drill, 40 questions, all chapters', 'Interleaved retrieval is what the exam feels like. Read every explanation, right or wrong.'],
    ['Cheat sheets: skim all eight', 'Learn → cheat sheet. Tables first: purchase decision process, research steps, buy classes, media pros and cons, BCG, Ansoff.'],
    ['Blitz × 2, then stop 20 minutes before', 'Eat, water, walk. 70 questions in 120 minutes is about 100 seconds each: no need to rush.'],
  ] },
  { day: 'In the exam', items: [
    ['First pass: answer what you know, flag the rest', 'Scenario stems hide one cue word. Find it before reading the options.'],
    ['Second pass: eliminate, then choose', 'Two options are usually siblings (for example straight rebuy vs modified rebuy). The stem cue decides between them.'],
  ] },
];

export const PACK = {
  id: 'mark201f',
  title: 'MARK 201 Final',
  name: 'Imperium',
  sub: 'Final · Ch 2–5, 13–15, Ethics & CSR',
  content: CONTENT,
  order: ORDER,
  chapterMeta(num) { const m = META[num] || {}; return { icon: m.icon || 'seal', scene: m.scene || 'italia', roman: ROMAN[num] || String(num) }; },
  geo: { order: ORDER, prov: PROV, roads: ROADS, seaLanes: SEA_LANES, ridges: RIDGES, roman: ROMAN, colors: COLORS, title: 'IMPERIUM MARKETING', subtitle: 'BELLUM ULTIMUM · THE FINAL', seaLabels: [['MARE NOSTRUM', 18, 34.5], ['OCEANUS', -8.5, 47]] },
  exam: {
    date: '2026-12-14T17:00', title: 'Final Exam Simulation', short: 'Final', sizes: [20, 35, 70], defaultN: 70,
    paces: [[103, 'Real pace · 103 s / Q'], [75, '75 s / Q'], [60, '60 s / Q'], [0, 'Untimed']], defaultPer: 103,
    tip: 'The real final: 70 multiple-choice questions in 2 hours (about 103 seconds each), not cumulative. The simulator draws every chapter, gives Chapter 13 a double share (it was two lectures), and leans on scenario questions and difficulty 2–3.',
    format: { minutes: 120, mc: 70, weights: { 2: 1, 3: 1, 4: 1, 5: 1, 13: 2, 14: 1, 15: 1, 16: 1 } },
  },
  boss: { n: 24, pass: 0.9 },
  copy: {
    chapters: 'Eight lecture blocks, one province each.',
    cohorts: 'eight cohorts',
    welcome: 'The final is not cumulative. Eight blocks to conquer: Chapters 2, 3, 4, 5, 13, 14, 15 and the Ethics & CSR lecture. Slides, the textbook and every official practice question are in here.',
    cardExample: 'Example',
  },
  plan: PLAN,
  math: false,             // no formulas in this pack: never typeset "80/20" or "yes/no" as a fraction
  learn: 'cards',          // one card per concept instead of the six-slide lesson: built for a same-day cram
  legacy: { exportType: null },
};
