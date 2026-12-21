// FIN 201 Midterm 2 course pack: the eastern campaign. Six provinces from the Adriatic to Antioch, one per chapter
// (8 Illyricum, 9 Pannonia, 10 Dacia, 11 Thracia, 12 Cappadocia, 13 Syria). Content in data.js (tools/build_fin201.py).
import { CONTENT } from './data.js';
import { RIDGES } from '../../geo.js';
import { registerScenes } from '../../scenes.js';
import { registerCommanders } from '../../commanders.js';
import { registerEnemies } from '../../battle.js';
import { FIN_SCENES } from './scenes.js';
import { GENERATORS, generate, generatorQuestions } from './generators.js';
import { PROV, ROADS, SEA_LANES, COMMANDERS, ENEMIES } from './east.js';

const ALL_ORDER = [8, 9, 10, 11, 12, 13];
/** Chapters present in the bundle, in campaign order (a partial build still gives a working map). */
export const ORDER = ALL_ORDER.filter(n => CONTENT.chapters.some(c => c.chapter === n));
export const ROMAN = { 8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII', 13: 'XIII' };
const META = {
  8: { icon: 'chart', scene: 'illyricum' },
  9: { icon: 'scale', scene: 'pannonia' },
  10: { icon: 'crate', scene: 'dacia' },
  11: { icon: 'eye', scene: 'thracia' },
  12: { icon: 'hourglass', scene: 'cappadocia' },
  13: { icon: 'ballista', scene: 'syria' },
};
const COLORS = { 8: '#2E6F8E', 9: '#8A2A1E', 10: '#B5623A', 11: '#4F6A3F', 12: '#7A4A1E', 13: '#2F8F8A' };

export { PROV, ROADS, SEA_LANES };
export const CHAPTER_COLOR = COLORS;

// Generator questions join the chapter pools (three entries per generator, materialised with a fresh seed each pick).
if (!CONTENT._generatorsAdded) {
  const byChapter = new Map(CONTENT.chapters.map(ch => [ch.chapter, ch]));
  const conceptChapter = new Map(); for (const ch of CONTENT.chapters) for (const c of ch.concepts) conceptChapter.set(c.id, ch.chapter);
  for (const gq of generatorQuestions('fin201')) { const ch = byChapter.get(conceptChapter.get(gq.concept)); if (ch) ch.questions.push(gq); }
  CONTENT._generatorsAdded = true;
}
registerScenes(FIN_SCENES);
registerCommanders(COMMANDERS);
registerEnemies(ENEMIES);

const PLAN = [
  { day: 'Today', items: [
    ['Campaign: Chapter 8 (stocks)', 'Read each lesson card, pass the checkpoint. Gordon growth, non-constant growth and plowback growth are the exam’s favourites.'],
    ['Formula Vault: Chapter 8 and 9 formulas', 'Say which are given and which you must memorise. Drill each one once.'],
    ['Campaign: Chapter 9 (decision rules)', 'NPV, IRR, PI, payback, ARR: know the rule, the pros and the cons of each. Do the crossover drill.'],
    ['Smart Drill 30 Q (Unknown first)', 'Interleaved across what you have touched. Every miss opens a pursuit.'],
  ] },
  { day: 'Tomorrow', items: [
    ['Campaign: Chapter 10 (cash flows, CCA, salvage)', 'The heaviest numeric chapter: five tax categories, OCF, NWC, CCA schedule, PV of the tax shield, CF_AT on disposal.'],
    ['Campaign: Chapter 11 (what-ifs and real options)', 'Sensitivity vs scenario vs simulation vs NPV break-even; decision trees with the value of the option.'],
    ['Midterm 2 Simulation #1', 'Real format: MC plus numeric boxes, timed. Review every miss; drill the error types it diagnosed.'],
  ] },
  { day: 'Exam eve', items: [
    ['Campaign: Chapters 12 and 13 (risk, return, CAPM)', 'σ from states and history, two-asset σ_P, covariance and β, CAPM and the SML.'],
    ['Weak Spot Hunter until no pursuits remain', 'Then one more simulation. Target 90%+.'],
    ['Formula Vault pass, then sleep', 'Memorise the M formulas (OCF forms, CCA schedule, break-evens, DOL, β, reward-to-risk). No all-nighter.'],
  ] },
  { day: 'Exam day', items: [
    ['15-minute Blitz warm-up', 'Definitions and formula drills only. Calculator ready, de-programmed.'],
    ['Skim the Formula Vault', 'Given formulas you will see on the sheet; memorised ones you must carry in.'],
  ] },
];

export const PACK = {
  id: 'fin201',
  math: true,              // formulas: inline typesetting is opt-in per pack (app/math.js)
  title: 'FIN 201 Midterm',
  name: 'Imperium',
  sub: 'Midterm 2 · Chapters 8–13',
  content: CONTENT,
  order: ORDER,
  chapterMeta(num) { const m = META[num] || {}; return { icon: m.icon || 'seal', scene: m.scene || 'illyricum', roman: ROMAN[num] || String(num) }; },
  geo: { order: ORDER, prov: PROV, roads: ROADS, seaLanes: SEA_LANES, ridges: RIDGES, roman: ROMAN, colors: COLORS, title: 'IMPERIUM FINANCE', subtitle: 'EXPEDITIO ORIENTALIS', seaLabels: [['MARE ADRIATICUM', 16.5, 41.4], ['PONTUS EUXINUS', 33.5, 43.2], ['MARE INTERNUM', 27.0, 34.2]] },
  exam: { date: '2026-11-03T08:00', title: 'Midterm 2 Simulation', sizes: [10, 19, 30], defaultN: 19, paces: [[150, '2.5 min / Q'], [190, '3 min / Q'], [240, '4 min / Q'], [0, 'Untimed']], defaultPer: 190, tip: 'The real paper: about 13 multiple-choice at 4 marks plus 6 numeric answer boxes, 60 minutes, formula sheet provided. The simulator mixes both and weights stocks ~35%, capital budgeting ~40%, risk and return ~25%.', format: { minutes: 60, marks: 100, mc: 13, mcMarks: 4, numeric: 6, numericMarks: 48, weights: { 8: 0.35, 9: 0.14, 10: 0.18, 11: 0.08, 12: 0.12, 13: 0.13 } } },
  boss: { n: 20, pass: 0.85 },
  copy: {
    chapters: 'Six chapters, one province each: the eastern campaign from Salona to Antioch.',
    cohorts: 'six cohorts',
    welcome: 'Six chapters to conquer: stocks, decision rules, cash flows, project analysis, risk and return, and the CAPM.',
  },
  plan: PLAN,
  learn: 'cards',          // one short card per concept instead of the six-slide lesson
  vault: true,             // Formula Vault page
  generators: GENERATORS,
  generate,
  legacy: { exportType: null },
};
