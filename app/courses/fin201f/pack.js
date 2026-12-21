// FIN 201 FINAL course pack: the whole empire. The final is cumulative, so this course holds every chapter of the
// term under its own ids (prefix "fin201f-") with its own mastery, readiness, exam simulation and campaign:
//   part 1 (Midterm 1 topics, about 20% of the paper)  1 Britannia, 5 Germania, 6 Gallia, 7 Hispania
//   part 2 (Midterm 2 topics, about 20%)               8 Illyricum … 13 Syria (the midterm course's eastern march)
//   part 3 (the final part, about 60%)                 24 Asia, 25 Graecia, 14 Aegyptus, 16 Africa, 15 Mauretania, 26 Italia
// Sixteen provinces, ending with the march on Rome. Content in data.js (tools/build_fin201f.py): chapters 8 to 13 are
// the midterm course's content re-keyed, the other ten were written for the final.
import { CONTENT } from './data.js';
import { PROV as WEST, ROADS as WEST_ROADS, RIDGES } from '../../geo.js';
import { registerScenes } from '../../scenes.js';
import { registerCommanders } from '../../commanders.js';
import { registerEnemies } from '../../battle.js';
import { FIN_SCENES } from '../fin201/scenes.js';
import { PROV as EAST, ROADS as EAST_ROADS, COMMANDERS as EAST_COMMANDERS, ENEMIES as EAST_ENEMIES } from '../fin201/east.js';
import { GENERATORS as MID_GENERATORS, generate as midGenerate } from '../fin201/generators.js';
import { GENERATORS as FINAL_GENERATORS, generate as finalGenerate } from './generators.js';
import { FINAL_SCENES } from './scenes.js';

