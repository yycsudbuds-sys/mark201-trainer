// V3 Phase 3 unit checks (no browser, no network): the ladder of thirty, what studying pays, laurel proofs, the
// market's prices and keys. Run: node tools/economy_test.mjs
import { RANKS, TIERS, TOP_RANK, rankForXp, stepsBetween, stepTitle, opensTier, OLD_LEVELS, oldLevelForXp, OLD_TOP_XP, roman } from '../app/ranks.js';
import { EARN, rankReward, rankEntries, TIER_LAURELS, LAURELS, rewardShare, RARITIES, priceInBand, MARKET_DAY } from '../app/economy.js';
import { LEVELS, levelForXp, masteryLevel } from '../app/engine.js';
import { laurelProofs, allLaurelProofs, proofConceptId, simulationCounts, honourProofs } from '../app/laurels.js';
import { featured, priceOf, purchaseEntries, earnedIds, withEarned, stateOf, setBonusEntries, cheapest } from '../app/market.js';
import { CATALOGUE, LEGACY_IDS, item, loadout, SETS, setItems } from '../app/catalogue.js';
import { pay, shareBefore, answerPay, payText, orderPay } from '../app/earn.js';

let pass = 0, fail = 0;
const ok = (cond, label, extra = '') => { if (cond) { pass++; console.log('PASS', label); } else { fail++; console.log('FAIL', label, extra); } };
// flags are read from localStorage: give this process one, so both settings can be checked
const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const flags = o => localStorage.setItem('imperium.flags.v1', JSON.stringify(o));
const OFF = { ranks30: false, wallet: false, mercatus: false }, ON = { ranks30: true, wallet: true, mercatus: true };

// ---- the ladder
ok(RANKS.length === 30 && TIERS.length === 6 && TOP_RANK === 30, 'thirty ranks in six tiers');
ok(RANKS.every((r, i) => r.number === i + 1 && (i === 0 ? r.xp === 0 : r.xp > RANKS[i - 1].xp)), 'thresholds rise, rank 1 starts at 0');
ok(RANKS[0].title === 'Probatus' && RANKS[29].title === 'Augustus' && RANKS[29].xp === 470000 && RANKS[17].title === 'Legatus Legionis', 'the approved names and thresholds');
ok(new Set(RANKS.map(r => r.title)).size === 30, 'no two ranks share a name');
{ let bad = 0; for (let xp = 0; xp <= 1200000; xp += 37) { const r = rankForXp(xp); if (!(r.index >= 0 && r.number === r.index + 1 && typeof r.title === 'string' && r.next && r.next.xp > xp && r.progress >= 0 && r.progress <= 1)) bad++; } ok(bad === 0, 'rankForXp keeps the old return shape at every XP up to 1.2 million', bad); }
ok(rankForXp(469999).number === 29 && rankForXp(470000).number === 30 && rankForXp(569999).number === 30 && rankForXp(570000).number === 31 && rankForXp(570000).label === 'Augustus · Triumph I' && rankForXp(870000).triumphs === 4, 'after Augustus: one Triumph per 100,000 XP, shown as a numeral');
ok(roman(4) === 'IV' && roman(38) === 'XXXVIII' && stepTitle(34) === 'Triumph IV' && stepTitle(8) === 'Optio', 'numerals and step names');
ok(JSON.stringify(stepsBetween(4400, 6100)) === '[8,9]' && stepsBetween(100, 120).length === 0, 'steps passed between two XP totals');
ok([6, 11, 16, 21, 26].every(opensTier) && ![1, 2, 5, 7, 30, 31].some(opensTier), 'a new tier opens at ranks 6, 11, 16, 21 and 26');
{ let down = 0, prev = 0; for (let xp = 0; xp < 600000; xp += 500) { const n = rankForXp(xp).number; if (n < prev) down++; prev = n; } ok(down === 0, 'more XP never lowers a rank'); }
ok(OLD_LEVELS.length === LEVELS.length && OLD_LEVELS.every((l, i) => l.xp === LEVELS[i].xp && l.title === LEVELS[i].title) && OLD_TOP_XP === 20000 && oldLevelForXp(4869).title === 'Centurio', 'the old ladder is kept as it was, for the Reform');