const ALL_ORDER = [1, 5, 6, 7, 8, 9, 10, 11, 12, 13, 24, 25, 14, 16, 15, 26];
/** Chapters present in the bundle, in campaign order (a partial build still gives a working map). */
export const ORDER = ALL_ORDER.filter(n => CONTENT.chapters.some(c => c.chapter === n));
export const ROMAN = { 1: 'I', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII', 13: 'XIII', 14: 'XIV', 15: 'XV', 16: 'XVI', 24: 'XXIV', 25: 'XXV', 26: 'XXVI' };
const META = {
  1: { icon: 'temple', scene: 'britannia' }, 5: { icon: 'sundial', scene: 'germania' }, 6: { icon: 'waterclock', scene: 'gallia' }, 7: { icon: 'scroll', scene: 'hispania' },
  8: { icon: 'chart', scene: 'illyricum' }, 9: { icon: 'scale', scene: 'pannonia' }, 10: { icon: 'crate', scene: 'dacia' }, 11: { icon: 'eye', scene: 'thracia' }, 12: { icon: 'hourglass', scene: 'cappadocia' }, 13: { icon: 'ballista', scene: 'syria' },
  24: { icon: 'trireme', scene: 'asia' }, 25: { icon: 'swords', scene: 'graecia' }, 14: { icon: 'coin', scene: 'aegyptus' }, 16: { icon: 'column', scene: 'africa' }, 15: { icon: 'stall', scene: 'mauretania' }, 26: { icon: 'person', scene: 'italia' },
};
const COLORS = { 1: '#8FAA5A', 5: '#D28C3C', 6: '#6FA0B8', 7: '#C8683A', 8: '#2E6F8E', 9: '#8A2A1E', 10: '#B5623A', 11: '#4F6A3F', 12: '#7A4A1E', 13: '#2F8F8A', 14: '#4FA3A5', 15: '#A98BC9', 16: '#B5483A', 24: '#9A7B2E', 25: '#7B5EA7', 26: '#C9A227' };

/** The three parts of the paper, with the share of the marks the professor gave for each. */
export const PARTS = [
  { key: 'final', title: 'The final part', sub: 'Derivatives, cost of capital, capital structure, raising capital, personal finance', share: 0.6, chapters: [24, 25, 14, 16, 15, 26] },
  { key: 'mid2', title: 'Midterm 2 topics', sub: 'Stocks, capital budgeting, risk and return', share: 0.2, chapters: [8, 9, 10, 11, 12, 13] },
  { key: 'mid1', title: 'Midterm 1 topics', sub: 'Corporate finance, time value of money, loans and rates, bonds', share: 0.2, chapters: [1, 5, 6, 7] },
];

// ---- geography: the western provinces of the marketing map, the eastern provinces of the midterm map, two new ones ----
const of = (base, over) => Object.assign({}, base, over);
export const PROV = {
  1: of(WEST[8]), 5: of(WEST[9]), 6: of(WEST[7]), 7: of(WEST[6]),
  8: EAST[8], 9: EAST[9], 10: EAST[10], 11: EAST[11], 12: EAST[12], 13: EAST[13],
  // Asia keeps the Aegean coast only: Cappadocia and Syria hold the east of Anatolia on this map
  24: of(WEST[11], { label: [29.0, 39.4],
    poly: [[26.2, 40.5], [27.5, 41.5], [29, 41.3], [31.5, 41.8], [31.0, 39.0], [32.0, 37.5], [32.5, 36.2], [30, 36.3], [29, 36.7], [27.2, 37], [26.2, 39]],
    road: [[31.0, 40.7], [30.2, 39.7], [29.4, 40.3], [28.4, 39.4], [29.0, 38.3], [28.0, 37.2], [27.34, 37.95]] }),
  // Graecia stops at the Rhodope: Thracia lies to the north
  25: of(WEST[10], { poly: [[19.4, 42.2], [21.8, 41.9], [22.6, 41.3], [24.0, 41.4], [25.5, 40.9], [26.3, 40.7], [24.5, 40.3], [23.5, 39.4], [24.2, 38], [25.5, 36.5], [25, 34.8], [23, 34.9], [21.6, 36.3], [21, 38.2], [20, 39.3], [19.4, 40.4], [19, 41.3]] }),
  14: of(WEST[12]),
  16: { key: 'africa', latin: 'Africa', capital: 'Carthago', cap: [10.2, 36.85], label: [8.2, 32.0],
    poly: [[6.0, 37.2], [9.0, 37.5], [11.2, 37.2], [11.2, 34.0], [12.0, 32.8], [15.5, 32.0], [16.5, 30.6], [12.0, 30.2], [8.5, 31.5], [6.0, 33.5]],
    road: [[15.0, 31.6], [13.2, 32.5], [11.4, 33.1], [10.0, 33.9], [9.0, 35.0], [9.6, 36.2], [10.2, 36.85]] },
  15: { key: 'mauretania', latin: 'Mauretania', capital: 'Caesarea', cap: [2.2, 36.55], label: [-2.4, 33.5],
    poly: [[-6.0, 35.9], [-2.0, 35.4], [1.0, 36.6], [6.0, 37.2], [6.0, 33.5], [2.0, 32.5], [-3.0, 31.8], [-8.5, 31.0], [-9.6, 32.5], [-7.0, 34.2]],
    road: [[-7.6, 32.6], [-5.6, 33.9], [-3.6, 34.6], [-1.4, 35.0], [0.2, 35.6], [1.4, 36.2], [2.2, 36.55]] },
  26: of(WEST[1]),
};
for (const n of ALL_ORDER) PROV[n] = Object.assign({}, PROV[n], { name: `Chapter ${n}` });

const leg = (roads, a, b) => roads.find(r => r.from === a && r.to === b).pts;
const back = pts => pts.slice().reverse();
/** Roads between capitals in campaign order. Legs that exist on the two older maps are reused; the rest are new. */
export const ROADS = [
  { from: 1, to: 5, pts: leg(WEST_ROADS, 8, 9) },                                   // Londinium → Colonia
  { from: 5, to: 6, pts: [[6.96, 50.94], [6.6, 49.6], [6.0, 48.2], [5.2, 47.0], [4.83, 45.76]] },
  { from: 6, to: 7, pts: back(leg(WEST_ROADS, 6, 7)) },                             // Lugdunum → Tarraco
  { from: 7, to: 8, pts: [[1.25, 41.1], [2.6, 42.4], [3.6, 43.3], [6.4, 43.3], [8.6, 44.3], [11.0, 44.7], [12.6, 45.6], [13.9, 45.4], [15.2, 44.4], [16.48, 43.52]] },
  ...EAST_ROADS,                                                                    // Salona → … → Antiochia
  { from: 13, to: 24, pts: [[36.16, 36.2], [35.3, 36.9], [33.6, 36.6], [32.0, 36.9], [30.4, 37.3], [28.9, 37.6], [27.34, 37.95]] },
  { from: 24, to: 25, pts: back(leg(WEST_ROADS, 10, 11)) },                         // Ephesus → Athenae
  { from: 25, to: 14, pts: [[23.73, 37.98], [24.4, 36.6], [25.6, 35.2], [27.2, 33.6], [28.8, 32.2], [29.92, 31.2]] },
  { from: 14, to: 16, pts: [[29.92, 31.2], [27.0, 31.3], [24.0, 32.0], [21.0, 32.2], [19.5, 30.6], [16.5, 31.2], [13.2, 32.8], [11.0, 33.6], [10.3, 35.4], [10.2, 36.85]] },
  { from: 16, to: 15, pts: [[10.2, 36.85], [8.8, 36.6], [7.2, 36.7], [5.2, 36.6], [3.6, 36.7], [2.2, 36.55]] },
  { from: 15, to: 26, pts: [[2.2, 36.55], [4.6, 38.0], [7.4, 39.4], [9.9, 40.6], [11.6, 41.4], [12.5, 41.9]] },
].filter(r => ORDER.includes(r.from) && ORDER.includes(r.to));
export const SEA_LANES = [
  [[16.2, 42.4], [18.0, 41.6], [19.6, 40.6], [17.6, 41.2]],
  [[26.2, 40.0], [27.8, 40.4], [28.9, 40.9], [27.4, 40.7]],
  [[21.2, 36.4], [23.2, 35.6], [25.0, 35.2], [23.4, 36.1]],
  [[4.0, 39.6], [6.2, 40.4], [8.0, 40.0], [6.0, 39.2]],
  [[13.0, 35.2], [15.4, 34.6], [17.6, 34.9], [15.2, 35.6]],
];
export const CHAPTER_COLOR = COLORS;

const COMMANDERS = {
  africa: { name: 'Jugurtha', title: 'king of Numidia', look: { skin: '#9A6A44', hair: '#1A1410', hairStyle: 'short', beard: 'full', head: 'diadem', cloth: '#B5483A', trim: '#E3C76A', band: '#B5483A' },
    taunts: ['Rome is a city for sale. I have the receipts.', 'My horsemen were gone before your scouts woke.', 'Carthage fell once. The sand did not.', 'You count cohorts. I count wells.'], surrender: 'The grain coast is yours. Guard it better than the Senate guards its honour.' },
  mauretania: { name: 'Tacfarinas', title: 'warlord of the Musulamii', look: { skin: '#A8744C', hair: '#2A1C14', hairStyle: 'wild', beard: 'full', head: 'none', cloth: '#6B4A7A', trim: '#D9A441', band: '#6B4A7A' },
    taunts: ['I learned war in your auxiliaries. Thank you for the lessons.', 'The Atlas has more passes than you have maps.', 'Seven years, four proconsuls. Next.', 'Your column is long, legionary, and the day is hot.'], surrender: 'The mountain roads are yours. They will not stay quiet.' },
};
const ENEMIES = {
  africa: { unit: 'caetratus', color: '#B5483A', trim: '#E3C76A', skin: '#9A6A44', name: 'Numidian light horse' },
  mauretania: { unit: 'warrior', color: '#6B4A7A', trim: '#D9A441', skin: '#A8744C', name: 'the Musulamii raiders' },
};

// Generator questions join the chapter pools (three entries per generator, materialised with a fresh seed each pick).
// The midterm course's generators serve chapters 8 to 13; the final's own generators serve the new chapters.
const GENERATORS = Object.assign({}, MID_GENERATORS, FINAL_GENERATORS);
function generate(q, seed) { return FINAL_GENERATORS[q.generator] ? finalGenerate(q, seed) : midGenerate(q, seed); }
if (!CONTENT._generatorsAdded) {
  const byChapter = new Map(CONTENT.chapters.map(ch => [ch.chapter, ch]));
  const conceptChapter = new Map(); for (const ch of CONTENT.chapters) for (const c of ch.concepts) conceptChapter.set(c.id, ch.chapter);
  for (const [name, g] of Object.entries(GENERATORS)) for (let k = 1; k <= 3; k++) {
    const concept = `fin201f-${g.concept}`; const ch = byChapter.get(conceptChapter.get(concept));
    if (ch) ch.questions.push({ id: `fin201f-g-${name}-${k}`, concept, also: [], type: 'gen', generator: name, angle: 'calc', difficulty: g.difficulty, stem: `[${name} generator]`, options: [], answer: 0, explanation: '', source: 'generated', oneShot: k === 3 && g.multistep ? true : false });
  }
  CONTENT._generatorsAdded = true;
}
registerScenes(FIN_SCENES);
registerScenes(FINAL_SCENES);
registerCommanders(EAST_COMMANDERS);
registerCommanders(COMMANDERS);
registerEnemies(EAST_ENEMIES);
registerEnemies(ENEMIES);

const PLAN = [
  { day: 'First: the final part (60% of the marks)', items: [
    ['Campaign: Chapters 24 and 25 (forwards, futures, options)', 'Long or short, hedge or speculate, payoff versus profit. Then the two-step binomial price until you can do it cold: it was the 10-mark question on the practice paper.'],
    ['Campaign: Chapter 14 (cost of capital)', 'Preferred = dividend ÷ price. Ordinary shares = CAPM. Debt = today\'s yield × (1 − tax). Then weight them at market values.'],
    ['Campaign: Chapter 16 (capital structure)', 'Interest tax shield = debt × tax rate. Value of the stock after a debt-funded buyback. Return on equity afterwards. M&M with and without taxes.'],
    ['Campaign: Chapters 15 and 26 (raising capital, personal finance)', 'Mostly two-mark multiple choice straight from the slides: pre-money valuation, covenants, Dutch auctions, rights, OPD, the Smith Manoeuvre, the biases.'],
  ] },
  { day: 'Then: prove it', items: [
    ['Final Exam Simulation #1 (36 questions, 2 hours)', 'The real shape: 25 multiple choice at 2 marks, ten 4-mark answer boxes, one 10-mark problem; 20% / 20% / 60% by part. Review every miss.'],
    ['Smart Drill: "The final part" until no pursuits remain', 'Every miss opens a pursuit: three more questions on that concept from other angles.'],
    ['Formula Vault', 'Know which formulas the sheet gives you (WACC, M&M II, the betas, u, d, p, Black–Scholes) and which you carry in your head.'],
  ] },
  { day: 'Then: the two midterms again (20% each)', items: [
    ['Smart Drill: "Midterm 2 topics"', 'Gordon growth, NPV and IRR, CCA tax shield, break-evens, portfolio σ, CAPM. You have done these: let the drill find what faded.'],
    ['Smart Drill: "Midterm 1 topics"', 'PV and FV, annuities, loan balance and amortization, APR and EAR, real versus nominal, bond price and duration.'],
    ['Final Exam Simulation #2', 'Target 85% or better. Then Weak Spot Hunter on whatever it exposed.'],
  ] },
  { day: 'Exam day', items: [
    ['15-minute Blitz warm-up', 'Definitions and one-line calculations only. Calculator ready, de-programmed.'],
    ['Skim the Formula Vault', 'Given formulas you will see on the sheet; memorised ones you must carry in.'],
    ['In the paper', 'Two marks a multiple choice, four a box, ten for the long one: about 72 seconds a mark. Show your working, the boxes earn part marks.'],
  ] },
];

export const PACK = {
  id: 'fin201f',
  math: true,              // formulas: inline typesetting is opt-in per pack (app/math.js)
  title: 'FIN 201 Final',
  name: 'Imperium',
  sub: 'Final · cumulative · all 16 chapters',
  content: CONTENT,
  order: ORDER,
  chapterMeta(num) { const m = META[num] || {}; return { icon: m.icon || 'seal', scene: m.scene || 'italia', roman: ROMAN[num] || String(num) }; },
  geo: { order: ORDER, prov: PROV, roads: ROADS, seaLanes: SEA_LANES, ridges: RIDGES, roman: ROMAN, colors: COLORS, title: 'IMPERIUM FINANCE', subtitle: 'ORBIS ROMANUS', seaLabels: [['MARE INTERNUM', 18.6, 34.9], ['PONTUS EUXINUS', 33.5, 43.2], ['OCEANUS', -8.4, 47.0]] },
  exam: { date: '2026-12-22T09:00', title: 'Final Exam Simulation', short: 'Final', sizes: [12, 18, 36], defaultN: 36, paces: [[150, '2.5 min / Q'], [200, 'Real pace: 2 hours'], [260, '4.3 min / Q'], [0, 'Untimed']], defaultPer: 200,
    tip: 'The real paper: 2 hours, 100 marks, formula and table sheets provided. About 25 multiple choice at 2 marks, ten answer boxes at 4 marks and one 10-mark problem. The simulator draws 20% from the Midterm 1 topics, 20% from the Midterm 2 topics and 60% from the final part, as the professor announced.',
    format: { minutes: 120, marks: 100, mc: 25, mcMarks: 2, numeric: 11, numericMarks: 50, weights: { 1: 0.03, 5: 0.06, 6: 0.05, 7: 0.06, 8: 0.05, 9: 0.04, 10: 0.04, 11: 0.02, 12: 0.025, 13: 0.025, 14: 0.145, 15: 0.085, 16: 0.145, 24: 0.055, 25: 0.11, 26: 0.06 } } },
  boss: { n: 20, pass: 0.85 },
  parts: PARTS,
  fronts: [1, 8, 24],                       // one open front per part: Britannia, Illyricum, Asia
  carry: { from: 'fin201', chapters: [8, 9, 10, 11, 12, 13] },   // the Midterm 2 record can come across (app/carry.js)
  copy: {
    chapters: 'Sixteen chapters, one province each: the whole empire, ending with the march on Rome.',
    cohorts: 'sixteen cohorts',
    welcome: 'The final is cumulative: 60% on the final part (derivatives, cost of capital, capital structure, raising capital, personal finance), 20% on each midterm\'s topics.',
  },
  plan: PLAN,
  learn: 'cards',          // one short card per concept instead of the six-slide lesson
  vault: true,             // Formula Vault page
  generators: GENERATORS,
  generate,
  legacy: { exportType: null },
};