// ---- levelForXp: old ladder with the flag off, new with it on, same shape
flags(OFF); const a = levelForXp(4869);
ok(a.number === 6 && a.title === 'Centurio' && a.next.title === 'Primus Pilus', 'flag off: levelForXp is the old ladder, untouched');
flags(ON); const b = levelForXp(4869);
ok(b.number === 8 && b.title === 'Optio' && b.next.title === 'Signifer' && b.tier.name === 'Principales', 'flag on: levelForXp reads the ladder of thirty');
ok(['index', 'number', 'title', 'next', 'progress'].every(k => k in a && k in b), 'both readings carry index, number, title, next, progress');

// ---- rank rewards
ok(rankReward(2) === 50 && rankReward(18) === 450 && rankReward(30) === 750 && rankReward(34) === 750, 'a rank pays 25 x its number; a Triumph pays as rank 30');
{ const e = rankEntries('P', 1, 18); const den = e.filter(x => x.currency === 'denarii'), lau = e.filter(x => x.currency === 'laurels');
  ok(den.length === 17 && den.reduce((s, x) => s + x.delta, 0) === 4250 && lau.length === 3 && lau.every(x => x.delta === TIER_LAURELS), 'ranks 2 to 18 pay 4,250 denarii and three tiers of laurels');
  ok(new Set(e.map(x => x.idem_key)).size === e.length && JSON.stringify(rankEntries('P', 1, 18)) === JSON.stringify(e) && e[0].idem_key === 'rank:P:2', 'the keys are fixed by player and rank: asking twice pays once');
  ok(rankEntries('P', 18, 18).length === 0 && rankEntries('P', 17, 18).length === 1, 'only the steps actually passed are paid'); }

// ---- what studying pays
flags(OFF);
ok(pay('answer') === 1 && pay('pursuit') === 5 && pay('standard') === 20 && pay('conquest') === 50 && pay('simulationPerCorrect') === 1, 'flag off: every amount is what it was before Phase 3');
ok(answerPay({ correct: true }) === 1 && answerPay({ correct: true, wager: 3 }) === 4 && answerPay({ correct: false, wager: 3 }) === -3 && answerPay({ correct: true, favor: true }) === 2 && answerPay({ correct: true, wager: 2, favor: true }) === 6 && answerPay({ correct: false }) === 0, 'flag off: answers, wagers and the Favor pay as before');
const mastered = { a: [[1, 'q1', 'define', 1, 1, 0], [2, 'q2', 'apply', 1, 1, 0], [3, 'q3', 'compare', 1, 2, 0], [4, 'q4', 'define', 1, 2, 0]], seen: 1, box: 4, due: 9e15, pursuit: null, lastAsk: 0 };
ok(masteryLevel(mastered) === 4, 'the test concept is Mastered by the engine\'s own rule');
const st = { concepts: { m: mastered, due: Object.assign({}, mastered, { due: 5 }), hunted: Object.assign({}, mastered, { pursuit: { need: 3 } }), weak: { a: [[1, 'q', 'define', 0, 1, 0]], seen: 1, box: 0, due: 0, pursuit: null, lastAsk: 0 } } };
ok(shareBefore(st, { concept: 'm' }, 1000) === 1, 'flag off: no quarter rule');
flags(ON);
ok(pay('answer') === EARN.answer && pay('pursuit') === EARN.pursuit && pay('conquest') === EARN.conquest, 'flag on: amounts come from economy.js');
ok(shareBefore(st, { concept: 'm' }, 1000) === 0.25, 'Mastered and not due: a quarter');
ok(shareBefore(st, { concept: 'due' }, 1000) === 1 && shareBefore(st, { concept: 'weak' }, 1000) === 1 && shareBefore(st, { concept: 'never-seen' }, 1000) === 1, 'due, weak and new concepts: full pay');
ok(masteryLevel(st.concepts.hunted) < 4 && shareBefore(st, { concept: 'hunted' }, 1000) === 1, 'a concept under pursuit: full pay');
ok(rewardShare({ level: 4, due: false, pursuit: false }) === 0.25 && rewardShare({ level: 4, due: true }) === 1 && rewardShare({ level: 3, due: false }) === 1, 'rewardShare is the one rule');
ok(answerPay({ correct: true, share: 1 }) === EARN.answer && answerPay({ correct: true, share: 0.25 }) === EARN.answer / 4 && answerPay({ correct: false, wager: 2, share: 0.25 }) === -2 && answerPay({ correct: true, wager: 3, share: 0.25 }) === (EARN.answer + 3) / 4, 'a wager on a Mastered, resting concept wins a quarter and loses in full: no farming');
ok(payText(2) === '+2' && payText(0.5) === '+½' && payText(-3).endsWith('3') && payText(1.25) === '+1¼' && payText(0) === '', 'rewards are written for a person');
{ const day = 150 * 0.8 * EARN.answer + 3 * EARN.pursuit + 60 + 2 * EARN.standard; ok(day >= 300 && day <= 600, 'an active day (150 answers at 80%, three pursuits, the daily orders, two standards) earns 300 to 600 denarii', day); }

// ---- laurels: one per proof, for ever
{ const state = { concepts: { 'fin201f-c08-npv': mastered, 'fin201f-c24-forward': mastered, 'fin201f-c01-agency': st.concepts.weak },
    campaign: { bosses: { 8: { cleared: 5 }, 9: { cleared: 0 }, 24: { cleared: 7 } } },
    exams: [{ t: 111, n: 36, answered: 36, correct: 31 }, { t: 222, n: 36, answered: 36, correct: 30 }, { t: 333, n: 5, answered: 5, correct: 5 }, { t: 444, n: 36, answered: 20, correct: 20 }] };
  const p = laurelProofs('P', 'fin201f', state); const sum = r => p.filter(x => x.reason === r).reduce((s, x) => s + x.delta, 0);
  ok(sum('mastered') === 2 * LAURELS.mastered && sum('chapter') === 2 * LAURELS.chapter && sum('simulation') === LAURELS.simulation, 'one laurel per Mastered concept, three per chapter conquered, five per simulation at 85% or better', JSON.stringify(p.map(x => x.idem_key)));
  ok(simulationCounts({ t: 1, n: 36, answered: 36, correct: 31 }) && !simulationCounts({ t: 1, n: 36, answered: 36, correct: 30 }) && !simulationCounts({ t: 1, n: 5, answered: 5, correct: 5 }) && !simulationCounts({ t: 1, n: 36, answered: 20, correct: 20 }), 'a simulation counts when finished, at least ten questions, and 85% or better');
  ok(proofConceptId('fin201f', 'fin201f-c08-npv') === 'fin201-c08-npv' && proofConceptId('fin201f', 'fin201f-c24-forward') === 'fin201f-c24-forward' && proofConceptId('mark201', 'mark201-c07-x') === 'mark201-c07-x', 'the six chapters shared by FIN 201 Midterm and Final are filed under one id');
  const both = allLaurelProofs('P', new Map([['fin201', { concepts: { 'fin201-c08-npv': mastered } }], ['fin201f', state]]));
  ok(both.filter(x => x.reason === 'mastered').length === 2, 'the same concept Mastered in both finance courses earns one laurel, not two');
  ok(new Set(p.map(x => x.idem_key)).size === p.length && p.every(x => x.currency === 'laurels' && x.delta > 0 && x.idem_key.startsWith('laurel:')), 'every proof has its own key'); }

// ---- the catalogue and the market
ok(CATALOGUE.length >= 120 && new Set(CATALOGUE.map(i => i.slot)).size === 20, `at least 120 goods across 20 slots (${CATALOGUE.length})`);
ok(LEGACY_IDS.every(id => item(id)) , 'every item id sold before Phase 3 is still in the catalogue');
ok(CATALOGUE.filter(i => !i.base && !i.earned).every(i => priceInBand(i.rarity, i.price, i.laurels || 0)), 'every price sits in its rarity band');
{ const d1 = featured('2026-12-21'), d1b = featured('2026-12-21'), d2 = featured('2026-12-22');
  ok(d1.length === MARKET_DAY.items && d1.map(i => i.id).join() === d1b.map(i => i.id).join() && d1.map(i => i.id).join() !== d2.map(i => i.id).join() && d1.every(i => !i.base && !i.earned), 'Market Day: six goods for sale, the same for everyone on a day, different the next');
  const f = d1[0], pr = priceOf(f, '2026-12-21'); ok(pr.featured && pr.was === f.price && pr.denarii === Math.max(1, Math.round(f.price * 0.8)) && priceOf(f, '2026-12-22').denarii === (featured('2026-12-22').some(x => x.id === f.id) ? pr.denarii : f.price), 'a featured good is 20% off until midnight');
  const e = purchaseEntries('P', f, '2026-12-21'); ok(e[0].delta === -pr.denarii && e[0].idem_key === `buy:P:${f.id}` && e.every(x => x.delta < 0), 'a purchase has one key per player and item: it cannot be charged twice'); }
{ const leg = CATALOGUE.find(i => i.rarity === 'legendary' && !i.earned); const e = purchaseEntries('P', leg, null); ok(e.length === 2 && e[1].currency === 'laurels' && e[1].delta === -leg.laurels, 'a legendary good costs denarii and laurels'); }
{ const top = earnedIds({ rankNumber: 18, xpAtReform: 50445, conquests: 1 }), low = earnedIds({ rankNumber: 8, xpAtReform: 4869, conquests: 0 });
  ok(top.includes('title:oldimperator') && top.includes('frame:oldladder') && !low.includes('title:oldimperator') && !low.includes('frame:oldladder'), 'Imperator of the Old Ladder: only for those at the top of the old ladder on the day of the Reform');
  ok(!earnedIds({ rankNumber: 30, xpAtReform: null, conquests: 9 }).includes('title:oldimperator'), 'a player who joins after the Reform can never get the old-ladder marks');
  const owned = ['crest:gold']; const w = withEarned(owned, { rankNumber: 18, xpAtReform: 50445, conquests: 1 });
  ok(w.includes('crest:gold') && w.length > owned.length && withEarned(w, { rankNumber: 18, xpAtReform: 50445, conquests: 1 }) === w, 'earned goods are added to what is owned, never taken away, and only once');
  ok(CATALOGUE.filter(i => i.earned).every(i => typeof i.earned.how === 'string' && i.earned.how.length > 8), 'every earned-only good says how it is earned'); }
{ const cos = { owned: ['crest:gold'], equipped: { crest: 'gold', cloak: 'purple' } }; const lo = loadout(cos);
  ok(lo.crest.id === 'crest:gold' && lo.cloak.base === true && stateOf(item('crest:gold'), cos) === 'equipped' && stateOf(item('cloak:purple'), cos) === 'sale', 'an equipped item shows only if it is owned; old equipped keys keep their meaning');
  ok(Number.isFinite(cheapest(cos, '2026-12-21')) && cheapest(cos, '2026-12-21') >= 80, 'there is always something a new player can save for'); }
{ const s = SETS[0]; const all = setItems(s.key).map(i => i.id); const e = setBonusEntries('P', all);
  ok(e.some(x => x.idem_key === `set:P:${s.key}` && x.delta > 0) && !setBonusEntries('P', all.slice(1)).some(x => x.idem_key === `set:P:${s.key}`), 'a set pays its bonus once, when the last piece is owned'); }
ok(Object.keys(RARITIES).join() === 'common,rare,epic,legendary', 'four rarities');

// honours pay denarii once per honour and course; daily orders read their amounts from the economy file
{
  const courses = new Map([['mark201', { achievements: { first: 1700000000000, streak3: 1700000000001, never: 0 } }], ['fin201', { achievements: { first: 1700000000002 } }], ['empty', {}]]);
  const hp = honourProofs('P', courses);
  ok(hp.length === 3 && hp.every(e => e.currency === 'denarii' && e.delta === EARN.honour && e.reason === 'honour'), 'honours: one entry per honour held, per course, none for an honour not earned', JSON.stringify(hp.map(e => e.idem_key)));
  ok(new Set(hp.map(e => e.idem_key)).size === 3 && hp[0].idem_key === 'honour:P:mark201:first' && JSON.stringify(honourProofs('P', courses)) === JSON.stringify(hp), 'honours: fixed keys, the same on every call (so they pay once)');
  ok(honourProofs('P', { mark201: { achievements: { 'bad key with spaces': 1 } } }).length === 0 && honourProofs('P', null).length === 0, 'honours: a malformed record yields nothing');
  ok(EARN.firstOfDay === undefined && Object.keys(EARN.orders).join() === 'answer25,pursuit1,standard1,skirmish1', 'no reward is listed that the game does not pay');
  flags({ wallet: true }); const on = orderPay('answer25', 15) === EARN.orders.answer25 && orderPay('unknown', 7) === 7; flags({ wallet: false }); const off = orderPay('answer25', 15) === 15 && orderPay('standard1', 20) === 20;
  ok(on && off, 'daily orders pay what the economy file says under the wallet, and what they always paid without it');
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) { console.log('economy test FAILED'); process.exit(1); }
console.log('economy test passed');
