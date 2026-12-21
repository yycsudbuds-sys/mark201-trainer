// FIN 201 FINAL generators, part 3 (chapters 24, 25, 14, 16, 15, 26). Same contract as the midterm generators:
// make(r) takes a seeded random source and returns { stem, givens, answer, unit, tolerance, steps, solution,
// keystrokes, errors }. tools/verify_fin201f_part3.py recomputes every answer and step from `givens` independently.
import { ri, rs, pick, R2, R4, money, money0, firm, person, PEOPLE, normCdf, tol$, tolPct, tolRatio, step, err } from './gen_kit.js';

// ---- local helpers
const sgn = r => (r() < 0.5 ? -1 : 1);
const rnd = (x, st) => Math.round(Math.round(x / st) * st * 1e6) / 1e6;              // round to a price grid
const mv = (r, lo = 3, hi = 15) => sgn(r) * rs(r, lo, hi, 0.5) / 100;                 // a random move of lo..hi %
const S6 = x => Number(Number(x).toPrecision(6));
const num = x => Number(x).toLocaleString('en-CA', { maximumFractionDigits: 6 });
const f6 = x => num(S6(x));                                                            // 6 significant figures
const p6 = x => `${f6(x)}%`;
const m2 = x => money(x);
const d6 = x => (x < 0 ? '−$' : '$') + f6(Math.abs(x));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const poss = name => (name.endsWith('s') ? `${name}’` : `${name}’s`);                     // Textiles’, Rail’s
const tolBig = a => ({ abs: Math.max(0.05, R4(Math.abs(a) * 0.001)) });
const tolM = a => (Math.abs(a) >= 1000 ? tolBig(a) : tol$);
const af = (R, N) => (1 - Math.pow(1 + R, -N)) / R;                                    // annuity factor, R decimal
const sum = a => a.reduce((s, x) => s + x, 0);
/** Error-library entries that differ from the answer (same rule as generate()) and from each other. */
function keep(ans, tol, list) {
  const t = tol || {}; const lim = Math.max(t.abs || 0, t.rel ? Math.abs(ans) * t.rel : 0, Math.abs(ans) * 0.004 + 0.005);
  const out = [];
  for (const e of list) if (e && Number.isFinite(e.value) && Math.abs(e.value - ans) > lim + 1e-9 && !out.some(o => Math.abs(o.value - e.value) < 1e-9)) out.push(e);
  return out.slice(0, 4);
}
function shuffle(r, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- Chapter 24: futures and forwards
const COMMS = [
  { name: 'WTI crude oil', unit: 'barrel', pl: 'barrels', size: 1000, lo: 58, hi: 92, st: 0.01 },
  { name: 'Brent crude oil', unit: 'barrel', pl: 'barrels', size: 1000, lo: 62, hi: 96, st: 0.01 },
  { name: 'canola', unit: 'tonne', pl: 'tonnes', size: 20, lo: 560, hi: 760, st: 0.1 },
  { name: 'gold', unit: 'troy ounce', pl: 'troy ounces', size: 100, lo: 1900, hi: 2700, st: 0.1 },
  { name: 'silver', unit: 'troy ounce', pl: 'troy ounces', size: 5000, lo: 22, hi: 34, st: 0.01 },
  { name: 'wheat', unit: 'bushel', pl: 'bushels', size: 5000, lo: 5.2, hi: 7.8, st: 0.01 },
  { name: 'natural gas', unit: 'MMBtu', pl: 'MMBtu', size: 10000, lo: 2.2, hi: 4.8, st: 0.01 },
];
const PRODUCER = { 'WTI crude oil': 'an Alberta oil producer', 'Brent crude oil': 'an offshore oil producer', canola: 'a Saskatchewan canola farm', gold: 'a Yukon gold miner', silver: 'a BC silver miner', wheat: 'a Manitoba wheat farm', 'natural gas': 'a natural gas producer' };
const USER = { 'WTI crude oil': 'a refinery', 'Brent crude oil': 'a refinery', canola: 'a canola crusher', gold: 'a jewellery maker', silver: 'a solar-panel maker', wheat: 'a flour mill', 'natural gas': 'a fertiliser plant' };
const strikeStep = c => (c.hi < 10 ? 0.05 : c.hi < 100 ? 0.5 : 5);

const CH24 = {
  fwd_payoff: { concept: 'c24-forward-contract', difficulty: 1, make(r) {
    const c = pick(r, COMMS), side = pick(r, ['long', 'short']), m = pick(r, [3, 6, 9, 12]), who = firm(r);
    const F0 = rs(r, c.lo, c.hi, c.st), ST = rnd(F0 * (1 + mv(r)), c.st), Q = c.size * ri(r, 2, 12);
    const s = side === 'long' ? 1 : -1, per = s * (ST - F0), pay = per * Q, ans = R2(pay), tol = tolM(ans);
    return { stem: `${who} takes a ${side} position in a forward contract to ${side === 'long' ? 'buy' : 'sell'} ${num(Q)} ${c.pl} of ${c.name} in ${m} months at a forward price of ${m2(F0)} per ${c.unit}. At delivery the spot price is ${m2(ST)} per ${c.unit}. What is the payoff of the forward contract to ${who} at delivery? Answer in dollars (negative for a loss).`,
      givens: { side, m, F0, ST, Q }, answer: ans, unit: '$', tolerance: tol,
      steps: [step(`Payoff per ${c.unit}: ${side === 'long' ? 'S_T − F_0' : 'F_0 − S_T'}`, per, '$', tol$), step('Payoff = payoff per unit × quantity', pay, '$')],
      solution: [`${cap(side)} forward payoff per ${c.unit} = ${side === 'long' ? `S_T − F_0 = ${m2(ST)} − ${m2(F0)}` : `F_0 − S_T = ${m2(F0)} − ${m2(ST)}`} = ${m2(per)}`, `Payoff = ${m2(per)} × ${num(Q)} = ${m2(pay)}: the ${side} side ${pay >= 0 ? 'gains' : 'loses'} because the spot price ended ${ST > F0 ? 'above' : 'below'} the forward price.`],
      keystrokes: [side === 'long' ? `(${ST} − ${F0}) × ${Q} =` : `(${F0} − ${ST}) × ${Q} =`],
      errors: keep(ans, tol, [err('short-forward-sign', 'Used the other side’s payoff', -pay, `A ${side} forward gains when the price ${side === 'long' ? 'rises' : 'falls'}: the payoff is ${side === 'long' ? 'S_T − F_0' : 'F_0 − S_T'} per unit.`), err('per-unit-only', 'Reported the payoff per unit only', per, `Multiply by the ${num(Q)} ${c.pl} in the contract.`), err('spot-value', 'Reported the value of the goods at the spot price', ST * Q, 'A forward’s payoff is the price difference times the quantity, not the value of the goods.')]) };
  } },
  fut_hedge_outcome: { concept: 'c24-hedge-contracts-outcome', difficulty: 2, multistep: true, make(r) {
    const c = pick(r, COMMS), role = pick(r, ['producer', 'user']), m = pick(r, [2, 3, 4, 5, 6, 9]), N = ri(r, 3, 40);
    const size = c.size, Q = N * size, F0 = rs(r, c.lo, c.hi, c.st), ST = rnd(F0 * (1 + mv(r)), c.st);
    const prod = role === 'producer', fut = (prod ? F0 - ST : ST - F0) * Q, spot = ST * Q, net = prod ? spot + fut : spot - fut;
    const ans = R2(net), tol = tolBig(ans), who = prod ? PRODUCER[c.name] : USER[c.name];
    return { stem: `${cap(who)} will ${prod ? 'sell' : 'buy'} ${num(Q)} ${c.pl} of ${c.name} in ${m} months. It hedges the full amount with futures contracts (${num(size)} ${c.pl} per contract) at a futures price of ${m2(F0)} per ${c.unit}. When the hedge is closed out at delivery, the spot and futures prices are both ${m2(ST)} per ${c.unit}. What is the net ${prod ? 'revenue from the sale' : 'cost of the purchase'}, including the gain or loss on the futures? Answer in dollars.`,
      givens: { role, m, Q, size, F0, ST }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Number of contracts = quantity ÷ contract size', N, '', { abs: 0.5 }), step(`Futures gain (+) or loss (−) on the ${prod ? 'short' : 'long'} position`, fut, '$'), step(prod ? 'Spot sale proceeds S_T × Q' : 'Spot purchase cost S_T × Q', spot, '$'), step(prod ? 'Net revenue = spot proceeds + futures gain' : 'Net cost = spot cost − futures gain', net, '$')],
      solution: [`A ${prod ? 'seller takes a short hedge (sells futures)' : 'buyer takes a long hedge (buys futures)'}: ${num(Q)} ÷ ${num(size)} = ${N} contracts.`, `Futures result = ${prod ? '(F_0 − S_T)' : '(S_T − F_0)'} × Q = ${prod ? `(${m2(F0)} − ${m2(ST)})` : `(${m2(ST)} − ${m2(F0)})`} × ${num(Q)} = ${m2(fut)}`, `Spot ${m2(ST)} × ${num(Q)} = ${m2(spot)}; net ${prod ? 'revenue' : 'cost'} = ${m2(net)} = F_0 × Q, the price locked in by the hedge.`],
      keystrokes: [`${F0} × ${Q} =`],
      errors: keep(ans, tol, [err('futures-sign', 'Applied the futures result with the wrong sign', prod ? spot - fut : spot + fut, `The ${prod ? 'short' : 'long'} futures position gains when the price ${prod ? 'falls' : 'rises'}; it offsets the spot move.`), err('unhedged-value', 'Ignored the futures position', spot, 'The hedge result must be combined with the spot transaction.'), err('one-contract', 'Counted the futures result for one contract only', prod ? spot + fut / N : spot - fut / N, `The hedge uses ${N} contracts of ${num(size)} ${c.pl}.`)]) };
  } },
  fut_mtm_margin: { concept: 'c24-margin-marking-to-market', difficulty: 2, multistep: true, make(r) {
    const c = pick(r, COMMS), side = pick(r, ['long', 'short']), N = ri(r, 2, 10), size = c.size, F0 = rs(r, c.lo, c.hi, c.st);
    const F = []; let p = F0; for (let i = 0; i < 3; i++) { const dir = i < 2 ? sgn(r) : (p >= F0 ? 1 : -1); p = rnd(p * (1 + dir * rs(r, 0.5, 3, 0.25) / 100), c.st); F.push(p); }   // day 3 moves away from F_0
    const Q = N * size, M0 = Math.round(F0 * Q * rs(r, 0.12, 0.2, 0.01) / 100) * 100, s = side === 'long' ? 1 : -1;
    const d = [F[0] - F0, F[1] - F[0], F[2] - F[1]].map(x => s * x * Q), tot = sum(d), bal = M0 + tot, ans = R2(bal), tol = tolBig(ans), who = person(r);
    return { stem: `${who} ${side === 'long' ? 'buys' : 'sells'} ${N} ${c.name} futures contracts (${num(size)} ${c.pl} each) at ${m2(F0)} per ${c.unit} and posts an initial margin of ${money0(M0)}. The settlement prices on the next three trading days are ${F.map(m2).join(', ')}. Ignoring margin calls and interest, what is the margin account balance after the third day’s marking to market? Answer in dollars.`,
      givens: { side, N, size, F0, F, M0 }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Day 1 marking to market', d[0], '$'), step('Day 2 marking to market', d[1], '$'), step('Day 3 marking to market', d[2], '$'), step('Balance = initial margin + daily amounts', bal, '$')],
      solution: [`Each day the ${side} position is marked to market: ${side === 'long' ? '(today − yesterday)' : '(yesterday − today)'} × ${num(Q)} ${c.pl} (${N} × ${num(size)}).`, `Daily amounts: ${d.map(m2).join(', ')}; total ${m2(tot)}, which equals ${side === 'long' ? `(${m2(F[2])} − ${m2(F0)})` : `(${m2(F0)} − ${m2(F[2])})`} × ${num(Q)}.`, `Balance = ${money0(M0)} + ${m2(tot)} = ${m2(bal)}`],
      keystrokes: [`${M0} + (${s > 0 ? `${F[2]} − ${F0}` : `${F0} − ${F[2]}`}) × ${Q} =`],
      errors: keep(ans, tol, [err('mtm-sign', `Marked the ${side} position with the wrong sign`, M0 - tot, `A ${side} futures position gains when the settlement price ${side === 'long' ? 'rises' : 'falls'}.`), err('one-contract', 'Marked one contract only', M0 + tot / N, `There are ${N} contracts of ${num(size)} ${c.pl}.`), err('mtm-wrong-reference', 'Measured every day against the original futures price', M0 + s * Q * ((F[0] - F0) + (F[1] - F0) + (F[2] - F0)), 'Each day is settled against the previous day’s settlement price, not the entry price.')]) };
  } },
  fut_spec_profit: { concept: 'c24-hedge-speculate-arbitrage', difficulty: 1, make(r) {
    const c = pick(r, COMMS), N = ri(r, 2, 20), size = c.size, m = pick(r, [3, 6, 9]), F0 = rs(r, c.lo, c.hi, c.st);
    const S0 = rnd(F0 * (1 - rs(r, 0.5, 2.5, 0.25) / 100), c.st), E = rnd(F0 * (1 + mv(r, 4, 15)), c.st), up = E > F0;
    const Q = N * size, per = Math.abs(E - F0), prof = per * Q, ans = R2(prof), tol = tolM(ans), who = person(r);
    return { stem: `${who}, a speculator with no exposure to ${c.name}, expects the price in ${m} months to be ${m2(E)} per ${c.unit}. Today the spot price is ${m2(S0)} and the ${m}-month futures price is ${m2(F0)} per ${c.unit}. ${who} trades ${N} futures contracts (${num(size)} ${c.pl} each) in the direction that profits if the forecast is right. What is the profit if the price at expiry is exactly ${m2(E)}? Answer in dollars.`,
      givens: { m, N, size, F0, S0, E }, answer: ans, unit: '$', tolerance: tol,
      steps: [step(`Profit per ${c.unit} = |E − F_0| on a ${up ? 'long' : 'short'} futures position`, per, '$', tol$), step('Profit = per unit × contracts × contract size', prof, '$')],
      solution: [`Expecting ${up ? 'a higher' : 'a lower'} price than the futures price, ${who} goes ${up ? 'long (buys)' : 'short (sells)'} futures: profit per ${c.unit} = ${up ? `${m2(E)} − ${m2(F0)}` : `${m2(F0)} − ${m2(E)}`} = ${m2(per)}.`, `Profit = ${m2(per)} × ${N} × ${num(size)} = ${m2(prof)}. Today’s spot price is irrelevant: the futures price is what the trade locks in.`],
      keystrokes: [`${up ? `(${E} − ${F0})` : `(${F0} − ${E})`} × ${N} × ${size} =`],
      errors: keep(ans, tol, [err('spot-for-futures', 'Measured the gain from today’s spot price', Math.abs(E - S0) * Q, 'A futures speculator earns the difference between the futures price and the price at expiry.'), err('spec-sign', 'Took the wrong side of the trade', -prof, `${up ? 'Rising' : 'Falling'} prices reward a ${up ? 'long' : 'short'} futures position.`), err('forgot-contract-size', 'Forgot the contract size', per * N, `Each contract covers ${num(size)} ${c.pl}.`)]) };
  } },
  fut_open_interest: { concept: 'c24-open-interest-volume', difficulty: 1, make(r) {
    const c = pick(r, COMMS), ask = pick(r, ['oi', 'volume']), OI0 = ri(r, 2000, 9000), oo = ri(r, 100, 600); let cc = ri(r, 50, 400); const tr = ri(r, 50, 500);
    if (cc === oo) cc += 7;
    const vol = oo + cc + tr, dOI = oo - cc, OI1 = OI0 + dOI, ans = ask === 'oi' ? OI1 : vol, tol = { abs: 0.5 };
    return { stem: `At the start of the day, open interest in a ${c.name} futures contract is ${num(OI0)} contracts. During the day ${oo} contracts trade between buyers and sellers who are both opening new positions, ${cc} contracts trade between buyers and sellers who are both closing existing positions, and ${tr} contracts trade where one side opens a new position while the other closes an existing one. What is the ${ask === 'oi' ? 'open interest at the end of the day' : 'trading volume for the day'}, in contracts?`,
      givens: { ask, OI0, oo, cc, tr }, answer: ans, unit: '', tolerance: tol,
      steps: [step('Change in open interest = positions opened − positions closed', dOI, '', tol), step(ask === 'oi' ? 'Open interest at the close' : 'Volume = every contract traded', ans, '', tol)],
      solution: [`Volume counts every contract traded: ${oo} + ${cc} + ${tr} = ${num(vol)}.`, `Open interest rises only when both sides open (${oo}) and falls only when both sides close (${cc}); transfers (${tr}) leave it unchanged: ${num(OI0)} + ${oo} − ${cc} = ${num(OI1)}.`],
      keystrokes: [ask === 'oi' ? `${OI0} + ${oo} − ${cc} =` : `${oo} + ${cc} + ${tr} =`],
      errors: keep(ans, tol, ask === 'oi'
        ? [err('oi-added-volume', 'Added the whole day’s volume to open interest', OI0 + vol, 'Only trades where both sides open new positions add to open interest.'), err('oi-transfers-counted', 'Counted the transfers as new positions', OI1 + tr, 'When one side opens and the other closes, a position just changes hands: open interest is unchanged.'), err('oi-closings-added', 'Added the closing trades instead of subtracting them', OI0 + oo + cc, 'Trades where both sides close reduce open interest.')]
        : [err('volume-net', 'Reported the change in open interest', dOI, 'Volume counts every contract traded, whatever its effect on open interest.'), err('volume-doubled', 'Counted each trade twice (buyer and seller)', 2 * vol, 'Each contract traded has a buyer and a seller but counts once in volume.'), err('volume-new-only', 'Counted only trades that open a position', oo + tr, 'Closing trades are part of the volume too.')]) };
  } },
  fut_carry_price: { concept: 'c24-futures-prices', difficulty: 2, make(r) {
    const c = pick(r, COMMS.filter(x => x.lo >= 20)), S0 = rs(r, c.lo, c.hi, c.st), R = rs(r, 2, 6, 0.25), m = pick(r, [3, 6, 9, 15, 18]);
    const stor = rnd(S0 * rs(r, 1, 3, 0.25) / 100, c.st), T = m / 12, fac = Math.pow(1 + R / 100, T), grown = S0 * fac, F0 = grown + stor, ans = R2(F0), tol = tolM(ans);
    return { stem: `The spot price of ${c.name} is ${m2(S0)} per ${c.unit}. The risk-free rate is ${R}% per annum (effective annual), and storing one ${c.unit} for ${m} months costs ${m2(stor)}, paid at the end of the period. Using the cost-of-carry relationship, what should the ${m}-month futures price be? Answer in dollars per ${c.unit}.`,
      givens: { S0, R, m, stor }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Growth factor (1 + R_F)^T', fac, '', { abs: 0.0005 }), step('S_0 (1 + R_F)^T', grown, '$', tolM(grown)), step('F_0 = S_0 (1 + R_F)^T + storage', F0, '$', tol)],
      solution: [`T = ${m}/12 = ${f6(T)} years; (1 + ${R4(R / 100)})^${f6(T)} = ${f6(fac)}`, `S_0 (1 + R_F)^T = ${m2(S0)} × ${f6(fac)} = ${d6(grown)}`, `F_0 = ${d6(grown)} + ${m2(stor)} storage = ${m2(F0)}`],
      keystrokes: [`${S0} × ${R4(1 + R / 100)} yˣ (${m} ÷ 12) + ${stor} =`],
      errors: keep(ans, tol, [err('forgot-storage', 'Left out the storage cost', grown, 'Carrying a commodity costs storage as well as financing: add it.'), err('discounted', 'Discounted the spot price instead of compounding it', S0 / fac + stor, 'The futures price is the spot price carried forward: multiply by (1 + R_F)^T.'), err('full-year', 'Compounded for a full year', S0 * (1 + R / 100) + stor, `The contract runs ${m} months, so T = ${m}/12.`)]) };
  } },
  fut_basis_price: { concept: 'c24-basis-imperfect-hedge', difficulty: 3, multistep: true, make(r) {
    const role = pick(r, ['producer', 'user']), m = pick(r, [2, 3, 4, 6]), prod = role === 'producer', who = firm(r);
    const F0 = prod ? rs(r, 58, 92, 0.01) : rs(r, 5.2, 7.8, 0.01), F1 = rnd(F0 * (1 + mv(r)), 0.01);
    const b1 = prod ? -rs(r, 8, 18, 0.05) : sgn(r) * rs(r, 0.1, 0.5, 0.01), S1 = R2(F1 + b1), basis = S1 - F1;
    const g = prod ? F0 - F1 : F1 - F0, eff = prod ? S1 + g : S1 - g, ans = R2(eff), tol = tol$, u = prod ? 'barrel' : 'bushel';
    return { stem: prod
      ? `${who} produces Western Canadian Select (WCS) heavy crude and hedges a sale planned in ${m} months by shorting WTI crude oil futures at ${m2(F0)} per barrel. When the hedge is lifted, WTI futures trade at ${m2(F1)} and WCS sells in the spot market for ${m2(S1)} per barrel. What is the effective price received per barrel of WCS after the futures gain or loss? Answer in dollars per barrel.`
      : `${who} runs a feed mill that will buy local feed wheat in ${m} months. It hedges by buying wheat futures at ${m2(F0)} per bushel. When the hedge is lifted, wheat futures trade at ${m2(F1)} and the mill buys local feed wheat for ${m2(S1)} per bushel. What is the mill’s effective cost per bushel after the futures gain or loss? Answer in dollars per bushel.`,
      givens: { role, m, F0, F1, S1 }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Basis when the hedge is lifted, b = S − F', basis, '$', tol$), step(`Futures gain per ${u}: ${prod ? 'F_0 − F_1' : 'F_1 − F_0'}`, g, '$', tol$), step(prod ? 'Effective price = S_1 + futures gain' : 'Effective cost = S_1 − futures gain', eff, '$', tol$)],
      solution: [`Basis at close: b = ${m2(S1)} − ${m2(F1)} = ${m2(basis)} per ${u}.`, `Futures (${prod ? 'short' : 'long'}): ${prod ? `${m2(F0)} − ${m2(F1)}` : `${m2(F1)} − ${m2(F0)}`} = ${m2(g)} per ${u}.`, `Effective ${prod ? 'price' : 'cost'} = ${m2(S1)} ${prod ? '+' : '−'} (${m2(g)}) = F_0 + b = ${m2(eff)}. The hedge locks in the futures price plus the closing basis, so basis risk remains.`],
      keystrokes: [`${S1} ${prod ? '+' : '−'} (${prod ? `${F0} − ${F1}` : `${F1} − ${F0}`}) =`],
      errors: keep(ans, tol, [err('ignored-futures', 'Ignored the futures gain or loss', S1, 'The futures position is part of the hedge: include its gain or loss.'), err('futures-sign', 'Applied the futures result with the wrong sign', prod ? S1 - g : S1 + g, `A ${prod ? 'short' : 'long'} futures position gains when futures ${prod ? 'fall' : 'rise'}.`), err('assumed-perfect-hedge', 'Assumed the hedge locks in the futures price exactly', F0, 'With basis risk the result is F_0 plus the basis at close, not F_0.')]) };
  } },
  fx_forward_lock: { concept: 'c24-fx-hedging', difficulty: 2, make(r) {
    const fc = pick(r, ['USD', 'EUR']), role = pick(r, ['importer', 'exporter']), style = pick(r, ['cad', 'fc']), m = pick(r, [1, 2, 3, 6]), who = firm(r);
    const spot = fc === 'USD' ? rs(r, 1.3, 1.42, 0.0001) : rs(r, 1.42, 1.58, 0.0001), fwd = R4(spot * (1 + sgn(r) * rs(r, 0.3, 1.5, 0.1) / 100)), amt = ri(r, 2, 90) * 10000;
    const q = style === 'cad' ? fwd : R4(1 / fwd), sq = style === 'cad' ? spot : R4(1 / spot);
    const rate = style === 'cad' ? q : 1 / q, srate = style === 'cad' ? sq : 1 / sq, cad = amt * rate, ans = R2(cad), tol = tolBig(ans);
    const quote = x => (style === 'cad' ? `${x} CAD per ${fc}` : `${x} ${fc} per CAD`), imp = role === 'importer';
    return { stem: `${who}, a Canadian ${role}, ${imp ? 'must pay' : 'will receive'} ${fc} ${num(amt)} in ${m} month${m > 1 ? 's' : ''}. The spot exchange rate is ${quote(sq)} and the ${m}-month forward rate is ${quote(q)}. If ${who} hedges with a forward contract, how many Canadian dollars will it ${imp ? 'pay' : 'receive'}? Answer in dollars (CAD).`,
      givens: { fc, role, style, m, amt, q, sq }, answer: ans, unit: '$', tolerance: tol,
      steps: [step(`Forward rate in CAD per ${fc}`, rate, '', { abs: 0.0005 }), step(`CAD amount = ${fc} amount × CAD per ${fc}`, cad, '$')],
      solution: [`${imp ? 'An importer buys' : 'An exporter sells'} ${fc} forward, locking in ${style === 'cad' ? `${q} CAD per ${fc}` : `1 ÷ ${q} = ${f6(rate)} CAD per ${fc}`}.`, `CAD ${imp ? 'paid' : 'received'} = ${num(amt)} × ${f6(rate)} = ${m2(cad)}, whatever the spot rate turns out to be.`],
      keystrokes: [style === 'cad' ? `${amt} × ${q} =` : `${amt} ÷ ${q} =`],
      errors: keep(ans, tol, [err('fx-inverted', 'Used the quote the wrong way round', style === 'cad' ? amt / q : amt * q, `Converting ${fc} to CAD needs CAD per ${fc}: ${style === 'cad' ? 'multiply by' : 'divide by'} this quote.`), err('fx-used-spot', 'Used the spot rate instead of the forward rate', amt * srate, 'A forward hedge locks in the forward rate, not today’s spot rate.'), err('fx-gain-only', 'Reported only the difference between the forward and spot amounts', amt * (rate - srate), 'The question asks for the total CAD amount locked in.')]) };
  } },
  opt_hedge_floor: { concept: 'c24-options-vs-futures-hedge', difficulty: 2, multistep: true, make(r) {
    const c = pick(r, COMMS), role = pick(r, ['producer', 'user']), m = pick(r, [3, 6, 9]), N = ri(r, 3, 30), size = c.size, Q = N * size, prod = role === 'producer';
    const K = rnd(rs(r, c.lo, c.hi, c.st), strikeStep(c)), prem = rnd(K * rs(r, 2.5, 6, 0.25) / 100, c.st), ST = rnd(K * (1 + mv(r)), c.st);
    const pay = prod ? Math.max(K - ST, 0) : Math.max(ST - K, 0), itm = pay > 0, spot = ST * Q, P = prem * Q;
    const net = prod ? spot + pay * Q - P : spot - pay * Q + P, ans = R2(net), tol = tolBig(ans), who = prod ? PRODUCER[c.name] : USER[c.name], opt = prod ? 'put' : 'call';
    return { stem: `${cap(who)} will ${prod ? 'sell' : 'buy'} ${num(Q)} ${c.pl} of ${c.name} in ${m} months. Instead of futures it buys ${N} ${opt} option contracts (${num(size)} ${c.pl} each) with a strike price of ${m2(K)} per ${c.unit}, paying a premium of ${m2(prem)} per ${c.unit}. At expiry the spot price is ${m2(ST)} per ${c.unit}. What is the net ${prod ? 'revenue from the sale' : 'cost of the purchase'} after the option payoff and the premium (ignore interest on the premium)? Answer in dollars.`,
      givens: { role, m, N, size, K, prem, ST }, answer: ans, unit: '$', tolerance: tol,
      steps: [step(`${cap(opt)} payoff per ${c.unit}`, pay, '$', tol$), step(prod ? 'Spot sale proceeds S_T × Q' : 'Spot purchase cost S_T × Q', spot, '$'), step('Total premium paid', P, '$'), step(prod ? 'Net revenue = spot + payoff − premium' : 'Net cost = spot − payoff + premium', net, '$')],
      solution: [`The ${opt} is ${itm ? 'exercised' : 'left to expire'}: payoff per ${c.unit} = ${prod ? `max(${m2(K)} − ${m2(ST)}, 0)` : `max(${m2(ST)} − ${m2(K)}, 0)`} = ${m2(pay)}.`, `Spot: ${m2(ST)} × ${num(Q)} = ${m2(spot)}; premium: ${m2(prem)} × ${num(Q)} = ${m2(P)}.`, `Net ${prod ? 'revenue' : 'cost'} = ${m2(spot)} ${prod ? '+' : '−'} ${m2(pay * Q)} ${prod ? '−' : '+'} ${m2(P)} = ${m2(net)}. Unlike futures, the ${opt} sets a ${prod ? 'floor' : 'ceiling'} and keeps the benefit of ${prod ? 'higher' : 'lower'} prices.`],
      keystrokes: [prod ? `(${ST} + ${R4(pay)} − ${prem}) × ${Q} =` : `(${ST} − ${R4(pay)} + ${prem}) × ${Q} =`],
      errors: keep(ans, tol, prod
        ? [err('forgot-premium', 'Left out the premium', spot + pay * Q, 'The put costs a premium on every unit hedged.'), err('premium-sign', 'Added the premium instead of subtracting it', spot + pay * Q + P, 'The hedger pays the premium.'), itm ? err('did-not-exercise', 'Did not exercise the put', spot - P, `With S_T below K the put pays ${m2(pay)} per ${c.unit}.`) : err('exercised-put', 'Exercised an out-of-the-money put', K * Q - P, 'With S_T above K the put expires worthless: sell at the spot price.')]
        : [err('forgot-premium', 'Left out the premium', spot - pay * Q, 'The call costs a premium on every unit hedged.'), err('premium-sign', 'Subtracted the premium instead of adding it', spot - pay * Q - P, 'The premium is an extra cost for the buyer.'), itm ? err('did-not-exercise', 'Did not exercise the call', spot + P, `With S_T above K the call pays ${m2(pay)} per ${c.unit}.`) : err('exercised-call', 'Exercised an out-of-the-money call', K * Q + P, 'With S_T below K the call expires worthless: buy at the spot price.')]) };
  } },
};

// ---- Chapter 25: options
const OIL = COMMS.slice(0, 2);
const MONTHS = ['January', 'March', 'June', 'September', 'December'];
/** European binomial tree with u = e^(σ√ΔT) (or a forced u), d = 1/u, a = (1 + R)^ΔT. levels[k][j]: step k, j up moves. */
function binomTree(S0, K, T, steps, sigma, R, type, uForce = null) {
  const dT = T / steps, u = uForce || Math.exp(sigma / 100 * Math.sqrt(dT)), d = 1 / u, a = Math.pow(1 + R / 100, dT), p = (a - d) / (u - d);
  const pay = S => (type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0));
  let lv = []; for (let j = 0; j <= steps; j++) lv.push(pay(S0 * Math.pow(u, j) * Math.pow(d, steps - j)));
  const levels = [lv.slice()];
  for (let n = steps; n > 0; n--) { const nx = []; for (let j = 0; j < n; j++) nx.push((p * lv[j + 1] + (1 - p) * lv[j]) / a); lv = nx; levels.unshift(lv.slice()); }
  return { dT, u, d, a, p, levels, v0: lv[0] };
}
function bsPrice(S, K, T, s, rc, type, mode = 'ok') {
  const sT = mode === 'nosqrt' ? s * T : s * Math.sqrt(T), half = mode === 'sigma' ? s / 2 : s * s / 2;
  const d1 = (Math.log(S / K) + (rc + half) * T) / sT, d2 = d1 - sT, pvK = K * Math.exp(-rc * T);
  const c = S * normCdf(d1) - pvK * normCdf(d2), p = pvK * normCdf(-d2) - S * normCdf(-d1);
  return { d1, d2, pvK, price: type === 'call' ? c : p, other: type === 'call' ? p : c, n1: type === 'call' ? normCdf(d1) : normCdf(-d2), n2: type === 'call' ? normCdf(d2) : normCdf(-d1) };
}
/** Black-Scholes price with ln(K/S) in d_1 (the sign slip). */
function bsInv(S, K, T, s, rc, type) {
  const sT = s * Math.sqrt(T), d1 = (Math.log(K / S) + (rc + s * s / 2) * T) / sT, d2 = d1 - sT, pvK = K * Math.exp(-rc * T);
  return type === 'call' ? S * normCdf(d1) - pvK * normCdf(d2) : pvK * normCdf(-d2) - S * normCdf(-d1);
}
function binom2(r, type) {
  const asset = pick(r, ['oil', 'share']), co = firm(r); let S0, K, size, c = null;
  if (asset === 'oil') { c = pick(r, OIL); S0 = rs(r, c.lo, c.hi, 0.01); K = rnd(S0 * rs(r, 0.9, 1.12, 0.01), 0.5); size = 1000; } else { S0 = rs(r, 20, 120, 0.5); K = Math.round(S0 * rs(r, 0.9, 1.12, 0.01)); size = 100; }
  const m = pick(r, [4, 6, 8, 9, 10, 12]), sigma = ri(r, 20, 45), R = rs(r, 3, 7, 0.25), T = m / 12, t = binomTree(S0, K, T, 2, sigma, R, type);
  const [Vdd, Vud, Vuu] = t.levels[2], [Vd, Vu] = t.levels[1], V0 = t.v0, tot = V0 * size, ans = R2(tot), tol = tolM(ans), L = type === 'call' ? 'C' : 'P';
  const ex2 = t.p * t.p * Vuu + 2 * t.p * (1 - t.p) * Vud + (1 - t.p) * (1 - t.p) * Vdd, full = binomTree(S0, K, T, 2, sigma, R, type, Math.exp(sigma / 100 * Math.sqrt(T)));
  const unit = asset === 'oil' ? 'barrel' : 'share', tail = `expiring in ${m} months. The volatility is ${sigma}% per annum and the risk-free rate is ${R}% per annum (effective annual). Use ΔT = T/2, u = e^(σ√ΔT), d = 1/u and a = (1 + R)^ΔT. What is the value of one contract today? Answer in dollars.`;
  return { stem: asset === 'oil' ? `${c.name} trades at ${m2(S0)} per barrel. Use a two-step binomial tree to value one European ${type} contract on 1,000 barrels with a strike price of ${m2(K)} per barrel, ${tail}` : `${co} shares trade at ${m2(S0)}. Use a two-step binomial tree to value one European ${type} contract (100 shares) with a strike price of ${m2(K)}, ${tail}`,
    givens: { asset, type, m, S0, K, sigma, R, size }, answer: ans, unit: '$', tolerance: tol,
    steps: [step('u = e^(σ√ΔT)', t.u, '', { abs: 0.0005 }), step('p = (a − d)/(u − d)', t.p, '', { abs: 0.0005 }), step(`${L}_uu at expiry`, Vuu, '$'), step(`${L}_ud at expiry`, Vud, '$'), step(`${L}_dd at expiry`, Vdd, '$'), step(`${L}_u = [p ${L}_uu + (1 − p) ${L}_ud]/a`, Vu, '$'), step(`${L}_d = [p ${L}_ud + (1 − p) ${L}_dd]/a`, Vd, '$'), step(`${L}_0 per ${unit}`, V0, '$')],
    solution: [`ΔT = ${f6(T / 2)}; u = ${f6(t.u)}, d = ${f6(t.d)}, a = ${f6(t.a)}, p = ${f6(t.p)}`, `At expiry S_uu = ${d6(S0 * t.u * t.u)}, S_ud = ${m2(S0)}, S_dd = ${d6(S0 * t.d * t.d)}, so ${L}_uu = ${d6(Vuu)}, ${L}_ud = ${d6(Vud)}, ${L}_dd = ${d6(Vdd)}`, `${L}_u = ${d6(Vu)} and ${L}_d = ${d6(Vd)} (each one step back, discounted by a)`, `${L}_0 = [p ${L}_u + (1 − p) ${L}_d]/a = ${d6(V0)} per ${unit}; × ${num(size)} = ${m2(tot)}`],
    keystrokes: [`(${f6(t.p)} × ${f6(Vu)} + ${f6(1 - t.p)} × ${f6(Vd)}) ÷ ${f6(t.a)} × ${size} =`],
    errors: keep(ans, tol, [err('discounted-once', 'Discounted the expected payoff for one step only', ex2 / t.a * size, 'Two steps need two discounts: divide by a at each step (a² overall).'), err('forgot-discount', 'Did not discount', ex2 * size, 'Risk-neutral expected payoffs must be discounted at the risk-free rate.'), err('full-t-in-u', 'Used the whole life T in u', full.v0 * size, 'Each step lasts ΔT = T/2: u = e^(σ√ΔT).'), err('forgot-contract-size', `Valued one ${unit} only`, V0, `One contract covers ${num(size)} ${unit}s.`)]) };
}

const CH25 = {
  opt_contract_cost: { concept: 'c25-contracts-quotes', difficulty: 1, make(r) {
    const type = pick(r, ['call', 'put']), n = ri(r, 2, 25), S = rs(r, 20, 150, 0.5), K = Math.round(S * (1 + rs(r, -10, 10, 1) / 100)), prem = rs(r, 0.6, 9.5, 0.05), mon = pick(r, MONTHS), who = firm(r);
    const per = 100 * prem, cost = n * per, ans = R2(cost), tol = tolM(ans);
    return { stem: `${who} shares trade at ${m2(S)}. Its ${mon} ${K}-strike ${type}s are quoted at ${m2(prem)}, and each contract covers 100 shares. An investor buys ${n} of these ${type} contracts. Ignoring commissions, what is the total premium paid? Answer in dollars.`,
      givens: { type, n, S, K, prem }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Cost of one contract = 100 × quoted premium', per, '$'), step('Total = contracts × cost per contract', cost, '$')],
      solution: [`Option quotes are per share: one contract costs 100 × ${m2(prem)} = ${m2(per)}.`, `${n} contracts × ${m2(per)} = ${m2(cost)}. The strike price and the share price drive the premium but are not part of this calculation.`],
      keystrokes: [`${n} × 100 × ${prem} =`],
      errors: keep(ans, tol, [err('one-contract', 'Priced a single contract', per, `The investor buys ${n} contracts.`), err('forgot-contract-size', 'Forgot that a contract covers 100 shares', n * prem, 'The quote is per share; each contract is 100 shares.'), err('used-strike', 'Used the strike price as the premium', n * 100 * K, 'The strike is the exercise price; the premium is the quoted option price.')]) };
  } },
  opt_intrinsic_time: { concept: 'c25-moneyness', difficulty: 1, make(r) {
    const type = pick(r, ['call', 'put']), S = rs(r, 20, 120, 0.5), itm = r() < 0.65, gap = rs(r, 1, 12, 0.5);
    const K = R2(type === 'call' ? (itm ? S - gap : S + gap) : (itm ? S + gap : S - gap));
    const I = Math.max(type === 'call' ? S - K : K - S, 0), prem = R2(I + rs(r, 0.4, 3.5, 0.05)), tv = prem - I, ans = R2(tv), tol = tol$;
    return { stem: `A ${type} option on ${firm(r)} shares has a strike price of ${m2(K)} and trades at a premium of ${m2(prem)} when the share price is ${m2(S)}. What is the option’s time value? Answer in dollars per share.`,
      givens: { type, S, K, prem }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Intrinsic value', I, '$', tol$), step('Time value = premium − intrinsic value', tv, '$', tol$)],
      solution: [`Intrinsic value = ${type === 'call' ? `max(S − K, 0) = max(${m2(S)} − ${m2(K)}, 0)` : `max(K − S, 0) = max(${m2(K)} − ${m2(S)}, 0)`} = ${m2(I)}: the ${type} is ${itm ? 'in' : 'out of'} the money.`, `Time value = premium − intrinsic value = ${m2(prem)} − ${m2(I)} = ${m2(tv)}.`],
      keystrokes: [`${prem} − ${R2(I)} =`],
      errors: keep(ans, tol, itm
        ? [err('intrinsic-as-time-value', 'Reported the intrinsic value', I, 'Time value is what the premium pays above the intrinsic value.'), err('price-as-time-value', 'Reported the whole premium', prem, 'Subtract the intrinsic value from the premium.'), err('time-value-sign', 'Subtracted the premium from the intrinsic value', -tv, 'Time value = premium − intrinsic value, never negative before expiry.')]
        : [err('call-put-swap', `Treated the option as a ${type === 'call' ? 'put' : 'call'}`, prem - gap, `A ${type} with S ${type === 'call' ? 'below' : 'above'} K is out of the money: intrinsic value is zero.`), err('negative-intrinsic', 'Used a negative intrinsic value', prem + gap, 'Intrinsic value is max(…, 0), never negative.'), err('intrinsic-as-time-value', 'Reported the intrinsic value (zero)', 0, 'An out-of-the-money option’s premium is all time value.')]) };
  } },
  opt_payoff: { concept: 'c25-payoffs', difficulty: 1, make(r) {
    const side = pick(r, ['long', 'short']), type = pick(r, ['call', 'put']), n = ri(r, 1, 10), K = ri(r, 20, 120), prem = rs(r, 0.8, 6, 0.05), gap = rs(r, 2, 15, 0.5);
    const ST = type === 'call' ? K + gap : K - gap, per = gap, s = side === 'long' ? 1 : -1, pay = s * per * 100 * n, ans = R2(pay), tol = tolM(ans), who = person(r), co = firm(r);
    return { stem: `${who} ${side === 'long' ? 'buys' : 'writes (sells)'} ${n} ${type} contract${n > 1 ? 's' : ''} on ${co} shares with a strike price of ${m2(K)}, for a premium of ${m2(prem)} per share (100 shares per contract). At expiry the share price is ${m2(ST)}. What is ${who}’s payoff at expiry, ignoring the premium? Answer in dollars (negative for a loss).`,
      givens: { side, type, n, K, prem, ST }, answer: ans, unit: '$', tolerance: tol,
      steps: [step(`${cap(type)} payoff per share to the holder`, per, '$', tol$), step(`Position payoff (${side === 'long' ? 'holder' : 'writer'}) for ${n} × 100 shares`, pay, '$')],
      solution: [`Holder payoff per share = ${type === 'call' ? `max(S_T − K, 0) = max(${m2(ST)} − ${m2(K)}, 0)` : `max(K − S_T, 0) = max(${m2(K)} − ${m2(ST)}, 0)`} = ${m2(per)}.`, `${side === 'long' ? 'The holder receives' : 'The writer pays'} ${m2(per)} × 100 × ${n} = ${m2(Math.abs(pay))}, so the payoff is ${m2(pay)}. The premium affects profit, not payoff.`],
      keystrokes: [`${side === 'long' ? '' : '−'}${per} × 100 × ${n} =`],
      errors: keep(ans, tol, [err('writer-sign', side === 'long' ? 'Gave the writer’s payoff' : 'Gave the holder’s payoff', -pay, 'Holder and writer payoffs are equal and opposite.'), err('forgot-contract-size', 'Forgot the 100 shares per contract', s * per * n, 'Each contract covers 100 shares.'), err('profit-not-payoff', 'Included the premium (that is profit)', s * (per - prem) * 100 * n, 'Payoff ignores the premium; profit includes it.')]) };
  } },
  opt_profit: { concept: 'c25-profit', difficulty: 2, make(r) {
    const side = pick(r, ['long', 'short']), type = pick(r, ['call', 'put']), n = ri(r, 1, 10), K = ri(r, 20, 120), prem = rs(r, 0.8, 6, 0.05), itm = r() < 0.7, gap = rs(r, 0.5, 15, 0.5);
    const ST = type === 'call' ? (itm ? K + gap : K - gap) : (itm ? K - gap : K + gap), per = Math.max(type === 'call' ? ST - K : K - ST, 0), s = side === 'long' ? 1 : -1;
    const pps = s * (per - prem), prof = pps * 100 * n, ans = R2(prof), tol = tolM(ans), who = person(r), co = firm(r);
    return { stem: `${who} ${side === 'long' ? 'buys' : 'writes (sells)'} ${n} ${type} contract${n > 1 ? 's' : ''} on ${co} shares with a strike price of ${m2(K)} at a premium of ${m2(prem)} per share (100 shares per contract). At expiry the share price is ${m2(ST)}. What is ${who}’s profit or loss on the position? Answer in dollars (negative for a loss).`,
      givens: { side, type, n, K, prem, ST }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Holder payoff per share', per, '$', tol$), step(`Profit per share (${side === 'long' ? 'payoff − premium' : 'premium − payoff'})`, pps, '$', tol$), step(`Total profit for ${n} × 100 shares`, prof, '$')],
      solution: [`Holder payoff per share = ${type === 'call' ? `max(${m2(ST)} − ${m2(K)}, 0)` : `max(${m2(K)} − ${m2(ST)}, 0)`} = ${m2(per)} (${per > 0 ? 'exercised' : 'expires worthless'}).`, `${side === 'long' ? `Holder profit = ${m2(per)} − ${m2(prem)}` : `Writer profit = ${m2(prem)} − ${m2(per)}`} = ${m2(pps)} per share; × 100 × ${n} = ${m2(prof)}.`],
      keystrokes: [`(${side === 'long' ? `${per} − ${prem}` : `${prem} − ${per}`}) × 100 × ${n} =`],
      errors: keep(ans, tol, [err('payoff-not-profit', 'Reported the payoff, ignoring the premium', s * per * 100 * n, 'Profit = payoff − premium for the holder (premium − payoff for the writer).'), err('premium-sign', 'Added the premium the wrong way', s * (per + prem) * 100 * n, `The ${side === 'long' ? 'holder pays' : 'writer receives'} the premium.`), err('forgot-contract-size', 'Forgot the 100 shares per contract', pps * n, 'Each contract covers 100 shares.'), err('writer-sign', side === 'long' ? 'Gave the writer’s profit' : 'Gave the holder’s profit', -prof, 'Options are zero-sum: holder and writer profits are equal and opposite.')]) };
  } },
  opt_hedge_strategy: { concept: 'c25-hedging-insurance', difficulty: 2, make(r) {
    const strat = pick(r, ['put', 'call']), k = ri(r, 1, 10), h = 100 * k, S0 = rs(r, 25, 120, 0.5), co = firm(r), who = person(r);
    const K = strat === 'put' ? Math.round(S0 * rs(r, 0.88, 0.98, 0.01)) : Math.round(S0 * rs(r, 1.02, 1.12, 0.01)), prem = rs(r, 0.8, 4.5, 0.05), ST = R2(S0 * (1 + mv(r, 3, 25)));
    const sh = ST - S0, opay = strat === 'put' ? Math.max(K - ST, 0) : -Math.max(ST - K, 0), per = sh + opay + (strat === 'put' ? -prem : prem), tot = per * h, ans = R2(tot), tol = tolM(ans);
    const intro = `${who} owns ${num(h)} shares of ${co}, bought at ${m2(S0)} each, and ${strat === 'put' ? `buys ${k} protective put contract${k > 1 ? 's' : ''} (100 shares each) with a strike price of ${m2(K)} at a premium of ${m2(prem)} per share` : `writes ${k} covered call contract${k > 1 ? 's' : ''} (100 shares each) with a strike price of ${m2(K)}, receiving a premium of ${m2(prem)} per share`}.`;
    return { stem: `${intro} At expiry the share price is ${m2(ST)}. What is the total profit or loss on the shares and the ${strat}s together? Answer in dollars (negative for a loss).`,
      givens: { strat, h, S0, K, prem, ST }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Gain on the shares per share, S_T − S_0', sh, '$', tol$), step(strat === 'put' ? 'Put payoff per share, max(K − S_T, 0)' : 'Written call payoff per share, −max(S_T − K, 0)', opay, '$', tol$), step('Profit per share including the premium', per, '$', tol$), step('Total = profit per share × shares', tot, '$')],
      solution: [`Shares: ${m2(ST)} − ${m2(S0)} = ${m2(sh)} per share.`, strat === 'put' ? `Put: max(${m2(K)} − ${m2(ST)}, 0) = ${m2(opay)}, less the ${m2(prem)} premium: the put sets a floor at K.` : `Written call: −max(${m2(ST)} − ${m2(K)}, 0) = ${m2(opay)}, plus the ${m2(prem)} premium received: the call caps the upside at K.`, `Profit = ${m2(per)} per share × ${num(h)} = ${m2(tot)}.`],
      keystrokes: [`(${ST} − ${S0} ${strat === 'put' ? `+ ${R2(opay)} − ${prem}` : `− ${R2(-opay)} + ${prem}`}) × ${h} =`],
      errors: keep(ans, tol, strat === 'put'
        ? [err('forgot-premium', 'Left out the put premium', (sh + opay) * h, 'Insurance costs the premium.'), err('premium-sign', 'Added the premium instead of subtracting it', (sh + opay + prem) * h, 'The put buyer pays the premium.'), err('ignored-put', 'Ignored the put payoff', (sh - prem) * h, 'Below the strike the put pays K − S_T per share.')]
        : [err('forgot-premium', 'Left out the call premium', (sh + opay) * h, 'Writing the call brings in the premium.'), err('premium-sign', 'Subtracted the premium instead of adding it', (sh + opay - prem) * h, 'The call writer receives the premium.'), err('ignored-cap', 'Ignored the obligation on the written call', (sh + prem) * h, 'Above the strike the shares are called away at K.')]) };
  } },
  opt_straddle: { concept: 'c25-speculation-strategies', difficulty: 2, make(r) {
    const side = pick(r, ['long', 'short']), K = ri(r, 30, 120), C = rs(r, 1.5, 6, 0.05), P = rs(r, 1.5, 6, 0.05), ST = R2(K + sgn(r) * rs(r, 0, 18, 0.5)), co = firm(r), who = person(r);
    const pay = Math.abs(ST - K), s = side === 'long' ? 1 : -1, prof = s * (pay - C - P), ans = R2(prof), tol = tol$;
    return { stem: `${who} ${side === 'long' ? 'buys' : 'writes (sells)'} a straddle on ${co}: a call and a put with the same strike price of ${m2(K)} and the same expiry. The call premium is ${m2(C)} and the put premium is ${m2(P)} per share. At expiry the share price is ${m2(ST)}. What is ${who}’s profit or loss per share? Answer in dollars per share (negative for a loss).`,
      givens: { side, K, C, P, ST }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Holder payoff per share, |S_T − K|', pay, '$', tol$), step('Total premium C + P', C + P, '$', tol$), step('Profit per share', prof, '$', tol$)],
      solution: [`A straddle pays |S_T − K| = |${m2(ST)} − ${m2(K)}| = ${m2(pay)} to its holder (only one leg is exercised).`, `Premiums total ${m2(C)} + ${m2(P)} = ${m2(C + P)}; ${side === 'long' ? 'holder profit = payoff − premiums' : 'writer profit = premiums − payoff'} = ${m2(prof)} per share. A long straddle bets on a big move either way; the writer bets on calm.`],
      keystrokes: [side === 'long' ? `${pay} − ${C} − ${P} =` : `${C} + ${P} − ${pay} =`],
      errors: keep(ans, tol, [err('one-premium', 'Counted only the call premium', s * (pay - C), 'A straddle has two premiums: the call and the put.'), err('premium-sign', 'Added the premiums the wrong way', s * (pay + C + P), `The ${side === 'long' ? 'buyer pays' : 'writer receives'} both premiums.`), err('payoff-not-profit', 'Reported the payoff, ignoring premiums', s * pay, 'Profit subtracts (or adds) the premiums.'), err('writer-sign', side === 'long' ? 'Gave the writer’s profit' : 'Gave the holder’s profit', -prof, 'The writer’s profit is the holder’s loss.')]) };
  } },
  opt_bounds: { concept: 'c25-bounds-arbitrage', difficulty: 2, make(r) {
    const type = pick(r, ['call', 'put']), style = pick(r, ['ear', 'cont']), S = rs(r, 30, 150, 0.5), m = pick(r, [3, 6, 9, 12, 18]), rate = rs(r, 2, 7, 0.25), co = firm(r);
    const K = type === 'call' ? Math.round(S * rs(r, 0.7, 0.85, 0.01)) : Math.round(S * rs(r, 1.15, 1.3, 0.01)), T = m / 12;
    const disc = style === 'ear' ? Math.pow(1 + rate / 100, -T) : Math.exp(-rate / 100 * T), pvK = K * disc, lb = type === 'call' ? S - pvK : pvK - S, ans = R2(lb), tol = tol$;
    return { stem: `${co} shares trade at ${m2(S)} and pay no dividends. A European ${type} on the shares has a strike price of ${m2(K)} and expires in ${m} months. The risk-free rate is ${rate}% per annum (${style === 'ear' ? 'effective annual' : 'continuously compounded'}). What is the lower bound on the ${type}’s price? Answer in dollars.`,
      givens: { type, style, S, K, m, rate }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('PV of the strike', pvK, '$', tol$), step(`Lower bound = ${type === 'call' ? 'S − PV(K)' : 'PV(K) − S'}`, lb, '$', tol$)],
      solution: [`PV(K) = ${style === 'ear' ? `${m2(K)} ÷ ${R4(1 + rate / 100)}^${f6(T)}` : `${m2(K)} × e^(−${R4(rate / 100)} × ${f6(T)})`} = ${d6(pvK)}`, `Lower bound = ${type === 'call' ? `${m2(S)} − ${d6(pvK)}` : `${d6(pvK)} − ${m2(S)}`} = ${m2(lb)}. Below this price, buying the ${type} and ${type === 'call' ? 'shorting the shares while lending PV(K)' : 'buying the shares with PV(K) borrowed'} would be an arbitrage.`],
      keystrokes: [style === 'ear' ? `${type === 'call' ? `${S} − ${K} ÷ ${R4(1 + rate / 100)} yˣ ${f6(T)}` : `${K} ÷ ${R4(1 + rate / 100)} yˣ ${f6(T)} − ${S}`} =` : `${type === 'call' ? `${S} − ${K} × e^(−${R4(rate / 100)} × ${f6(T)})` : `${K} × e^(−${R4(rate / 100)} × ${f6(T)}) − ${S}`} =`],
      errors: keep(ans, tol, [err('undiscounted-k', 'Used the strike without discounting', type === 'call' ? S - K : K - S, 'The strike is paid at expiry, so the bound uses its present value.'), err('pv-wrong-direction', 'Compounded the strike instead of discounting it', type === 'call' ? S - K / disc : K / disc - S, 'Bring the strike back to today: divide by the growth factor.'), err('upper-bound', 'Gave the upper bound', type === 'call' ? S : pvK, `A ${type} is worth at most ${type === 'call' ? 'the share price' : 'PV(K)'}; the question asks for the lower bound.`)]) };
  } },
  opt_binom_params: { concept: 'c25-binomial-setup', difficulty: 2, multistep: true, make(r) {
    const m = pick(r, [3, 4, 6, 8, 9, 12]), N = pick(r, [2, 3]), sigma = ri(r, 15, 45), R = rs(r, 2, 8, 0.25), co = firm(r);
    const T = m / 12, dT = T / N, u = Math.exp(sigma / 100 * Math.sqrt(dT)), d = 1 / u, a = Math.pow(1 + R / 100, dT), p = (a - d) / (u - d), ans = R4(p), tol = { abs: 0.0005 };
    const uT = Math.exp(sigma / 100 * Math.sqrt(T)), dd = 2 - u;
    return { stem: `A ${N}-step binomial tree is built for a ${m}-month option on ${co} shares. The volatility is ${sigma}% per annum and the risk-free rate is ${R}% per annum (effective annual). With ΔT = T/N, u = e^(σ√ΔT), d = 1/u and a = (1 + R)^ΔT, what is the risk-neutral probability of an up move, p? Answer as a decimal to 4 places.`,
      givens: { m, N, sigma, R }, answer: ans, unit: '', tolerance: tol,
      steps: [step('ΔT = T/N in years', dT, '', tol), step('u = e^(σ√ΔT)', u, '', tol), step('d = 1/u', d, '', tol), step('a = (1 + R)^ΔT', a, '', tol), step('p = (a − d)/(u − d)', p, '', tol)],
      solution: [`ΔT = ${m}/12 ÷ ${N} = ${f6(dT)} years; u = e^(${sigma / 100} × √${f6(dT)}) = ${f6(u)}; d = 1/u = ${f6(d)}`, `a = ${R4(1 + R / 100)}^${f6(dT)} = ${f6(a)}`, `p = (${f6(a)} − ${f6(d)})/(${f6(u)} − ${f6(d)}) = ${f6(p)}`],
      keystrokes: [`(${R4(1 + R / 100)} yˣ ${f6(dT)} − ${f6(d)}) ÷ (${f6(u)} − ${f6(d)}) =`],
      errors: keep(ans, tol, [err('annual-periodic', 'Used the annual growth factor 1 + R for one step', (1 + R / 100 - d) / (u - d), 'Each step lasts ΔT: a = (1 + R)^ΔT.'), err('full-t-in-u', 'Used the whole life T in u', (a - 1 / uT) / (uT - 1 / uT), 'u = e^(σ√ΔT) with ΔT = T/N.'), err('d-not-reciprocal', 'Took d = 1 − (u − 1) instead of 1/u', (a - dd) / (u - dd), 'In this model d = 1/u.')]) };
  } },
  opt_binom1: { concept: 'c25-binomial-one-step', difficulty: 2, multistep: true, make(r) {
    const asset = pick(r, ['share', 'oil']), type = pick(r, ['call', 'put']), m = pick(r, [3, 6, 12]), sigma = ri(r, 20, 50), R = rs(r, 2, 8, 0.25), co = firm(r);
    let S0, K, size, c = null;
    if (asset === 'share') { S0 = rs(r, 20, 120, 0.5); K = Math.round(S0 * (1 + rs(r, -7, 7, 1) / 100)); size = 1; } else { c = pick(r, OIL); S0 = rs(r, c.lo, c.hi, 0.01); K = rnd(S0 * (1 + rs(r, -7, 7, 1) / 100), 0.5); size = 1000; }
    const T = m / 12, t = binomTree(S0, K, T, 1, sigma, R, type), [Vd, Vu] = t.levels[1], V0 = t.v0, tot = V0 * size, ans = R2(tot), tol = tolM(ans);
    const pA = (1 + R / 100 - t.d) / (t.u - t.d), vA = (pA * Vu + (1 - pA) * Vd) / (1 + R / 100), L = type === 'call' ? 'C' : 'P';
    const tail = `Volatility is ${sigma}% per annum and the risk-free rate is ${R}% per annum (effective annual). Use u = e^(σ√T), d = 1/u and a = (1 + R)^T.`;
    const steps = [step('u = e^(σ√T)', t.u, '', { abs: 0.0005 }), step('d = 1/u', t.d, '', { abs: 0.0005 }), step('p = (a − d)/(u − d)', t.p, '', { abs: 0.0005 }), step(`${L}_u at the up node`, Vu, '$'), step(`${L}_d at the down node`, Vd, '$'), step(`${L}_0 = [p ${L}_u + (1 − p) ${L}_d]/a per ${asset === 'oil' ? 'barrel' : 'share'}`, V0, '$', tol$)];
    if (asset === 'oil') steps.push(step('Value of one contract (× 1,000 barrels)', tot, '$'));
    const errs = [err('forgot-discount', 'Did not discount the expected payoff', (t.p * Vu + (1 - t.p) * Vd) * size, 'Discount the risk-neutral expectation by a = (1 + R)^T.'), err('p-swapped', 'Swapped p and 1 − p', ((1 - t.p) * Vu + t.p * Vd) / t.a * size, 'p is the probability of the up move and goes with the up-node value.'), err('half-probability', 'Used 50/50 probabilities', 0.5 * (Vu + Vd) / t.a * size, 'Use the risk-neutral p = (a − d)/(u − d), not 0.5.')];
    errs.splice(2, 0, asset === 'oil' ? err('forgot-contract-size', 'Valued one barrel only', V0, 'One contract covers 1,000 barrels.') : err('annual-periodic', 'Used the annual rate for a part-year step', vA, `The step lasts ${m} months: a = (1 + R)^T with T = ${m}/12.`));
    errs.splice(3, 0, err('intrinsic-as-price', 'Gave the intrinsic value today', (type === 'call' ? Math.max(S0 - K, 0) : Math.max(K - S0, 0)) * size, 'Before expiry the option is worth the discounted risk-neutral expected payoff, not its intrinsic value.'));
    return { stem: asset === 'share' ? `${co} shares trade at ${m2(S0)}. Using a one-step binomial tree covering ${m} months, value a European ${type} on the shares with a strike price of ${m2(K)}. ${tail} What is the ${type}’s value today? Answer in dollars per share.` : `${c.name} trades at ${m2(S0)} per barrel. Using a one-step binomial tree covering ${m} months, value one European ${type} contract on 1,000 barrels with a strike price of ${m2(K)} per barrel. ${tail} What is the value of one contract today? Answer in dollars.`,
      givens: asset === 'share' ? { asset, type, m, S0, K, sigma, R } : { asset, type, m, S0, K, sigma, R, size }, answer: ans, unit: '$', tolerance: tol, steps,
      solution: [`T = ${f6(T)}: u = ${f6(t.u)}, d = ${f6(t.d)}, a = ${f6(t.a)}, p = (a − d)/(u − d) = ${f6(t.p)}`, `S_u = ${d6(S0 * t.u)} gives ${L}_u = ${d6(Vu)}; S_d = ${d6(S0 * t.d)} gives ${L}_d = ${d6(Vd)}`, `${L}_0 = (${f6(t.p)} × ${d6(Vu)} + ${f6(1 - t.p)} × ${d6(Vd)}) ÷ ${f6(t.a)} = ${d6(V0)}${asset === 'oil' ? `; × 1,000 = ${m2(tot)}` : ''}`],
      keystrokes: [`(${f6(t.p)} × ${f6(Vu)} + ${f6(1 - t.p)} × ${f6(Vd)}) ÷ ${f6(t.a)}${asset === 'oil' ? ' × 1000' : ''} =`],
      errors: keep(ans, tol, errs) };
  } },
  opt_binom2_call: { concept: 'c25-binomial-two-step', difficulty: 3, multistep: true, make(r) { return binom2(r, 'call'); } },
  opt_binom2_put: { concept: 'c25-binomial-two-step', difficulty: 3, multistep: true, make(r) { return binom2(r, 'put'); } },
  opt_replication: { concept: 'c25-hedge-ratio', difficulty: 3, multistep: true, make(r) {
    const S0 = ri(r, 20, 80), up = rs(r, 8, 25, 1), dn = rs(r, 8, 25, 1), Su = R2(S0 * (1 + up / 100)), Sd = R2(S0 * (1 - dn / 100)), K = Math.round(S0 * (1 + rs(r, -4, 6, 1) / 100) * 2) / 2, R = rs(r, 3, 10, 0.5), m = pick(r, [6, 12]), co = firm(r);
    const T = m / 12, disc = Math.pow(1 + R / 100, -T), Cu = Su - K, Cd = 0, delta = (Cu - Cd) / (Su - Sd), B = (Cd - delta * Sd) * disc, C0 = delta * S0 + B, ans = R2(C0), tol = tol$, di = 1 / delta;
    return { stem: `${co} shares trade at ${m2(S0)}. In ${m} months they will be worth either ${m2(Su)} or ${m2(Sd)}. A European call on the shares has a strike price of ${m2(K)} and expires in ${m} months. The risk-free rate is ${R}% per annum (effective annual). By building a replicating portfolio of Δ shares and risk-free borrowing, what is the call worth today? Answer in dollars.`,
      givens: { S0, Su, Sd, K, R, m }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('C_u = max(S_u − K, 0)', Cu, '$', tol$), step('Hedge ratio Δ = (C_u − C_d)/(S_u − S_d)', delta, '', { abs: 0.0005 }), step('Borrowing B = (C_d − Δ S_d)/(1 + R)^T (negative = borrow)', B, '$', tol$), step('C_0 = Δ S_0 + B', C0, '$', tol$)],
      solution: [`C_u = ${m2(Su)} − ${m2(K)} = ${m2(Cu)}; C_d = 0. Δ = ${m2(Cu)}/(${m2(Su)} − ${m2(Sd)}) = ${f6(delta)} shares.`, `In the down state the Δ shares are worth ${f6(delta)} × ${m2(Sd)} = ${d6(delta * Sd)}, which must repay the loan: B = −${d6(delta * Sd)} × ${f6(disc)} = ${d6(B)}.`, `C_0 = ${f6(delta)} × ${m2(S0)} + (${d6(B)}) = ${m2(C0)}`],
      keystrokes: [`${f6(delta)} × ${S0} − ${f6(delta)} × ${Sd} ÷ ${R4(1 + R / 100)} yˣ ${f6(T)} =`],
      errors: keep(ans, tol, [err('b-not-discounted', 'Did not discount the borrowing', delta * S0 + (Cd - delta * Sd), 'The loan is repaid at expiry; today you borrow its present value.'), err('delta-inverted', 'Inverted the hedge ratio', di * S0 + (Cd - di * Sd) * disc, 'Δ = (C_u − C_d)/(S_u − S_d): option range over share range.'), err('omitted-borrowing', 'Left out the borrowing', delta * S0, 'The replicating portfolio is Δ shares financed partly with borrowing.')]) };
  } },
  opt_bsm: { concept: 'c25-black-scholes', difficulty: 3, multistep: true, make(r) {
    const type = pick(r, ['call', 'put']), style = pick(r, ['cont', 'ear']), S = ri(r, 20, 120), m = pick(r, [6, 9, 12, 18]), sigma = ri(r, 20, 50), rate = rs(r, 2, 7, 0.25), co = firm(r);
    const T = m / 12, rc = style === 'cont' ? rate / 100 : Math.log(1 + rate / 100), s = sigma / 100;
    let K, b, tries = 0; do { K = Math.round(S * rs(r, 0.85, 1.15, 0.01)); b = bsPrice(S, K, T, s, rc, type); } while (b.price < 0.04 * S && ++tries < 30);   // keep the option worth a few % of S
    const ans = R2(b.price), tol = { abs: Math.max(0.05, R2(0.004 * S)) };
    const steps = [];
    if (style === 'ear') steps.push(step('Continuous rate r = ln(1 + EAR)', rc * 100, '%', { abs: 0.005 }));
    steps.push(step('d_1 = [ln(S/K) + (r + σ²/2)T]/(σ√T)', b.d1, '', { abs: 0.01 }), step('d_2 = d_1 − σ√T', b.d2, '', { abs: 0.01 }), step(type === 'call' ? 'N(d_1)' : 'N(−d_2)', b.n1, '', { abs: 0.005 }), step(type === 'call' ? 'N(d_2)' : 'N(−d_1)', b.n2, '', { abs: 0.005 }), step(type === 'call' ? 'C = S N(d_1) − K e^(−rT) N(d_2)' : 'P = K e^(−rT) N(−d_2) − S N(−d_1)', b.price, '$', tol));
    const undis = type === 'call' ? S * normCdf(b.d1) - K * normCdf(b.d2) : K * normCdf(-b.d2) - S * normCdf(-b.d1);
    const errs = [err('undiscounted-k', 'Used K instead of K e^(−rT)', undis, 'The strike is paid at expiry: discount it with e^(−rT).'), err('sigma-not-squared', 'Used σ/2 instead of σ²/2 in d_1', bsPrice(S, K, T, s, rc, type, 'sigma').price, 'd_1 has (r + σ²/2)T in the numerator.'), err('no-sqrt-t', 'Used σT instead of σ√T', bsPrice(S, K, T, s, rc, type, 'nosqrt').price, 'Volatility scales with the square root of time.'), err('ln-inverted', 'Used ln(K/S) instead of ln(S/K)', bsInv(S, K, T, s, rc, type), 'd_1 starts with ln(S/K): share price over strike.')];
    errs.push(style === 'ear' ? err('ear-as-continuous', 'Used the effective annual rate as r', bsPrice(S, K, T, s, rate / 100, type).price, 'Black-Scholes needs the continuously compounded rate: r = ln(1 + EAR).') : err('call-put-swap', `Gave the ${type === 'call' ? 'put' : 'call'} price`, b.other, `The question asks for the ${type}.`));
    return { stem: `${co} shares trade at ${m2(S)} and pay no dividends. A European ${type} on the shares has a strike price of ${m2(K)} and expires in ${m} months. The volatility is ${sigma}% per annum and the risk-free rate is ${rate}% per annum (${style === 'cont' ? 'continuously compounded' : 'effective annual'}). Using the Black-Scholes model, what is the ${type}’s value? Answer in dollars.`,
      givens: { type, style, S, K, m, sigma, rate }, answer: ans, unit: '$', tolerance: tol, steps,
      solution: [`${style === 'ear' ? `r = ln(1 + ${R4(rate / 100)}) = ${f6(rc)}; ` : `r = ${R4(rate / 100)}; `}T = ${f6(T)}; σ√T = ${f6(s * Math.sqrt(T))}`, `d_1 = [ln(${S}/${K}) + (${f6(rc)} + ${s}²/2) × ${f6(T)}]/${f6(s * Math.sqrt(T))} = ${f6(b.d1)}; d_2 = ${f6(b.d2)}`, type === 'call' ? `N(d_1) = ${f6(b.n1)}, N(d_2) = ${f6(b.n2)}; K e^(−rT) = ${d6(b.pvK)}` : `N(−d_2) = ${f6(b.n1)}, N(−d_1) = ${f6(b.n2)}; K e^(−rT) = ${d6(b.pvK)}`, type === 'call' ? `C = ${S} × ${f6(b.n1)} − ${d6(b.pvK)} × ${f6(b.n2)} = ${m2(b.price)}` : `P = ${d6(b.pvK)} × ${f6(b.n1)} − ${S} × ${f6(b.n2)} = ${m2(b.price)}`],
      keystrokes: [type === 'call' ? `${S} × ${f6(b.n1)} − ${K} × e^(−${f6(rc)} × ${f6(T)}) × ${f6(b.n2)} =` : `${K} × e^(−${f6(rc)} × ${f6(T)}) × ${f6(b.n1)} − ${S} × ${f6(b.n2)} =`],
      errors: keep(ans, tol, errs) };
  } },
};

// ---- Chapter 14: cost of capital
const CH14 = {
  coc_preferred: { concept: 'c14-cost-of-preferred', difficulty: 1, make(r) {
    const style = pick(r, ['dollar', 'pct']), par = pick(r, [25, 50, 100]), rate = rs(r, 4, 8, 0.25), T = ri(r, 25, 35), co = firm(r);
    const D = style === 'dollar' ? R2(par * rate / 100) : par * rate / 100, P0 = R2(par * (1 + sgn(r) * rs(r, 5, 20, 1) / 100)), k = D / P0 * 100, ans = R2(k), tol = tolPct;
    return { stem: style === 'dollar' ? `${poss(co)} preferred shares pay a fixed annual dividend of ${m2(D)} per share and trade at ${m2(P0)} (par value ${m2(par)}). The corporate tax rate is ${T}%. What is ${poss(co)} cost of preferred shares, in % per annum?` : `${co} has ${rate}% preferred shares with a par value of ${m2(par)}; they currently trade at ${m2(P0)}. The corporate tax rate is ${T}%. What is ${poss(co)} cost of preferred shares, in % per annum?`,
      givens: style === 'dollar' ? { style, D, par, P0, T } : { style, rate, par, P0, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Annual preferred dividend D', D, '$', tol$), step('k_P = D ÷ P_0 (today’s price)', k, '%')],
      solution: [`${style === 'pct' ? `D = ${rate}% × ${m2(par)} = ${d6(D)}. ` : ''}Preferred dividends are a perpetuity, so k_P = D/P_0 = ${d6(D)} ÷ ${m2(P0)} = ${p6(k)} per annum.`, 'Preferred dividends are paid from after-tax income, so there is no tax adjustment, and the price is today’s market price, not par.'],
      keystrokes: [`${D} ÷ ${P0} × 100 =`],
      errors: keep(ans, tol, [err('par-for-price', 'Divided by par instead of the market price', D / par * 100, 'The cost of capital uses today’s market price.'), err('taxed-pref', 'Multiplied by (1 − T)', k * (1 - T / 100), 'Preferred dividends are not tax-deductible: no (1 − T).')]) };
  } },
  coc_equity_capm: { concept: 'c14-cost-of-equity-capm', difficulty: 1, make(r) {
    const style = pick(r, ['mrp', 'rm']), rf = rs(r, 2, 5, 0.25), beta = rs(r, 0.6, 1.8, 0.05), mrp = rs(r, 4, 8, 0.25), rm = R2(rf + mrp), T = ri(r, 25, 35), co = firm(r);
    const k = rf + beta * mrp, ans = R2(k), tol = tolPct;
    return { stem: `${co} has an equity beta of ${beta}. The risk-free rate is ${rf}% and ${style === 'mrp' ? `the market risk premium is ${mrp}%` : `the expected return on the market is ${rm}%`}. The corporate tax rate is ${T}%. What is ${poss(co)} cost of equity using the CAPM, in % per annum?`,
      givens: style === 'mrp' ? { style, rf, beta, mrp, T } : { style, rf, beta, rm, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Market risk premium E[R_M] − R_F', mrp, '%'), step('k_E = R_F + β (E[R_M] − R_F)', k, '%')],
      solution: [`${style === 'rm' ? `Market risk premium = ${rm} − ${rf} = ${R2(mrp)}%. ` : ''}k_E = R_F + β × MRP = ${rf} + ${beta} × ${R2(mrp)} = ${p6(k)} per annum.`, 'Equity returns are not tax-deductible, so the tax rate plays no part.'],
      keystrokes: [`${beta} × ${R2(mrp)} + ${rf} =`],
      errors: keep(ans, tol, [style === 'mrp' ? err('mrp-as-market', 'Treated the premium as the market return', rf + beta * (mrp - rf), 'The premium already has R_F removed.') : err('beta-times-market', 'Multiplied beta by the market return', rf + beta * rm, 'Beta multiplies the premium E[R_M] − R_F, not E[R_M].'), err('forgot-rf-term', 'Left out R_F', beta * mrp, 'The CAPM starts from the risk-free rate.'), err('taxed-equity', 'Multiplied by (1 − T)', k * (1 - T / 100), 'Only debt gets a tax adjustment.')]) };
  } },
  coc_equity_dgm: { concept: 'c14-cost-of-equity-dgm', difficulty: 1, make(r) {
    const style = pick(r, ['d0', 'd1']), P0 = rs(r, 20, 90, 0.5), g = rs(r, 2, 6, 0.5), Dv = R2(P0 * rs(r, 3, 7, 0.25) / 100), co = firm(r);
    const D1 = style === 'd0' ? Dv * (1 + g / 100) : Dv, y = D1 / P0 * 100, k = y + g, ans = R2(k), tol = tolPct;
    return { stem: `${co} ${style === 'd0' ? `has just paid a dividend of ${m2(Dv)} per share` : `is expected to pay a dividend of ${m2(Dv)} per share next year`}. Dividends are expected to grow at ${g}% per year forever, and the shares trade at ${m2(P0)}. What is ${poss(co)} cost of equity using the dividend growth model, in % per annum?`,
      givens: style === 'd0' ? { style, D0: Dv, g, P0 } : { style, D1: Dv, g, P0 }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('D_1', D1, '$', tol$), step('Dividend yield D_1/P_0', y, '%'), step('k_E = D_1/P_0 + g', k, '%')],
      solution: [style === 'd0' ? `D_1 = D_0 (1 + g) = ${m2(Dv)} × ${R4(1 + g / 100)} = ${d6(D1)}` : `D_1 = ${m2(Dv)} is already next year’s dividend.`, `k_E = D_1/P_0 + g = ${d6(D1)} ÷ ${m2(P0)} + ${g}% = ${p6(y)} + ${g}% = ${p6(k)} per annum`],
      keystrokes: [`${style === 'd0' ? `${Dv} × ${R4(1 + g / 100)}` : Dv} ÷ ${P0} × 100 + ${g} =`],
      errors: keep(ans, tol, [style === 'd0' ? err('d0-for-d1', 'Used D_0 instead of D_1', Dv / P0 * 100 + g, 'The model needs next year’s dividend: grow D_0 by (1 + g).') : err('grew-twice', 'Grew a dividend that was already D_1', Dv * (1 + g / 100) / P0 * 100 + g, 'The dividend given is already next year’s.'), err('forgot-g', 'Left out the growth rate', y, 'k_E = dividend yield + growth.'), err('g-not-percent', 'Added g as a decimal to a percentage', y + g / 100, `Add g in the same units as the yield: ${g}%, not ${g / 100}.`)]) };
  } },
  coc_dgm_vs_capm: { concept: 'c14-dgm-vs-capm', difficulty: 2, multistep: true, make(r) {
    let D0, g, P0, rf, beta, mrp, kd, kc, tries = 0;
    do { D0 = rs(r, 1, 4, 0.05); g = rs(r, 2, 6, 0.5); P0 = rs(r, 25, 90, 0.5); rf = rs(r, 2, 5, 0.25); beta = rs(r, 0.6, 1.6, 0.05); mrp = rs(r, 4, 8, 0.25); kd = D0 * (1 + g / 100) / P0 * 100 + g; kc = rf + beta * mrp; } while (Math.abs(kd - kc) < 0.5 && ++tries < 40);
    const avg = (kd + kc) / 2, ans = R2(avg), tol = tolPct, co = firm(r);
    return { stem: `An analyst estimates ${poss(co)} cost of equity two ways and averages them. The share price is ${m2(P0)}, the dividend just paid was ${m2(D0)}, and dividends are expected to grow at ${g}% per year. The risk-free rate is ${rf}%, the market risk premium is ${mrp}% and the stock’s beta is ${beta}. What is the average of the dividend growth model and CAPM estimates, in % per annum?`,
      givens: { D0, g, P0, rf, beta, mrp }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('DGM: D_0 (1 + g)/P_0 + g', kd, '%'), step('CAPM: R_F + β × MRP', kc, '%'), step('Average of the two', avg, '%')],
      solution: [`DGM: ${m2(D0)} × ${R4(1 + g / 100)} ÷ ${m2(P0)} + ${g}% = ${p6(kd)}`, `CAPM: ${rf} + ${beta} × ${mrp} = ${p6(kc)}`, `Average = (${p6(kd)} + ${p6(kc)})/2 = ${p6(avg)}. When two sound methods disagree, averaging them is a common compromise.`],
      keystrokes: [`(${D0} × ${R4(1 + g / 100)} ÷ ${P0} × 100 + ${g} + ${rf} + ${beta} × ${mrp}) ÷ 2 =`],
      errors: keep(ans, tol, [err('capm-only', 'Gave the CAPM estimate only', kc, 'The question asks for the average of both estimates.'), err('dgm-instead', 'Gave the DGM estimate only', kd, 'Average the DGM and CAPM estimates.'), err('d0-for-d1', 'Used D_0 instead of D_1 in the DGM', (D0 / P0 * 100 + g + kc) / 2, 'The DGM needs D_1 = D_0 (1 + g).')]) };
  } },
  coc_debt_loan_ear: { concept: 'c14-pretax-cost-of-debt', difficulty: 1, make(r) {
    const FR = { 2: 'semi-annually', 4: 'quarterly', 12: 'monthly', 52: 'weekly', 365: 'daily' };
    const L = ri(r, 5, 80) * 100000, apr = rs(r, 5, 12, 0.25), M = pick(r, [2, 4, 12, 52, 365]), T = ri(r, 25, 35), co = firm(r);
    const per = apr / M, ear = (Math.pow(1 + apr / 100 / M, M) - 1) * 100, ans = R2(ear), tol = tolPct;
    return { stem: `${co} borrows ${money0(L)} from its bank at ${apr}% per annum compounded ${FR[M]} (${M} periods a year). The corporate tax rate is ${T}%. What is the pre-tax cost of this debt as an effective annual rate, in %?`,
      givens: { L, apr, M, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Periodic rate APR/m', per, '%', { abs: 0.0005 }), step('EAR = (1 + APR/m)^m − 1', ear, '%')],
      solution: [`Periodic rate = ${apr}%/${M} = ${p6(per)}`, `EAR = (1 + ${f6(per / 100)})^${M} − 1 = ${p6(ear)}. Costs of capital are stated as EARs; the tax adjustment comes later, in the WACC.`],
      keystrokes: [`(1 + ${apr} ÷ 100 ÷ ${M}) yˣ ${M} − 1 =`],
      errors: keep(ans, tol, [err('apr-for-ear', 'Reported the APR', apr, 'Convert the quoted APR to an effective annual rate.'), err('gave-after-tax', 'Applied (1 − T)', ear * (1 - T / 100), 'The question asks for the pre-tax cost.'), err('periodic-rate', 'Reported the periodic rate', per, 'Compound the periodic rate over a full year.')]) };
  } },
  coc_debt_bond_ytm: { concept: 'c14-pretax-cost-of-debt', difficulty: 3, multistep: true, make(r) {
    let B; do { B = rs(r, 88, 112, 0.25); } while (Math.abs(B - 100) < 2);
    const cpn = rs(r, 3, 9, 0.25), yrs = ri(r, 3, 20), c = cpn / 2, n = 2 * yrs, co = firm(r);
    let lo = -0.5, hi = 1; for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; const pv = c * (1 - Math.pow(1 + mid, -n)) / mid + 100 * Math.pow(1 + mid, -n); if (pv > B) lo = mid; else hi = mid; }
    const y = (lo + hi) / 2 * 100, ear = (Math.pow(1 + y / 100, 2) - 1) * 100, ans = R2(ear), tol = tolPct;
    return { stem: `${poss(co)} bonds pay a ${cpn}% annual coupon in semi-annual instalments, mature in ${yrs} years and are quoted at ${B} (per $100 of face value). What is ${poss(co)} pre-tax cost of debt as an effective annual rate, in %?`,
      givens: { B, cpn, yrs }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Semi-annual coupon per $100 of face value', c, '$', tol$), step('Semi-annual yield (the bond’s IRR)', y, '%', { abs: 0.005 }), step('EAR = (1 + semi-annual yield)² − 1', ear, '%')],
      solution: [`Cash flows per $100: pay ${B} today, receive ${c} every six months for ${n} periods plus 100 at maturity.`, `Solve for the semi-annual yield: ${p6(y)} (APR ${p6(2 * y)}).`, `EAR = (1 + ${f6(y / 100)})² − 1 = ${p6(ear)}`],
      keystrokes: [`N = ${n}, PV = −${B}, PMT = ${c}, FV = 100, CPT I/Y, then (1 + I/Y ÷ 100)² − 1`],
      errors: keep(ans, tol, [err('apr-for-ear', 'Doubled the semi-annual yield (APR)', 2 * y, 'Compound instead: (1 + semi-annual yield)² − 1.'), err('coupon-for-yield', 'Used the coupon rate', cpn, 'The cost of debt is the yield investors require today, not the coupon.'), err('current-yield', 'Used the current yield', cpn / B * 100, 'Coupon ÷ price ignores the gain or loss to maturity.'), err('periodic-rate', 'Reported the semi-annual yield', y, 'Annualise it: (1 + semi-annual yield)² − 1.')]) };
  } },
  coc_debt_aftertax: { concept: 'c14-after-tax-cost-of-debt', difficulty: 1, make(r) {
    const style = pick(r, ['ear', 'apr']), T = ri(r, 25, 35), co = firm(r); let y0, y1;
    do { y0 = rs(r, 3, 9, 0.25); y1 = style === 'apr' ? rs(r, 6, 10, 0.25) : rs(r, 4, 10, 0.25); } while (Math.abs(y1 - y0) < 0.5);
    const conv = y => (style === 'apr' ? (Math.pow(1 + y / 200, 2) - 1) * 100 : y), ear = conv(y1), k = ear * (1 - T / 100), ans = R2(k), tol = tolPct;
    return { stem: style === 'ear' ? `${co} issued bonds several years ago at a yield of ${y0}%. Today the bonds trade at a yield to maturity of ${y1}% per annum (effective annual). The corporate tax rate is ${T}%. What is ${poss(co)} after-tax cost of debt, in % per annum?` : `${co} issued bonds several years ago at a yield of ${y0}%. Today the bonds trade at a yield to maturity of ${y1}% per annum compounded semi-annually (both yields are semi-annual APRs). The corporate tax rate is ${T}%. What is ${poss(co)} after-tax cost of debt as an effective annual rate, in %?`,
      givens: { style, y0, y1, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step(style === 'apr' ? 'Pre-tax EAR = (1 + YTM/2)² − 1' : 'Pre-tax cost = today’s yield', ear, '%'), step('After-tax k_D = k_D × (1 − T)', k, '%')],
      solution: [`Use today’s yield, not the yield at issue${style === 'apr' ? `: EAR = (1 + ${R4(y1 / 200)})² − 1 = ${p6(ear)}` : `: ${y1}%`}.`, `After-tax k_D = ${p6(ear)} × (1 − ${T / 100}) = ${p6(k)}: interest is tax-deductible.`],
      keystrokes: [style === 'apr' ? `((1 + ${R4(y1 / 200)}) x² − 1) × ${R4(1 - T / 100)} × 100 =` : `${y1} × ${R4(1 - T / 100)} =`],
      errors: keep(ans, tol, [err('issue-yield', 'Used the yield at issue', conv(y0) * (1 - T / 100), 'The cost of capital is today’s market yield.'), err('forgot-tax', 'Left out the tax adjustment', ear, 'Interest is deductible: multiply by (1 − T).'), err('times-t', 'Multiplied by T instead of (1 − T)', ear * T / 100, 'The after-tax cost keeps (1 − T) of the pre-tax cost.'), style === 'apr' ? err('apr-for-ear', 'Used the APR without converting', y1 * (1 - T / 100), 'Convert the semi-annual APR to an EAR first.') : null]) };
  } },
  coc_flotation: { concept: 'c14-flotation-costs', difficulty: 2, make(r) {
    const kind = pick(r, ['preferred', 'ordinary']), F = rs(r, 3, 8, 0.5), co = firm(r);
    if (kind === 'preferred') {
      const P0 = rs(r, 20, 100, 0.5), D = R2(P0 * rs(r, 4, 8, 0.25) / 100), net = P0 * (1 - F / 100), k = D / net * 100, ans = R2(k), tol = tolPct;
      return { stem: `${co} will issue preferred shares paying a fixed annual dividend of ${m2(D)}. They can be sold at ${m2(P0)}, but flotation costs are ${F}% of the issue price. What is the cost of the new preferred shares, in % per annum?`,
        givens: { kind, D, P0, F }, answer: ans, unit: '%', tolerance: tol,
        steps: [step('Net proceeds per share P_0 (1 − F)', net, '$', tol$), step('k_P = D ÷ net proceeds', k, '%')],
        solution: [`Net proceeds = ${m2(P0)} × (1 − ${F / 100}) = ${d6(net)}`, `k_P = ${m2(D)} ÷ ${d6(net)} = ${p6(k)} per annum: flotation costs raise the cost of new capital.`],
        keystrokes: [`${D} ÷ (${P0} × ${R4(1 - F / 100)}) × 100 =`],
        errors: keep(ans, tol, [err('ignored-flotation', 'Ignored the flotation costs', D / P0 * 100, 'The firm only receives P_0 (1 − F) per share.'), err('k-times-1-minus-f', 'Multiplied the cost by (1 − F)', D / P0 * (1 - F / 100) * 100, 'Flotation costs reduce what the firm receives, so they raise the cost: divide by (1 − F).'), err('grossed-up-wrong', 'Used P_0 (1 + F)', D / (P0 * (1 + F / 100)) * 100, 'Net proceeds are P_0 (1 − F).')]) };
    }
    const P0 = rs(r, 20, 60, 0.5), D0 = R2(P0 * rs(r, 3, 7, 0.25) / 100), g = rs(r, 2, 6, 0.5), net = P0 * (1 - F / 100), D1 = D0 * (1 + g / 100), k = D1 / net * 100 + g, ans = R2(k), tol = tolPct;
    return { stem: `${co} has just paid a dividend of ${m2(D0)} per share, and dividends grow at ${g}% per year. New shares can be sold at ${m2(P0)}, but flotation costs are ${F}% of the issue price. Using the dividend growth model, what is the cost of new ordinary equity, in % per annum?`,
      givens: { kind, D0, g, P0, F }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Net proceeds per share P_0 (1 − F)', net, '$', tol$), step('D_1 = D_0 (1 + g)', D1, '$', tol$), step('k_E = D_1/[P_0 (1 − F)] + g', k, '%')],
      solution: [`Net proceeds = ${m2(P0)} × (1 − ${F / 100}) = ${d6(net)}; D_1 = ${m2(D0)} × ${R4(1 + g / 100)} = ${d6(D1)}`, `k_E = ${d6(D1)} ÷ ${d6(net)} + ${g}% = ${p6(k)} per annum`],
      keystrokes: [`${D0} × ${R4(1 + g / 100)} ÷ (${P0} × ${R4(1 - F / 100)}) × 100 + ${g} =`],
      errors: keep(ans, tol, [err('ignored-flotation', 'Ignored the flotation costs', D1 / P0 * 100 + g, 'New shares raise only P_0 (1 − F) each.'), err('k-times-1-minus-f', 'Multiplied the dividend yield by (1 − F)', D1 * (1 - F / 100) / P0 * 100 + g, 'Divide by (1 − F): flotation costs raise the cost of new equity.'), err('d0-for-d1', 'Used D_0 instead of D_1', D0 / net * 100 + g, 'The model needs next year’s dividend.'), err('grossed-up-wrong', 'Used P_0 (1 + F)', D1 / (P0 * (1 + F / 100)) * 100 + g, 'Net proceeds are P_0 (1 − F).')]) };
  } },
  coc_mv_weights: { concept: 'c14-market-value-weights', difficulty: 2, make(r) {
    const style = pick(r, ['bonds', 'de']), co = firm(r);
    if (style === 'de') {
      let DE = rs(r, 0.2, 1.5, 0.05); if (DE === 1) DE = 1.25;
      const wD = DE / (1 + DE) * 100, ans = R2(wD), tol = tolPct;
      return { stem: `${co} keeps its debt-to-equity ratio (market values) at ${DE}. What weight should debt get in its WACC, in %?`,
        givens: { style, DE }, answer: ans, unit: '%', tolerance: tol,
        steps: [step('E/V = 1/(1 + D/E)', 100 / (1 + DE), '%'), step('w_D = D/V = (D/E)/(1 + D/E)', wD, '%')],
        solution: [`With E = 1, D = ${DE} and V = ${R4(1 + DE)}.`, `w_D = ${DE}/${R4(1 + DE)} = ${p6(wD)}; w_E = ${p6(100 - wD)}`],
        keystrokes: [`${DE} ÷ ${R4(1 + DE)} × 100 =`],
        errors: keep(ans, tol, [err('d-e-for-weight', 'Used D/E as the weight', DE * 100, 'The WACC weight is D/V = D/(D + E).'), err('weights-swapped', 'Gave the equity weight', 100 / (1 + DE), 'E/V is the equity weight; the question asks for debt.')]) };
    }
    const faceM = ri(r, 20, 200), sh = rs(r, 2, 40, 0.5), price = rs(r, 10, 90, 0.5); let q; do { q = rs(r, 90, 110, 0.5); } while (Math.abs(q - 100) < 4);
    const D = faceM * q / 100, E = sh * price, bookE = Math.round(E * rs(r, 0.4, 0.8, 0.05)), wD = D / (D + E) * 100, ans = R2(wD), tol = tolPct;
    return { stem: `${co} has bonds with a total face value of $${faceM} million, quoted at ${q}% of face value, and ${sh} million shares trading at ${m2(price)}. The book value of its equity is $${bookE} million. What weight should debt get in ${poss(co)} WACC, in %?`,
      givens: { style, faceM, q, sh, price, bookE }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Market value of debt ($ million)', D, '$'), step('Market value of equity ($ million)', E, '$'), step('w_D = D/(D + E)', wD, '%')],
      solution: [`D = $${faceM}M × ${q}% = $${f6(D)}M; E = ${sh}M × ${m2(price)} = $${f6(E)}M`, `w_D = ${f6(D)}/(${f6(D)} + ${f6(E)}) = ${p6(wD)}. WACC weights use market values, never face or book values.`],
      keystrokes: [`${faceM} × ${q / 100} ÷ (${faceM} × ${q / 100} + ${sh} × ${price}) × 100 =`],
      errors: keep(ans, tol, [err('face-for-market', 'Used the face value of the debt', faceM / (faceM + E) * 100, `The bonds trade at ${q}% of face: use their market value.`), err('book-for-market', 'Used the book value of equity', D / (D + bookE) * 100, 'Equity’s weight uses shares × market price.'), err('weights-swapped', 'Gave the equity weight', 100 - wD, 'The question asks for the debt weight.')]) };
  } },
  coc_wacc2: { concept: 'c14-wacc-debt-equity', difficulty: 1, make(r) {
    const D = ri(r, 20, 300); let E = ri(r, 20, 400); if (E === D) E += 10;
    const kD = rs(r, 4, 9, 0.25), kE = rs(r, 8, 16, 0.25), T = ri(r, 20, 35), V = D + E, co = firm(r);
    const kDa = kD * (1 - T / 100), wacc = (D * kDa + E * kE) / V, ans = R2(wacc), tol = tolPct;
    return { stem: `${co} has debt with a market value of $${D} million and a pre-tax cost of ${kD}%, and equity worth $${E} million with a cost of ${kE}%. The corporate tax rate is ${T}%. What is ${poss(co)} WACC, in % per annum?`,
      givens: { D, E, kD, kE, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('w_D = D/V', D / V * 100, '%'), step('After-tax k_D = k_D (1 − T)', kDa, '%'), step('WACC = w_D k_D (1 − T) + w_E k_E', wacc, '%')],
      solution: [`V = ${D} + ${E} = $${V}M; w_D = ${p6(D / V * 100)}, w_E = ${p6(E / V * 100)}`, `WACC = ${f6(D / V)} × ${kD} × (1 − ${T / 100}) + ${f6(E / V)} × ${kE} = ${p6(wacc)}`],
      keystrokes: [`(${D} × ${kD} × ${R4(1 - T / 100)} + ${E} × ${kE}) ÷ ${V} =`],
      errors: keep(ans, tol, [err('forgot-tax', 'Left out the debt tax shield', (D * kD + E * kE) / V, 'Use the after-tax cost of debt k_D (1 − T).'), err('weights-swapped', 'Swapped the weights', (E * kDa + D * kE) / V, 'Debt’s weight is D/V, equity’s is E/V.'), err('taxed-everything', 'Applied (1 − T) to the whole WACC', (D * kD + E * kE) / V * (1 - T / 100), 'Only interest is tax-deductible.')]) };
  } },
  coc_wacc_full: { concept: 'c14-wacc-debt-equity', difficulty: 3, multistep: true, make(r) {
    const faceM = ri(r, 40, 150), kD = rs(r, 4, 9, 0.25), price = rs(r, 10, 60, 0.5), g = rs(r, 2, 5, 0.5), T = ri(r, 20, 35), co = firm(r);
    const sh = Math.max(0.25, Math.round(faceM * rs(r, 0.8, 2.5, 0.1) / price * 4) / 4);
    let q; do { q = rs(r, 88, 112, 0.5); } while (Math.abs(q - 100) < 4);
    const D1 = R2(price * rs(r, 2, 6, 0.25) / 100), D = faceM * q / 100, E = sh * price, V = D + E, wD = D / V * 100, kE = D1 / price * 100 + g;
    const wacc = D / V * kD * (1 - T / 100) + E / V * kE, ans = R2(wacc), tol = tolPct;
    return { stem: `${co} has bonds with a total face value of $${faceM} million, quoted at ${q}% of face value and yielding ${kD}% (effective annual). It has ${sh} million shares trading at ${m2(price)}; next year’s dividend is expected to be ${m2(D1)}, growing at ${g}% a year. The corporate tax rate is ${T}%. What is ${poss(co)} WACC, in % per annum?`,
      givens: { faceM, q, kD, sh, price, D1, g, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Market value of debt ($ million)', D, '$'), step('Market value of equity ($ million)', E, '$'), step('w_D = D/V', wD, '%'), step('k_E = D_1/P_0 + g', kE, '%'), step('WACC', wacc, '%')],
      solution: [`D = ${faceM} × ${q}% = $${f6(D)}M; E = ${sh} × ${m2(price)} = $${f6(E)}M; w_D = ${p6(wD)}`, `k_E = ${m2(D1)} ÷ ${m2(price)} + ${g}% = ${p6(kE)}`, `WACC = ${f6(D / V)} × ${kD} × (1 − ${T / 100}) + ${f6(E / V)} × ${f6(kE)} = ${p6(wacc)}`],
      keystrokes: [`(${f6(D)} × ${kD} × ${R4(1 - T / 100)} + ${f6(E)} × ${f6(kE)}) ÷ ${f6(V)} =`],
      errors: keep(ans, tol, [err('face-weights', 'Weighted debt at face value', (faceM * kD * (1 - T / 100) + E * kE) / (faceM + E), 'Weights use the bonds’ market value, face × quote.'), err('forgot-tax', 'Left out the debt tax shield', (D * kD + E * kE) / V, 'Use k_D (1 − T).'), err('weights-swapped', 'Swapped the weights', (E * kD * (1 - T / 100) + D * kE) / V, 'Debt’s weight is D/V.'), err('forgot-g', 'Left the growth rate out of k_E', (D * kD * (1 - T / 100) + E * D1 / price * 100) / V, 'k_E = D_1/P_0 + g.')]) };
  } },
  coc_wacc3: { concept: 'c14-wacc-with-preferred', difficulty: 3, multistep: true, make(r) {
    const VD = ri(r, 60, 200), VP = ri(r, 30, 80), VE = ri(r, 80, 250), par = pick(r, [25, 50, 100]), beta = rs(r, 0.6, 1.8, 0.05), rf = rs(r, 2, 5, 0.25), T = ri(r, 25, 35), co = firm(r);
    const Dp = R2(par * rs(r, 5, 8, 0.25) / 100), Pp = R2(par * (1 + sgn(r) * rs(r, 5, 20, 1) / 100)), rm = R2(rf + rs(r, 4, 8, 0.25)); let y0, y1;
    do { y0 = rs(r, 3, 9, 0.25); y1 = rs(r, 4, 10, 0.25); } while (Math.abs(y1 - y0) < 0.5);
    const kP = Dp / Pp * 100, kE = rf + beta * (rm - rf), kDa = y1 * (1 - T / 100), V = VD + VP + VE, wacc = (VD * kDa + VP * kP + VE * kE) / V, ans = R2(wacc), tol = tolPct;
    const W = (kd, kp) => (VD * kd + VP * kp + VE * kE) / V;
    return { stem: `${poss(co)} capital at market values: debt $${VD} million, preferred shares $${VP} million, ordinary equity $${VE} million. The bonds were issued at a yield of ${y0}% and now yield ${y1}% (effective annual). The preferred shares (par ${m2(par)}) pay ${m2(Dp)} a year and trade at ${m2(Pp)}. The ordinary shares have a beta of ${beta}; the risk-free rate is ${rf}% and the expected market return is ${rm}%. The tax rate is ${T}%. What is ${poss(co)} WACC, in % per annum?`,
      givens: { VD, VP, VE, par, Dp, Pp, beta, rf, rm, y0, y1, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('k_P = D_P/P_P', kP, '%'), step('k_E = R_F + β (E[R_M] − R_F)', kE, '%'), step('After-tax k_D = today’s yield × (1 − T)', kDa, '%'), step('WACC', wacc, '%')],
      solution: [`k_P = ${m2(Dp)} ÷ ${m2(Pp)} = ${p6(kP)}; k_E = ${rf} + ${beta} × (${rm} − ${rf}) = ${p6(kE)}; k_D (1 − T) = ${y1} × ${R4(1 - T / 100)} = ${p6(kDa)}`, `V = ${VD} + ${VP} + ${VE} = $${V}M`, `WACC = (${VD} × ${f6(kDa)} + ${VP} × ${f6(kP)} + ${VE} × ${f6(kE)}) ÷ ${V} = ${p6(wacc)}`],
      keystrokes: [`(${VD} × ${f6(kDa)} + ${VP} × ${f6(kP)} + ${VE} × ${f6(kE)}) ÷ ${V} =`],
      errors: keep(ans, tol, [err('forgot-tax', 'Left out the debt tax shield', W(y1, kP), 'Interest is deductible: use k_D (1 − T).'), err('taxed-pref', 'Applied (1 − T) to preferred too', W(kDa, kP * (1 - T / 100)), 'Preferred dividends are not deductible.'), err('issue-yield', 'Used the yield at issue', W(y0 * (1 - T / 100), kP), 'Use today’s yield on the bonds.'), err('par-for-price', 'Divided the preferred dividend by par', W(kDa, Dp / par * 100), 'k_P uses the market price.')]) };
  } },
  coc_wacc_npv: { concept: 'c14-wacc-npv', difficulty: 2, multistep: true, make(r) {
    const D = ri(r, 20, 200), E = ri(r, 40, 300), kD = rs(r, 4, 8, 0.25), kE = rs(r, 9, 15, 0.25), T = ri(r, 25, 35), I0 = ri(r, 10, 80), N = ri(r, 4, 10), co = firm(r);
    const V = D + E, wacc = (D * kD * (1 - T / 100) + E * kE) / V, CF = R2(I0 / af(wacc / 100, N) * rs(r, 0.9, 1.12, 0.01)), A = af(wacc / 100, N), pv = CF * A, npv = pv - I0;
    const ans = R4(npv), tol = { abs: Math.max(0.01, R4(Math.abs(npv) * 0.002)) }, pre = (D * kD + E * kE) / V;
    return { stem: `${co} has debt with a market value of $${D} million (pre-tax cost ${kD}%) and equity worth $${E} million (cost ${kE}%); the tax rate is ${T}%. A project of average risk costs $${I0} million today and will return $${CF} million at the end of each of the next ${N} years. What is the project’s NPV at ${poss(co)} WACC? Answer in $ million.`,
      givens: { D, E, kD, kE, T, I0, CF, N }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('WACC', wacc, '%'), step(`Annuity factor at the WACC for ${N} years`, A, '', { abs: 0.001 }), step('PV of the inflows ($ million)', pv, '$'), step('NPV = PV − I_0 ($ million)', npv, '$', tol)],
      solution: [`WACC = (${D} × ${kD} × ${R4(1 - T / 100)} + ${E} × ${kE}) ÷ ${V} = ${p6(wacc)}`, `Annuity factor = (1 − (1 + ${f6(wacc / 100)})^(−${N}))/${f6(wacc / 100)} = ${f6(A)}`, `NPV = ${CF} × ${f6(A)} − ${I0} = $${f6(npv)} million: ${npv >= 0 ? 'accept' : 'reject'}.`],
      keystrokes: [`N = ${N}, I/Y = ${f6(wacc)}, PMT = ${CF}, FV = 0, CPT PV, then − ${I0}`],
      errors: keep(ans, tol, [err('pre-tax-kd', 'Discounted at a WACC with the pre-tax cost of debt', CF * af(pre / 100, N) - I0, 'The WACC uses the after-tax cost of debt.'), err('ke-only', 'Discounted at the cost of equity', CF * af(kE / 100, N) - I0, 'A project of average risk is discounted at the WACC.'), err('sum-undiscounted', 'Added up the cash flows without discounting', CF * N - I0, 'Discount each inflow at the WACC.')]) };
  } },
  coc_project_sml: { concept: 'c14-project-risk-sml', difficulty: 2, make(r) {
    const rf = rs(r, 2, 5, 0.25), mrp = rs(r, 4, 8, 0.25), bF = rs(r, 0.8, 1.3, 0.05), IRR = rs(r, 6, 20, 0.25), co = firm(r); let bP; do { bP = rs(r, 0.5, 2, 0.05); } while (Math.abs(bP - bF) < 0.3);
    const req = rf + bP * mrp, gap = IRR - req, ans = R2(gap), tol = tolPct;
    return { stem: `${co} has a beta of ${bF}. It is evaluating a project whose risk matches a pure-play beta of ${bP}. The project’s IRR is ${IRR}%. The risk-free rate is ${rf}% and the market risk premium is ${mrp}%. By how many percentage points does the project’s IRR exceed the return the SML requires for the project’s own risk (negative if it falls short)? Answer in %.`,
      givens: { rf, mrp, bF, bP, IRR }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Project required return R_F + β_P × MRP', req, '%'), step('IRR − required return', gap, '%')],
      solution: [`Required return for the project’s risk = ${rf} + ${bP} × ${mrp} = ${p6(req)} (not the firm’s ${p6(rf + bF * mrp)})`, `IRR − required = ${IRR} − ${f6(req)} = ${p6(gap)}: ${gap > 0 ? 'above the SML, accept' : 'below the SML, reject'}.`],
      keystrokes: [`${IRR} − (${rf} + ${bP} × ${mrp}) =`],
      errors: keep(ans, tol, [err('firm-rate', 'Used the firm’s beta', IRR - (rf + bF * mrp), 'Discount a project at a rate that reflects its own risk.'), err('forgot-rf-term', 'Left out R_F', IRR - bP * mrp, 'The SML starts from the risk-free rate.'), err('required-minus-irr', 'Subtracted the other way round', -gap, 'Positive means the IRR beats the required return.')]) };
  } },
  coc_subjective_npv: { concept: 'c14-pure-play-subjective', difficulty: 2, multistep: true, make(r) {
    const style = pick(r, ['subjective', 'pureplay']), wacc = rs(r, 7, 12, 0.25), co = firm(r), I0 = ri(r, 4, 80) * 25000, N = ri(r, 4, 10);
    let rate, cls, adj, bpp, rf, mrp, wrong;
    if (style === 'subjective') { cls = pick(r, ['high', 'low']); adj = rs(r, 2, 4, 0.5); rate = cls === 'high' ? wacc + adj : wacc - adj; wrong = cls === 'high' ? wacc - adj : wacc + adj; }
    else { rf = rs(r, 2, 5, 0.25); mrp = rs(r, 4, 8, 0.25); do { bpp = rs(r, 0.6, 2, 0.05); } while (Math.abs(rf + bpp * mrp - wacc) < 1); rate = rf + bpp * mrp; wrong = bpp * mrp; }
    const CF = Math.round(I0 / af(rate / 100, N) * rs(r, 0.85, 1.15, 0.01) / 100) * 100, A = af(rate / 100, N), npv = CF * A - I0, ans = R2(npv), tol = tolBig(ans);
    const tailS = `It costs ${money0(I0)} and returns ${money0(CF)} at the end of each of the next ${N} years.`;
    return { stem: style === 'subjective' ? `${co} has a WACC of ${wacc}% and adjusts discount rates subjectively: ${adj} percentage points are ${cls === 'high' ? 'added for high-risk' : 'subtracted for low-risk'} projects. A ${cls}-risk project is proposed. ${tailS} What is its NPV at the risk-adjusted rate? Answer in dollars.` : `${co} (WACC ${wacc}%) is evaluating a project outside its usual business. All-equity pure-play firms in that industry have a beta of ${bpp}; the risk-free rate is ${rf}% and the market risk premium is ${mrp}%. ${tailS} Using the pure-play discount rate, what is the project’s NPV? Answer in dollars.`,
      givens: style === 'subjective' ? { style, wacc, cls, adj, I0, CF, N } : { style, wacc, bpp, rf, mrp, I0, CF, N }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Project discount rate', rate, '%'), step('Annuity factor', A, '', { abs: 0.001 }), step('NPV', npv, '$', tol)],
      solution: [style === 'subjective' ? `Rate = ${wacc}% ${cls === 'high' ? '+' : '−'} ${adj}% = ${p6(rate)}` : `Pure-play rate = ${rf} + ${bpp} × ${mrp} = ${p6(rate)} (the firm’s WACC reflects the wrong risk)`, `Annuity factor = (1 − (1 + ${f6(rate / 100)})^(−${N}))/${f6(rate / 100)} = ${f6(A)}`, `NPV = ${money0(CF)} × ${f6(A)} − ${money0(I0)} = ${m2(npv)}`],
      keystrokes: [`N = ${N}, I/Y = ${f6(rate)}, PMT = ${CF}, FV = 0, CPT PV, then − ${I0}`],
      errors: keep(ans, tol, [err('firm-rate', 'Discounted at the firm’s WACC', CF * af(wacc / 100, N) - I0, 'A project with different risk needs its own discount rate.'), style === 'subjective' ? err('adjust-wrong-way', 'Adjusted the rate in the wrong direction', CF * af(wrong / 100, N) - I0, 'Riskier projects get a higher rate, safer ones a lower rate.') : err('forgot-rf-term', 'Left out R_F in the pure-play rate', CF * af(wrong / 100, N) - I0, 'k = R_F + β × MRP.'), err('sum-undiscounted', 'Added up the cash flows without discounting', CF * N - I0, 'Discount each inflow.')]) };
  } },
};

// ---- Chapter 16: capital structure
const CH16 = {
  cs_weights_de: { concept: 'c16-capital-structure', difficulty: 1, make(r) {
    const style = pick(r, ['dv', 'de']), co = firm(r);
    if (style === 'dv') {
      let dv = rs(r, 10, 70, 5); if (dv === 50) dv = 45;
      const de = dv / (100 - dv), ans = R4(de), tol = tolRatio;
      return { stem: `${co} targets a capital structure in which debt is ${dv}% of firm value (D/V). What is its target debt-to-equity ratio (D/E)? Answer as a decimal ratio.`,
        givens: { style, dv }, answer: ans, unit: '', tolerance: tol,
        steps: [step('E/V = 1 − D/V', 100 - dv, '%'), step('D/E = (D/V)/(E/V)', de, '', tol)],
        solution: [`E/V = 100% − ${dv}% = ${100 - dv}%`, `D/E = ${dv}/${100 - dv} = ${f6(de)}`],
        keystrokes: [`${dv} ÷ ${100 - dv} =`],
        errors: keep(ans, tol, [err('inverted', 'Gave E/D', (100 - dv) / dv, 'D/E puts debt on top.'), err('dv-as-de', 'Reported D/V as the ratio', dv / 100, 'D/V and D/E differ: D/E = (D/V)/(1 − D/V).')]) };
    }
    let de = rs(r, 0.2, 2, 0.05); if (de === 1) de = 1.25;
    const ev = 100 / (1 + de), ans = R2(ev), tol = tolPct;
    return { stem: `${co} has a debt-to-equity ratio of ${de} (market values). What percentage of the firm’s value is financed with equity (E/V), in %?`,
      givens: { style, de }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('D/V = (D/E)/(1 + D/E)', de / (1 + de) * 100, '%'), step('E/V = 1/(1 + D/E)', ev, '%')],
      solution: [`Take E = 1, so D = ${de} and V = ${R4(1 + de)}.`, `E/V = 1/${R4(1 + de)} = ${p6(ev)}; D/V = ${p6(100 - ev)}`],
      keystrokes: [`1 ÷ ${R4(1 + de)} × 100 =`],
      errors: keep(ans, tol, [err('gave-d-over-v', 'Gave the debt share D/V', de / (1 + de) * 100, 'The question asks for E/V.'), err('e-over-d', 'Inverted D/E and reported E/D', 100 / de, 'E/V = 1/(1 + D/E), not 1/(D/E).')]) };
  } },
  cs_eps_levered: { concept: 'c16-eps-ebit', difficulty: 2, multistep: true, make(r) {
    const N = ri(r, 4, 20) * 100000, P = rs(r, 10, 60, 0.5), frac = rs(r, 0.2, 0.5, 0.05), nb = Math.round(N * frac / 1000) * 1000, D = nb * P, kD = rs(r, 4, 9, 0.25), co = firm(r);
    const EBIT = Math.round(N * P * rs(r, 0.08, 0.2, 0.01) / 1000) * 1000, tax = r() < 0.6, T = tax ? ri(r, 20, 35) : 0;
    const N2 = N - nb, I = kD / 100 * D, NI = (EBIT - I) * (1 - T / 100), eps = NI / N2, ans = R2(eps), tol = tol$;
    return { stem: `${co} is all-equity with ${num(N)} shares trading at ${m2(P)}. It plans to borrow ${money0(D)} at ${kD}% and use the money to repurchase shares at the current price. Expected EBIT is ${money0(EBIT)}${tax ? ` and the tax rate is ${T}%` : ', and there are no taxes'}. What will EPS be after the recapitalisation? Answer in dollars per share.`,
      givens: tax ? { N, P, D, kD, EBIT, T } : { N, P, D, kD, EBIT }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Shares repurchased = D/P', nb, '', { abs: 0.5 }), step('Interest = k_D × D', I, '$'), step('Net income = (EBIT − interest)(1 − T)', NI, '$'), step('EPS = net income ÷ shares remaining', eps, '$', tol$)],
      solution: [`Shares repurchased = ${money0(D)} ÷ ${m2(P)} = ${num(nb)}, leaving ${num(N2)}.`, `Net income = (${money0(EBIT)} − ${m2(I)})${tax ? ` × (1 − ${T / 100})` : ''} = ${m2(NI)}`, `EPS = ${m2(NI)} ÷ ${num(N2)} = ${m2(eps)}`],
      keystrokes: [`(${EBIT} − ${kD / 100} × ${D})${tax ? ` × ${R4(1 - T / 100)}` : ''} ÷ ${N2} =`],
      errors: keep(ans, tol, [err('eps-old-shares', 'Divided by the original share count', NI / N, 'The repurchase reduces the number of shares.'), err('forgot-interest', 'Left out the interest', EBIT * (1 - T / 100) / N2, 'Interest is paid before shareholders.'), tax ? err('forgot-tax', 'Left out the tax', (EBIT - I) / N2, 'Net income is after tax.') : err('all-equity-eps', 'Gave the all-equity EPS', EBIT / N, 'The question asks for EPS after the debt-financed repurchase.')]) };
  } },
  cs_breakeven_ebit: { concept: 'c16-eps-ebit', difficulty: 2, make(r) {
    const N1 = ri(r, 4, 20) * 100000, P = rs(r, 10, 60, 0.5), frac = rs(r, 0.2, 0.5, 0.05), nb = Math.round(N1 * frac / 1000) * 1000, D = nb * P, kD = rs(r, 4, 9, 0.25), T = ri(r, 20, 35), co = firm(r);
    const N2 = N1 - nb, I = kD / 100 * D, BE = I * N1 / nb, ans = R2(BE), tol = tolBig(ans);
    return { stem: `${co} is all-equity with ${num(N1)} shares trading at ${m2(P)}. It is considering borrowing ${money0(D)} at ${kD}% to repurchase shares at that price. The tax rate is ${T}%. At what level of EBIT would EPS be the same with or without the debt? Answer in dollars.`,
      givens: { N1, P, D, kD, T }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Shares after the repurchase N_2', N2, '', { abs: 0.5 }), step('Interest = k_D × D', I, '$'), step('Break-even EBIT = interest × N_1/(N_1 − N_2)', BE, '$')],
      solution: [`Set EBIT(1 − T)/N_1 = (EBIT − I)(1 − T)/N_2; the (1 − T) cancels, so taxes do not move the break-even point.`, `N_2 = ${num(N1)} − ${num(nb)} = ${num(N2)}; I = ${kD}% × ${money0(D)} = ${m2(I)}`, `EBIT* = ${m2(I)} × ${num(N1)}/${num(nb)} = ${m2(BE)}`],
      keystrokes: [`${kD / 100} × ${D} × ${N1} ÷ ${nb} =`],
      errors: keep(ans, tol, [err('be-interest-only', 'Gave the interest bill', I, 'At EBIT = interest the levered EPS is zero, not equal to the unlevered EPS.'), err('be-wrong-shares', 'Used N_2 in the numerator', I * N2 / nb, 'EBIT* = I × N_1/(N_1 − N_2).'), err('tax-grossed', 'Divided by (1 − T)', BE / (1 - T / 100), 'The tax factor cancels from both sides.')]) };
  } },
  cs_homemade_leverage: { concept: 'c16-mm1-no-tax', difficulty: 2, make(r) {
    const N = ri(r, 5, 40) * 10000, P = rs(r, 10, 60, 0.5), dv = pick(r, [0.2, 0.25, 0.3, 0.4, 0.5]), V = N * P, D = Math.round(V * dv), n = 20 * ri(r, 5, 50), who = person(r), co = firm(r);
    const sell = n * D / V, ans = R2(sell), tol = { abs: 0.5 };
    return { stem: `${co} has ${num(N)} shares trading at ${m2(P)} and no debt; there are no taxes. It will borrow ${money0(D)} and repurchase shares at the market price, which (by MM Proposition I) does not change. ${who} will own ${n} shares after the repurchase and wants to undo the leverage, keeping the risk of the original all-equity firm. How many shares should ${who} sell, lending the proceeds at the firm’s borrowing rate?`,
      givens: { N, P, D, n }, answer: ans, unit: '', tolerance: tol,
      steps: [step('Firm value V = N × P', V, '$'), step('D/V after the recapitalisation', D / V * 100, '%'), step('Shares to sell = shares held × D/V', sell, '', tol)],
      solution: [`V = ${num(N)} × ${m2(P)} = ${money0(V)}; D/V = ${money0(D)}/${money0(V)} = ${p6(D / V * 100)}`, `Homemade unlevering: sell the fraction D/V of the shares and lend the proceeds, so the portfolio holds equity and debt in the firm’s proportions: ${n} × ${f6(D / V)} = ${f6(sell)} shares.`],
      keystrokes: [`${n} × ${D} ÷ ${V} =`],
      errors: keep(ans, tol, [err('de-not-dv', 'Used D/E instead of D/V', n * D / (V - D), 'Sell the fraction D/V of the holding.'), err('firm-buyback-count', 'Gave the number of shares the firm repurchases', D / P, 'The question asks about the investor’s own trade.'), err('sold-ev', 'Sold the fraction E/V', n * (V - D) / V, 'To unlever, sell the debt fraction D/V and lend it.')]) };
  } },
  cs_mm2_notax: { concept: 'c16-mm2-no-tax', difficulty: 2, make(r) {
    const style = pick(r, ['amounts', 'dv']), kU = rs(r, 8, 14, 0.25), kD = rs(r, 3, 7, 0.25), co = firm(r); let D, E, dvp, DE, DV;
    if (style === 'amounts') { E = ri(r, 20, 300); D = Math.round(E * rs(r, 0.2, 1.5, 0.05)); if (D === E) D += 5; DE = D / E; DV = D / (D + E); } else { dvp = rs(r, 10, 60, 5); DE = dvp / (100 - dvp); DV = dvp / 100; }
    const kE = kU + DE * (kU - kD), ans = R2(kE), tol = tolPct;
    return { stem: `${style === 'amounts' ? `${co} has debt worth $${D} million and equity worth $${E} million` : `${co} finances ${dvp}% of its value with debt (D/V)`}, and there are no taxes. Its cost of debt is ${kD}% and its unlevered cost of capital (the return on its assets) is ${kU}%. Using MM Proposition II, what is its cost of equity, in % per annum?`,
      givens: style === 'amounts' ? { style, D, E, kU, kD } : { style, dvp, kU, kD }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('D/E', DE, '', { abs: 0.005 }), step('k_E = k_U + (D/E)(k_U − k_D)', kE, '%')],
      solution: [style === 'amounts' ? `D/E = ${D}/${E} = ${f6(DE)}` : `D/E = ${dvp}/${100 - dvp} = ${f6(DE)}`, `k_E = ${kU} + ${f6(DE)} × (${kU} − ${kD}) = ${p6(kE)}: equity holders demand more as leverage rises, while the WACC stays at k_U.`],
      keystrokes: [`${kU} + ${f6(DE)} × (${kU} − ${kD}) =`],
      errors: keep(ans, tol, [err('de-vs-dv', 'Used D/V instead of D/E', kU + DV * (kU - kD), 'MM II multiplies the spread by D/E.'), err('wacc-unchanged', 'Gave the unlevered cost of capital', kU, 'k_U is the WACC; the cost of equity rises with leverage.'), err('kd-for-spread', 'Multiplied D/E by k_D instead of (k_U − k_D)', kU + DE * kD, 'The premium is (D/E)(k_U − k_D).'), err('inverted-de', 'Used E/D', kU + (kU - kD) / DE, 'The ratio is debt over equity.')]) };
  } },
  cs_beta_relever: { concept: 'c16-beta-leverage', difficulty: 2, make(r) {
    const bE = rs(r, 0.8, 1.8, 0.05), DEc = rs(r, 0.1, 0.8, 0.05), T = ri(r, 20, 35), co = firm(r); let DEt; do { DEt = rs(r, 0.2, 1.5, 0.05); } while (Math.abs(DEt - DEc) < 0.2);
    const t = 1 - T / 100, bU = bE / (1 + t * DEc), bN = bU * (1 + t * DEt), ans = R4(bN), tol = tolRatio;
    return { stem: `${co} has an equity beta of ${bE} at a debt-to-equity ratio of ${DEc}. The tax rate is ${T}%. Using β_E = β_U [1 + (1 − T) D/E], what would its equity beta be at a debt-to-equity ratio of ${DEt}?`,
      givens: { bE, DEc, DEt, T }, answer: ans, unit: '', tolerance: tol,
      steps: [step('Unlevered (asset) beta β_U', bU, '', tolRatio), step('Relevered β_E at the target D/E', bN, '', tolRatio)],
      solution: [`Unlever: β_U = ${bE}/[1 + ${t} × ${DEc}] = ${f6(bU)}`, `Relever: β_E = ${f6(bU)} × [1 + ${t} × ${DEt}] = ${f6(bN)}: ${DEt > DEc ? 'more' : 'less'} debt makes equity ${DEt > DEc ? 'riskier' : 'safer'}.`],
      keystrokes: [`${bE} ÷ (1 + ${t} × ${DEc}) × (1 + ${t} × ${DEt}) =`],
      errors: keep(ans, tol, [err('beta-direction', 'Applied the leverage adjustments the wrong way round', bE * (1 + t * DEc) / (1 + t * DEt), 'Divide by the current leverage factor, multiply by the target one.'), err('beta-no-tax-formula', 'Left out (1 − T)', bE / (1 + DEc) * (1 + DEt), 'With corporate taxes the factor is 1 + (1 − T) D/E.'), err('reported-asset-beta', 'Gave the unlevered beta', bU, 'Relever β_U at the target D/E.')]) };
  } },
  cs_its_pv: { concept: 'c16-interest-tax-shield', difficulty: 1, make(r) {
    const ask = pick(r, ['pv', 'annual']), D = ri(r, 5, 200) * 100000, kD = rs(r, 4, 9, 0.25), T = ri(r, 20, 35), co = firm(r);
    const I = kD / 100 * D, ann = I * T / 100, pv = D * T / 100, val = ask === 'pv' ? pv : ann, ans = R2(val), tol = tolBig(ans);
    return { stem: `${co} has ${money0(D)} of permanent debt at ${kD}% interest and a corporate tax rate of ${T}%. ${ask === 'pv' ? 'What is the present value of its interest tax shields (perpetual debt, discounted at the cost of debt)?' : 'What is its annual interest tax shield?'} Answer in dollars.`,
      givens: { ask, D, kD, T }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Annual interest = k_D × D', I, '$'), step(ask === 'pv' ? 'PV(ITS) = (T × k_D × D)/k_D = T × D' : 'Annual tax shield = T × interest', val, '$')],
      solution: [`Interest = ${kD}% × ${money0(D)} = ${m2(I)}; tax shield = ${T}% × ${m2(I)} = ${m2(ann)} a year.`, ask === 'pv' ? `As a perpetuity discounted at k_D: ${m2(ann)} ÷ ${kD / 100} = T × D = ${m2(pv)}` : `Its present value, if the debt is permanent, would be T × D = ${m2(pv)}.`],
      keystrokes: [ask === 'pv' ? `${T / 100} × ${D} =` : `${T / 100} × ${kD / 100} × ${D} =`],
      errors: keep(ans, tol, ask === 'pv'
        ? [err('its-annual-not-pv', 'Gave one year’s tax shield', ann, 'The shield recurs forever: its PV is T × D.'), err('its-one-minus-t', 'Used (1 − T) × D', D * (1 - T / 100), 'The shield is T × D.'), err('interest-not-shield', 'Gave the annual interest', I, 'Only the tax saved on interest is the shield.')]
        : [err('pv-not-annual', 'Gave the present value T × D', pv, 'The question asks for one year’s shield.'), err('its-one-minus-t', 'Used (1 − T) × interest', I * (1 - T / 100), 'The shield is T × interest.'), err('interest-not-shield', 'Gave the interest bill', I, 'Multiply the interest by T.')]) };
  } },
  cs_mm1_tax: { concept: 'c16-mm1-tax', difficulty: 2, make(r) {
    const ask = pick(r, ['VL', 'E']), EBIT = ri(r, 10, 90) * 10000, T = ri(r, 20, 35), kU = rs(r, 8, 16, 0.25), co = firm(r);
    const VU = EBIT * (1 - T / 100) / (kU / 100), D = Math.round(VU * rs(r, 0.2, 0.6, 0.05) / 10000) * 10000, its = T / 100 * D, VL = VU + its, E = VL - D, val = ask === 'VL' ? VL : E, ans = R2(val), tol = tolBig(ans);
    const steps = [step('V_U = EBIT (1 − T)/k_U', VU, '$'), step('PV(ITS) = T × D', its, '$'), step('V_L = V_U + T × D', VL, '$')];
    if (ask === 'E') steps.push(step('E = V_L − D', E, '$'));
    return { stem: `${co} expects perpetual EBIT of ${money0(EBIT)} a year. Unlevered, its cost of capital would be ${kU}%. It has ${money0(D)} of permanent debt and a corporate tax rate of ${T}%. Using MM Proposition I with taxes, what is ${ask === 'VL' ? 'the value of the levered firm' : 'the market value of its equity'}? Answer in dollars.`,
      givens: { ask, EBIT, T, kU, D }, answer: ans, unit: '$', tolerance: tol, steps,
      solution: [`V_U = ${money0(EBIT)} × (1 − ${T / 100}) ÷ ${kU / 100} = ${m2(VU)}`, `V_L = V_U + T D = ${m2(VU)} + ${m2(its)} = ${m2(VL)}${ask === 'E' ? `; E = V_L − D = ${m2(VL)} − ${money0(D)} = ${m2(E)}` : ''}`],
      keystrokes: [`${EBIT} × ${R4(1 - T / 100)} ÷ ${kU / 100} + ${T / 100} × ${D}${ask === 'E' ? ` − ${D}` : ''} =`],
      errors: keep(ans, tol, ask === 'VL'
        ? [err('forgot-its', 'Left out the tax shield', VU, 'With taxes V_L = V_U + T × D.'), err('its-one-minus-t', 'Added (1 − T) × D', VU + (1 - T / 100) * D, 'The PV of the tax shield is T × D.'), err('pre-tax-ebit', 'Capitalised EBIT before tax', EBIT / (kU / 100) + its, 'The unlevered firm’s cash flow is EBIT (1 − T).')]
        : [err('reported-firm-value', 'Gave the levered firm value', VL, 'Equity is V_L − D.'), err('forgot-its', 'Left out the tax shield', VU - D, 'V_L = V_U + T × D before subtracting the debt.'), err('subtracted-its', 'Subtracted the tax shield', VU - its - D, 'The tax shield adds value.')]) };
  } },
  cs_mm2_tax: { concept: 'c16-mm2-tax', difficulty: 2, make(r) {
    const kU = rs(r, 8, 14, 0.25), kD = rs(r, 3, 7, 0.25), E = ri(r, 20, 300), T = ri(r, 20, 35), co = firm(r); let D = Math.round(E * rs(r, 0.2, 1.5, 0.05)); if (D === E) D += 5;
    const t = 1 - T / 100, kE = kU + D / E * t * (kU - kD), ans = R2(kE), tol = tolPct;
    return { stem: `${co} has debt worth $${D} million and equity worth $${E} million. Its unlevered cost of capital is ${kU}%, its cost of debt is ${kD}% and the corporate tax rate is ${T}%. Using MM Proposition II with taxes, what is its cost of equity, in % per annum?`,
      givens: { kU, kD, D, E, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('(D/E)(1 − T)', D / E * t, '', { abs: 0.005 }), step('k_E = k_U + (D/E)(1 − T)(k_U − k_D)', kE, '%')],
      solution: [`D/E = ${D}/${E} = ${f6(D / E)}; × (1 − ${T / 100}) = ${f6(D / E * t)}`, `k_E = ${kU} + ${f6(D / E * t)} × (${kU} − ${kD}) = ${p6(kE)}`],
      keystrokes: [`${kU} + ${D} ÷ ${E} × ${t} × (${kU} − ${kD}) =`],
      errors: keep(ans, tol, [err('no-tax-mm2', 'Left out (1 − T)', kU + D / E * (kU - kD), 'With corporate taxes the leverage premium is scaled by (1 − T).'), err('inverted-de', 'Used E/D', kU + E / D * t * (kU - kD), 'The ratio is debt over equity.'), err('de-vs-dv', 'Used D/V instead of D/E', kU + D / (D + E) * t * (kU - kD), 'MM II uses D/E.'), err('kd-for-spread', 'Multiplied by k_D instead of (k_U − k_D)', kU + D / E * t * kD, 'The premium is (D/E)(1 − T)(k_U − k_D).')]) };
  } },
  cs_unlever_ke: { concept: 'c16-mm2-tax', difficulty: 3, make(r) {
    const kE = rs(r, 9, 18, 0.25), kD = rs(r, 3, 7, 0.25), DE = rs(r, 0.2, 1.5, 0.05), T = ri(r, 20, 35), co = firm(r);
    const t = 1 - T / 100, x = DE * t, kU = (kE + kD * x) / (1 + x), ans = R2(kU), tol = tolPct;
    return { stem: `${poss(co)} equity costs ${kE}% and its debt costs ${kD}%. Its debt-to-equity ratio is ${DE} and the corporate tax rate is ${T}%. Using MM Proposition II with taxes, what is ${poss(co)} unlevered cost of capital k_U, in % per annum?`,
      givens: { kE, kD, DE, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('(D/E)(1 − T)', x, '', { abs: 0.001 }), step('k_U = [k_E + k_D (D/E)(1 − T)]/[1 + (D/E)(1 − T)]', kU, '%')],
      solution: [`Rearrange k_E = k_U + (D/E)(1 − T)(k_U − k_D): k_U = [k_E + k_D (D/E)(1 − T)]/[1 + (D/E)(1 − T)].`, `(D/E)(1 − T) = ${DE} × ${t} = ${f6(x)}; k_U = (${kE} + ${kD} × ${f6(x)})/(1 + ${f6(x)}) = ${p6(kU)}`],
      keystrokes: [`(${kE} + ${kD} × ${f6(x)}) ÷ (1 + ${f6(x)}) =`],
      errors: keep(ans, tol, [err('wacc-as-ku', 'Computed the after-tax WACC', (kE + DE * kD * t) / (1 + DE), 'With taxes the WACC is below k_U; rearrange MM II instead.'), err('ke-as-ku', 'Gave the cost of equity', kE, 'k_E includes a leverage premium; strip it out.'), err('no-tax-unlever', 'Left out (1 − T)', (kE + kD * DE) / (1 + DE), 'Use the with-tax version: (D/E)(1 − T).')]) };
  } },
  cs_wacc_lev: { concept: 'c16-wacc-leverage', difficulty: 3, multistep: true, make(r) {
    const D = ri(r, 10, 60), E = ri(r, 40, 150), kD = rs(r, 3, 7, 0.25), kE = rs(r, 9, 15, 0.25), T = ri(r, 20, 35), dD = ri(r, 5, Math.min(30, Math.floor(E / 2))), co = firm(r);
    const t = 1 - T / 100, V0 = D + E, w0 = (D * kD * t + E * kE) / V0, kU = (kE + kD * D / E * t) / (1 + D / E * t), V1 = V0 + T / 100 * dD, D1 = D + dD, E1 = V1 - D1;
    const kE1 = kU + D1 / E1 * t * (kU - kD), w1 = (D1 * kD * t + E1 * kE1) / V1, ans = R2(w1), tol = tolPct;
    const Eo = V0 - D1, kEo = kU + D1 / Eo * t * (kU - kD), wOld = (D1 * kD * t + Eo * kEo) / V0, kEw = w0 + D1 / E1 * t * (w0 - kD), wW = (D1 * kD * t + E1 * kEw) / V1;
    return { stem: `${co} has debt worth $${D} million (cost ${kD}%) and equity worth $${E} million (cost ${kE}%); the tax rate is ${T}%. It will issue $${dD} million of new permanent debt at the same rate and use all of it to repurchase shares. Assuming MM with corporate taxes, what will its WACC be after the change, in % per annum?`,
      givens: { D, E, kD, kE, T, dD }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('WACC before', w0, '%'), step('k_U (unlevered cost of capital)', kU, '%'), step('Firm value after = V + T × ΔD ($ million)', V1, '$'), step('w_D after', D1 / V1 * 100, '%'), step('k_E after (MM II with taxes)', kE1, '%'), step('WACC after', w1, '%')],
      solution: [`Before: WACC = (${D} × ${kD} × ${t} + ${E} × ${kE}) ÷ ${V0} = ${p6(w0)}; k_U = [${kE} + ${kD} × (${D}/${E}) × ${t}]/[1 + (${D}/${E}) × ${t}] = ${p6(kU)}`, `After: V = ${V0} + ${T / 100} × ${dD} = $${f6(V1)}M; D = $${D1}M, E = $${f6(E1)}M`, `k_E = ${f6(kU)} + (${D1}/${f6(E1)}) × ${t} × (${f6(kU)} − ${kD}) = ${p6(kE1)}`, `WACC = (${D1} × ${kD} × ${t} + ${f6(E1)} × ${f6(kE1)}) ÷ ${f6(V1)} = ${p6(w1)}: more debt, more tax shield, lower WACC.`],
      keystrokes: [`(${D1} × ${kD} × ${t} + ${f6(E1)} × ${f6(kE1)}) ÷ ${f6(V1)} =`],
      errors: keep(ans, tol, [err('old-firm-value', 'Kept the old firm value', wOld, `The new tax shield adds T × ΔD = $${f6(T / 100 * dD)}M to the firm’s value.`), err('wacc-as-ku', 'Used the old WACC as k_U', wW, 'Unlever the cost of equity to find k_U; the WACC already includes the tax shield.'), err('old-ke', 'Kept the old cost of equity', (D1 * kD * t + E1 * kE) / V1, 'More leverage raises k_E (MM II).'), err('wacc-unchanged', 'Assumed the WACC is unchanged', w0, 'With taxes, more debt lowers the WACC.')]) };
  } },
  cs_recap_equity: { concept: 'c16-recapitalisation', difficulty: 2, make(r) {
    const E0 = ri(r, 20, 200), D = Math.round(E0 * rs(r, 0.15, 0.5, 0.05)), T = ri(r, 20, 35), co = firm(r);
    const its = T / 100 * D, Ea = E0 - D + its, ans = R2(Ea), tol = tolM(ans);
    return { stem: `${co} is all-equity, with equity worth $${E0} million. It will issue $${D} million of permanent debt and use all of it to repurchase shares. The corporate tax rate is ${T}%. Using MM with corporate taxes, what is the market value of the remaining equity after the recapitalisation? Answer in $ million.`,
      givens: { E0, D, T }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Tax shield gained T × ΔD ($ million)', its, '$'), step('E after = E before − buyback + T × ΔD', Ea, '$')],
      solution: [`Firm value rises by the tax shield: V = ${E0} + ${T / 100} × ${D} = $${f6(E0 + its)}M.`, `Equity after = ${E0} − ${D} + ${f6(its)} = $${f6(Ea)}M`],
      keystrokes: [`${E0} − ${D} + ${T / 100} × ${D} =`],
      errors: keep(ans, tol, [err('forgot-its', 'Left out the tax shield', E0 - D, 'Issuing debt adds T × ΔD of value, which goes to shareholders.'), err('reported-firm-value', 'Gave the firm value', E0 + its, 'Subtract the debt used for the buyback.'), err('subtracted-its', 'Subtracted the tax shield', E0 - D - its, 'The tax shield raises the value of equity.')]) };
  } },
  cs_recap_roe: { concept: 'c16-recapitalisation', difficulty: 3, multistep: true, make(r) {
    const E0 = ri(r, 30, 200), D = Math.round(E0 * rs(r, 0.2, 0.5, 0.05)), kD = rs(r, 3, 7, 0.25), T = ri(r, 20, 35), EBIT = R2(E0 * rs(r, 0.08, 0.15, 0.005)), co = firm(r);
    const I = kD / 100 * D, its = T / 100 * D, Ea = E0 - D + its, NI = (EBIT - I) * (1 - T / 100), roe = NI / Ea * 100, ans = R2(roe), tol = tolPct;
    return { stem: `${co} is all-equity, worth $${E0} million, with expected perpetual EBIT of $${EBIT} million. It will borrow $${D} million of permanent debt at ${kD}% and use it all to buy back shares. The corporate tax rate is ${T}%. Using MM with taxes, what will the expected return on equity (net income ÷ equity value) be after the recapitalisation, in % per annum?`,
      givens: { E0, EBIT, D, kD, T }, answer: ans, unit: '%', tolerance: tol,
      steps: [step('Interest = k_D × D ($ million)', I, '$'), step('PV of tax shield T × D ($ million)', its, '$'), step('Equity after = E − D + T × D ($ million)', Ea, '$'), step('Net income = (EBIT − interest)(1 − T) ($ million)', NI, '$'), step('Return on equity', roe, '%')],
      solution: [`Interest = ${kD}% × ${D} = $${f6(I)}M; equity after = ${E0} − ${D} + ${T / 100} × ${D} = $${f6(Ea)}M`, `Net income = (${EBIT} − ${f6(I)}) × (1 − ${T / 100}) = $${f6(NI)}M`, `Return on equity = ${f6(NI)}/${f6(Ea)} = ${p6(roe)} (it was ${p6(EBIT * (1 - T / 100) / E0 * 100)} unlevered)`],
      keystrokes: [`(${EBIT} − ${kD / 100} × ${D}) × ${R4(1 - T / 100)} ÷ (${E0} − ${D} + ${T / 100} × ${D}) × 100 =`],
      errors: keep(ans, tol, [err('old-equity-base', 'Divided by the equity value before the buyback', NI / E0 * 100, 'After the buyback equity is E − D + T × D.'), err('forgot-its', 'Left out the tax shield in the equity value', NI / (E0 - D) * 100, 'The tax shield adds T × D to equity.'), err('forgot-interest', 'Left out the interest', EBIT * (1 - T / 100) / Ea * 100, 'Shareholders get what is left after interest.'), err('forgot-tax', 'Left out the tax', (EBIT - I) / Ea * 100, 'Net income is after tax.')]) };
  } },
  cs_tradeoff: { concept: 'c16-tradeoff-optimal', difficulty: 2, make(r) {
    const VU = ri(r, 50, 400), T = ri(r, 20, 35), co = firm(r);
    const Dl = [Math.round(VU * rs(r, 0.1, 0.2, 0.05)), Math.round(VU * rs(r, 0.3, 0.4, 0.05)), Math.round(VU * rs(r, 0.55, 0.7, 0.05))];
    const s12 = T / 100 * (Dl[1] - Dl[0]), s23 = T / 100 * (Dl[2] - Dl[1]);
    const C1 = R2(s12 * rs(r, 0.05, 0.3, 0.05)), C2 = R2(C1 + s12 * rs(r, 0.3, 0.6, 0.05)), C3 = R2(C2 + s23 * rs(r, 1.4, 2, 0.05)), C = [C1, C2, C3];
    const VL = Dl.map((d, i) => VU + T / 100 * d - C[i]), best = Math.max(...VL), ans = R2(best), tol = tolM(ans), bi = VL.indexOf(best);
    return { stem: `${co} is worth $${VU} million unlevered and pays tax at ${T}%. Its CFO estimates the present value of financial distress costs at three debt levels: $${Dl[0]} million of debt, $${C1} million; $${Dl[1]} million, $${C2} million; $${Dl[2]} million, $${C3} million. Using V_L = V_U + T × D − PV(distress costs), what is the highest firm value among these choices? Answer in $ million.`,
      givens: { VU, T, Dl, C }, answer: ans, unit: '$', tolerance: tol,
      steps: [step(`V_L with $${Dl[0]}M of debt`, VL[0], '$'), step(`V_L with $${Dl[1]}M of debt`, VL[1], '$'), step(`V_L with $${Dl[2]}M of debt`, VL[2], '$')],
      solution: [`V_L = ${VU} + ${T / 100} × D − PV(costs): ${VL.map((v, i) => `$${Dl[i]}M gives $${f6(v)}M`).join('; ')}.`, `The best is $${f6(best)}M at $${Dl[bi]}M of debt: beyond it, extra distress costs outweigh the extra tax shield (the trade-off theory).`],
      keystrokes: [`${VU} + ${T / 100} × ${Dl[bi]} − ${C[bi]} =`],
      errors: keep(ans, tol, [err('forgot-costs', 'Ignored the distress costs', VU + T / 100 * Dl[2], 'The trade-off theory subtracts the PV of financial distress costs.'), err('picked-max-debt', 'Chose the highest debt level', VL[2], 'Distress costs grow faster than the tax shield at high debt.'), err('its-one-minus-t', 'Used (1 − T) × D as the tax shield', Math.max(...Dl.map((d, i) => VU + (1 - T / 100) * d - C[i])), 'The PV of the tax shield is T × D.')]) };
  } },
};

// ---- Chapters 15 (raising capital) and 26 (personal finance)
const CH15 = {
  rc_premoney: { concept: 'c15-pre-post-money', difficulty: 1, make(r) {
    const style = pick(r, ['pct', 'shares']), who = person(r), co = firm(r);
    if (style === 'pct') {
      const I = ri(r, 2, 40) * 50000, f = pick(r, [10, 12.5, 15, 20, 25, 30, 40]), post = I / (f / 100), pre = post - I, ans = R2(pre), tol = tolBig(ans);
      return { stem: `${who} invests ${money0(I)} in ${co} in exchange for ${f}% of the company after the investment. What is ${poss(co)} pre-money valuation? Answer in dollars.`,
        givens: { style, I, f }, answer: ans, unit: '$', tolerance: tol,
        steps: [step('Post-money value = investment ÷ stake', post, '$'), step('Pre-money value = post-money − investment', pre, '$')],
        solution: [`Post-money = ${money0(I)} ÷ ${f / 100} = ${m2(post)}`, `Pre-money = ${m2(post)} − ${money0(I)} = ${m2(pre)}`],
        keystrokes: [`${I} ÷ ${f / 100} − ${I} =`],
        errors: keep(ans, tol, [err('gave-post-money', 'Gave the post-money value', post, 'Pre-money excludes the new investment.'), err('one-minus-stake', 'Divided the investment by the founders’ stake', I / (1 - f / 100), 'The investor’s stake prices the whole firm: post-money = I ÷ stake.')]) };
    }
    const Ns = ri(r, 3, 20) * 100000, n = ri(r, 1, 8) * 25000, price = rs(r, 0.5, 5, 0.25), I = n * price, pre = price * Ns, ans = R2(pre), tol = tolBig(ans);
    return { stem: `${who} invests ${money0(I)} in ${co} for ${num(n)} newly issued shares. Before the investment the founders held ${num(Ns)} shares. What is ${poss(co)} pre-money valuation? Answer in dollars.`,
      givens: { style, I, n, Ns }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Price per share = investment ÷ new shares', price, '$', tol$), step('Pre-money = price × shares before the round', pre, '$')],
      solution: [`Price = ${money0(I)} ÷ ${num(n)} = ${m2(price)} per share`, `Pre-money = ${m2(price)} × ${num(Ns)} = ${m2(pre)}; post-money adds the new shares: ${m2(price * (Ns + n))}`],
      keystrokes: [`${I} ÷ ${n} × ${Ns} =`],
      errors: keep(ans, tol, [err('gave-post-money', 'Gave the post-money value', price * (Ns + n), 'Pre-money counts only the shares before the round.'), err('new-only', 'Reported the investment', I, 'Value the founders’ existing shares at the round price.')]) };
  } },
  rc_founder_stake: { concept: 'c15-pre-post-money', difficulty: 2, make(r) {
    const ask = pick(r, ['value', 'own']), co = firm(r), Fs = ri(r, 1, 5) * 1000000, c = rs(r, 0.01, 0.1, 0.01), As = ri(r, 2, 10) * 100000, Ap = rs(r, 0.25, 1.5, 0.05), Vn = ri(r, 5, 20) * 100000, Pn = rs(r, 1.5, 6, 0.25);
    const tot = Fs + As + Vn, val = Fs * Pn, own = Fs / tot * 100, ans = ask === 'value' ? R2(val) : R2(own), tol = ask === 'value' ? tolBig(ans) : tolPct;
    return { stem: `${poss(co)} founders hold ${num(Fs)} shares, bought for ${m2(c)} each. An angel investor later bought ${num(As)} new shares at ${m2(Ap)}. Now a venture capital fund buys ${num(Vn)} new shares at ${m2(Pn)} each. ${ask === 'value' ? 'What is the post-money value of the founders’ stake? Answer in dollars.' : 'What percentage of the company do the founders own after the venture capital round, in %?'}`,
      givens: { ask, Fs, c, As, Ap, Vn, Pn }, answer: ans, unit: ask === 'value' ? '$' : '%', tolerance: tol,
      steps: [step('Shares outstanding after the round', tot, '', { abs: 0.5 }), ask === 'value' ? step('Founders’ stake = founders’ shares × round price', val, '$') : step('Founders’ ownership = founders’ shares ÷ total', own, '%')],
      solution: [`After the round: ${num(Fs)} + ${num(As)} + ${num(Vn)} = ${num(tot)} shares.`, ask === 'value' ? `Founders’ stake = ${num(Fs)} × ${m2(Pn)} = ${m2(val)} (post-money value of the firm ${m2(tot * Pn)}).` : `Founders own ${num(Fs)}/${num(tot)} = ${p6(own)}.`],
      keystrokes: [ask === 'value' ? `${Fs} × ${Pn} =` : `${Fs} ÷ ${tot} × 100 =`],
      errors: keep(ans, tol, ask === 'value'
        ? [err('book-cost', 'Valued the shares at what the founders paid', Fs * c, 'Each round prices every share at the round price.'), err('angel-price', 'Used the angel’s price', Fs * Ap, 'Use the latest round price.'), err('post-money', 'Gave the post-money value of the whole firm', tot * Pn, 'The question asks for the founders’ stake only.')]
        : [err('shares-before', 'Ignored the new venture capital shares', Fs / (Fs + As) * 100, 'The new shares dilute everyone.'), err('ignored-angel', 'Left out the angel’s shares', Fs / (Fs + Vn) * 100, 'Count every share outstanding.'), err('new-only', 'Gave the venture fund’s stake', Vn / tot * 100, 'The question asks for the founders’ share.')]) };
  } },
  rc_ipo_comparables: { concept: 'c15-ipo-process', difficulty: 2, make(r) {
    const ask = pick(r, ['pe', 'ps']), co = firm(r), E = ri(r, 5, 60) * 100000, Rev = E * rs(r, 6, 15, 0.5), pe = rs(r, 12, 30, 0.5), ps = rs(r, 1, 4, 0.1);
    const S = Math.max(100000, Math.round(pe * E / rs(r, 8, 40, 0.5) / 100000) * 100000), newS = Math.round(S * rs(r, 0.15, 0.35, 0.05));
    const price = ask === 'pe' ? pe * E / S : ps * Rev / S, ans = R2(price), tol = tol$;
    return { stem: `${co} is going public. After the IPO it will have ${num(S)} shares outstanding, of which ${num(newS)} are new shares sold in the IPO. Last year it earned net income of ${money0(E)} on revenue of ${money0(Rev)}. Comparable firms went public at a price-earnings ratio of ${pe} and a price-to-revenue ratio of ${ps}. Using the ${ask === 'pe' ? 'price-earnings' : 'price-to-revenue'} multiple, what IPO price per share is implied? Answer in dollars.`,
      givens: { ask, S, newS, E, Rev, pe, ps }, answer: ans, unit: '$', tolerance: tol,
      steps: [step(ask === 'pe' ? 'Equity value = P/E × earnings' : 'Equity value = P/S × revenue', ask === 'pe' ? pe * E : ps * Rev, '$'), step('Price = equity value ÷ shares after the IPO', price, '$', tol$)],
      solution: [ask === 'pe' ? `Equity value = ${pe} × ${money0(E)} = ${m2(pe * E)}` : `Equity value = ${ps} × ${money0(Rev)} = ${m2(ps * Rev)}`, `Price = ${m2(ask === 'pe' ? pe * E : ps * Rev)} ÷ ${num(S)} = ${m2(price)} (the multiples apply to all shares outstanding after the IPO).`],
      keystrokes: [ask === 'pe' ? `${pe} × ${E} ÷ ${S} =` : `${ps} × ${Rev} ÷ ${S} =`],
      errors: keep(ans, tol, ask === 'pe'
        ? [err('pe-on-revenue', 'Applied the P/E to revenue', pe * Rev / S, 'A P/E multiplies earnings.'), err('shares-before', 'Divided by the shares before the IPO', pe * E / (S - newS), 'Use all shares outstanding after the IPO.'), err('ratio-on-earnings', 'Used the price-to-revenue multiple instead', ps * Rev / S, 'The question asks for the P/E valuation.')]
        : [err('ratio-on-earnings', 'Applied the price-to-revenue ratio to earnings', ps * E / S, 'A price-to-revenue ratio multiplies revenue.'), err('shares-before', 'Divided by the shares before the IPO', ps * Rev / (S - newS), 'Use all shares outstanding after the IPO.'), err('pe-instead', 'Used the P/E multiple instead', pe * E / S, 'The question asks for the price-to-revenue valuation.')]) };
  } },
  rc_spread: { concept: 'c15-underwriting', difficulty: 1, make(r) {
    const ask = pick(r, ['pct', 'proceeds']), co = firm(r), P = rs(r, 10, 40, 0.25), s0 = rs(r, 5, 8, 0.25), Pn = R2(P * (1 - s0 / 100)), n = ri(r, 2, 30) * 100000;
    const pct = (P - Pn) / P * 100, net = n * Pn, ans = ask === 'pct' ? R2(pct) : R2(net), tol = ask === 'pct' ? tolPct : tolBig(ans);
    return { stem: `In ${poss(co)} IPO the shares are offered to the public at ${m2(P)}. The underwriters pay the firm ${m2(Pn)} per share for the ${num(n)} shares sold. ${ask === 'pct' ? 'What is the underwriting spread as a percentage of the offer price, in %?' : 'What are the firm’s proceeds before other issue costs? Answer in dollars.'}`,
      givens: { ask, P, Pn, n }, answer: ans, unit: ask === 'pct' ? '%' : '$', tolerance: tol,
      steps: [step('Spread per share = offer price − price paid to the firm', P - Pn, '$', tol$), ask === 'pct' ? step('Spread ÷ offer price', pct, '%') : step('Proceeds = shares × price paid to the firm', net, '$')],
      solution: [`Spread = ${m2(P)} − ${m2(Pn)} = ${m2(P - Pn)} per share.`, ask === 'pct' ? `As a share of the offer price: ${m2(P - Pn)}/${m2(P)} = ${p6(pct)}` : `Proceeds = ${num(n)} × ${m2(Pn)} = ${m2(net)}; the underwriters keep ${m2(n * (P - Pn))}.`],
      keystrokes: [ask === 'pct' ? `(${P} − ${Pn}) ÷ ${P} × 100 =` : `${n} × ${Pn} =`],
      errors: keep(ans, tol, ask === 'pct'
        ? [err('inverted', 'Divided by the price paid to the firm', (P - Pn) / Pn * 100, 'The spread is quoted as a share of the offer price.'), err('net-over-offer', 'Gave the firm’s share instead of the spread', Pn / P * 100, 'The spread is the part the underwriters keep.')]
        : [err('gross-proceeds', 'Used the offer price', n * P, 'The firm receives the offer price less the spread.'), err('spread-only', 'Gave the underwriters’ spread', n * (P - Pn), 'The question asks what the firm receives.')]) };
  } },
  rc_dutch: { concept: 'c15-dutch-auction', difficulty: 3, multistep: true, make(r) {
    const ask = pick(r, ['price', 'value']), co = firm(r), ff = pick(r, [20, 25, 30, 40, 45]), k = ri(r, 2, 5), unit = 50000;
    const Pd = []; let p = ri(r, 40, 70); for (let i = 0; i < 6; i++) { Pd.push(p); p -= ri(r, 1, 4); }
    const Qd = Pd.map(() => unit * ri(r, 1, 6)), cum = []; Qd.reduce((s, q, i) => (cum[i] = s + q), 0);
    const Soff = cum[k - 1] + unit * ri(r, 1, Qd[k] / unit), price = Pd[k];
    const order = shuffle(r, [0, 1, 2, 3, 4, 5]), names = shuffle(r, PEOPLE).slice(0, 6), P = order.map(i => Pd[i]), Q = order.map(i => Qd[i]);
    const proceeds = price * Soff / 1e6, val = proceeds / (ff / 100), ans = ask === 'price' ? price : R2(val), tol = ask === 'price' ? tol$ : tolBig(ans);
    const avg = sum(Pd) / 6, low = Math.min(...Pd);
    const steps = [step('Cumulative shares bid above the clearing price', cum[k - 1], '', { abs: 0.5 }), step('Cumulative shares bid at the clearing price', cum[k], '', { abs: 0.5 }), step('Clearing price', price, '$', tol$)];
    if (ask === 'value') steps.push(step('Proceeds = price × shares offered ($ million)', proceeds, '$'), step('Implied value = proceeds ÷ fraction sold ($ million)', val, '$'));
    return { stem: `${co} sells ${num(Soff)} shares in a Dutch auction IPO, ${ff}% of the company after the offering. The bids are: ${order.map((_, j) => `${names[j]}, ${num(Q[j])} shares at ${m2(P[j])}`).join('; ')}. Every winning bidder pays the same price, the highest at which all the shares offered can be sold. ${ask === 'price' ? 'What is the IPO price per share? Answer in dollars.' : 'What market value does the IPO price imply for the whole company? Answer in $ million.'}`,
      givens: { ask, Soff, ff, P, Q }, answer: ans, unit: '$', tolerance: tol, steps,
      solution: [`Sort the bids from the highest price down and add up the shares: ${Pd.slice(0, k + 1).map((x, i) => `${num(cum[i])} at ${m2(x)}`).join(', ')}.`, `Demand first reaches the ${num(Soff)} shares offered at ${m2(price)}: that is the clearing price paid by all winning bidders.`, ...(ask === 'value' ? [`Proceeds = ${m2(price)} × ${num(Soff)} = $${f6(proceeds)}M, which is ${ff}% of the firm: value = ${f6(proceeds)} ÷ ${ff / 100} = $${f6(val)}M`] : [])],
      keystrokes: [ask === 'price' ? `cumulative bids from the top until ≥ ${Soff}: price ${price}` : `${price} × ${Soff} ÷ ${ff / 100} ÷ 1000000 =`],
      errors: keep(ans, tol, ask === 'price'
        ? [err('lowest-bid', 'Took the lowest bid', low, 'The clearing price is the highest price that sells all the shares.'), err('average-bid', 'Averaged the bids', avg, 'A Dutch auction sets one clearing price from cumulative demand.'), err('highest-bid', 'Took the highest bid', Pd[0], 'The top bid alone does not cover all the shares offered.')]
        : [err('floated-only', 'Gave the IPO proceeds only', proceeds, `The shares sold are only ${ff}% of the company.`), err('lowest-bid', 'Priced the firm at the lowest bid', low * Soff / (ff / 100) / 1e6, 'Use the clearing price.'), err('average-bid', 'Priced the firm at the average bid', avg * Soff / (ff / 100) / 1e6, 'Use the clearing price.')]) };
  } },
  rc_underpricing: { concept: 'c15-ipo-underpricing', difficulty: 1, make(r) {
    const ask = pick(r, ['ret', 'money']), co = firm(r), P = rs(r, 12, 40, 0.5), Po = R2(P * (1 + rs(r, 5, 40, 1) / 100)); let Pc = R2(P * (1 + rs(r, 5, 40, 1) / 100)); if (Math.abs(Pc - Po) < 0.5) Pc = R2(Pc + 1);
    const n = ri(r, 2, 30) * 1000000, ret = (Pc - P) / P * 100, left = n * (Pc - P) / 1e6, ans = ask === 'ret' ? R2(ret) : R2(left), tol = ask === 'ret' ? tolPct : tolM(ans);
    return { stem: `${co} sold ${num(n)} shares in its IPO at an offer price of ${m2(P)}. On the first day the shares opened at ${m2(Po)} and closed at ${m2(Pc)}. ${ask === 'ret' ? 'What was the first-day return (underpricing), from the offer price to the first-day close, in %?' : 'How much money was left on the table (first-day close versus offer price)? Answer in $ million.'}`,
      givens: { ask, n, P, Po, Pc }, answer: ans, unit: ask === 'ret' ? '%' : '$', tolerance: tol,
      steps: [step('Gain per share = close − offer price', Pc - P, '$', tol$), ask === 'ret' ? step('First-day return = gain ÷ offer price', ret, '%') : step('Money left on the table = shares × gain ($ million)', left, '$')],
      solution: [`Gain per share = ${m2(Pc)} − ${m2(P)} = ${m2(Pc - P)}`, ask === 'ret' ? `First-day return = ${m2(Pc - P)}/${m2(P)} = ${p6(ret)}: the issue was underpriced.` : `Money left on the table = ${num(n)} × ${m2(Pc - P)} = $${f6(left)}M that the firm could have raised.`],
      keystrokes: [ask === 'ret' ? `(${Pc} − ${P}) ÷ ${P} × 100 =` : `${n} × (${Pc} − ${P}) ÷ 1000000 =`],
      errors: keep(ans, tol, ask === 'ret'
        ? [err('inverted', 'Divided by the closing price', (Pc - P) / Pc * 100, 'Returns are measured on the offer price.'), err('used-open', 'Used the opening price', (Po - P) / P * 100, 'The first-day return runs to the close.'), err('price-ratio', 'Reported close ÷ offer', Pc / P * 100, 'Subtract 1 (100%) to get the return.')]
        : [err('gross-proceeds', 'Gave the IPO proceeds', n * P / 1e6, 'Money left on the table is the first-day gain on the shares sold.'), err('market-price', 'Gave the market value at the close', n * Pc / 1e6, 'Subtract the offer price.'), err('used-open', 'Used the opening price', n * (Po - P) / 1e6, 'Use the first-day close.')]) };
  } },
  rc_grossup: { concept: 'c15-issue-costs', difficulty: 2, make(r) {
    const co = firm(r), net = ri(r, 20, 400) * 100000, fx = Math.round(net * rs(r, 1.5, 4, 0.25) / 100 / 1000) * 1000, s0 = rs(r, 7, 9, 0.25), P = rs(r, 10, 40, 0.25);
    const gross = (net + fx) / (1 - s0 / 100), sh = Math.ceil(gross / P - 1e-9), tol = { abs: Math.max(1, R2(sh * 0.0002)) };
    return { stem: `${co} needs ${money0(net)} after all issue costs. The underwriting spread is ${s0}% of gross proceeds, and other costs (legal, audit, printing) total ${money0(fx)}. The shares will be offered at ${m2(P)}. How many shares must be sold (round up to a whole share)?`,
      givens: { net, fx, s0, P }, answer: sh, unit: '', tolerance: tol,
      steps: [step('Gross proceeds = (net + fixed costs)/(1 − spread)', gross, '$'), step('Shares = gross ÷ offer price, rounded up', sh, '', tol)],
      solution: [`The firm keeps (1 − ${s0 / 100}) of every dollar raised and must also cover ${money0(fx)}: gross = (${money0(net)} + ${money0(fx)}) ÷ ${R4(1 - s0 / 100)} = ${m2(gross)}`, `Shares = ${m2(gross)} ÷ ${m2(P)} = ${f6(gross / P)}, so sell ${num(sh)} shares.`],
      keystrokes: [`(${net} + ${fx}) ÷ ${R4(1 - s0 / 100)} ÷ ${P} =`],
      errors: keep(sh, tol, [err('times-one-plus', 'Multiplied by (1 + spread)', Math.ceil((net + fx) * (1 + s0 / 100) / P), 'Gross up by dividing by (1 − spread).'), err('no-spread', 'Ignored the spread', Math.ceil((net + fx) / P), 'The underwriters keep part of the gross proceeds.'), err('forgot-fixed', 'Left out the fixed costs', Math.ceil(net / (1 - s0 / 100) / P), 'The other issue costs must be raised too.')]) };
  } },
  rc_seo_drop: { concept: 'c15-seo-reaction', difficulty: 1, make(r) {
    const co = firm(r), Nsh = rs(r, 5, 120, 0.5), P = rs(r, 10, 80, 0.25), d = rs(r, 1, 4, 0.25); let newM = rs(r, 1, 20, 0.5); if (newM === Nsh) newM += 1;
    const cap0 = Nsh * P, loss = cap0 * d / 100, ans = R2(loss), tol = tolM(ans);
    return { stem: `${co} has ${Nsh} million shares outstanding trading at ${m2(P)}. It announces a seasoned equity offering of ${newM} million new shares, and its share price falls ${d}% on the news. What is the loss in the market value of the existing shares? Answer in $ million.`,
      givens: { Nsh, P, d, newM }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Market value before ($ million)', cap0, '$'), step('Loss = market value × price drop ($ million)', loss, '$')],
      solution: [`Market value before = ${Nsh}M × ${m2(P)} = $${f6(cap0)}M`, `Loss = ${f6(cap0)} × ${d / 100} = $${f6(loss)}M. Announcement drops of 1% to 4% are typical: issuing equity signals that managers think the shares are overvalued.`],
      keystrokes: [`${Nsh} × ${P} × ${d / 100} =`],
      errors: keep(ans, tol, [err('new-only', 'Applied the drop to the new shares', newM * P * d / 100, 'The drop hits every existing share.'), err('price-drop-per-share', 'Gave the drop per share', P * d / 100, 'Multiply by the shares outstanding.'), err('post-price-value', 'Gave the market value after the drop', cap0 * (1 - d / 100), 'The question asks for the loss.')]) };
  } },
  rc_rights_terms: { concept: 'c15-rights-terms', difficulty: 1, make(r) {
    const co = firm(r), N = pick(r, [2, 3, 4, 5, 6, 8, 10]), S = rs(r, 5, 40, 0.5), Pcum = R2(S * (1 + rs(r, 15, 40, 1) / 100)), newS = ri(r, 2, 40) * 25000, old = N * newS, F = newS * S;
    const ans = N, tol = tolRatio;
    return { stem: `${co} has ${num(old)} shares outstanding trading at ${m2(Pcum)}. It plans a rights offering to raise ${money0(F)} at a subscription price of ${m2(S)} per share. Each existing share receives one right. How many rights are needed to buy one new share?`,
      givens: { old, Pcum, F, S }, answer: ans, unit: '', tolerance: tol,
      steps: [step('New shares = funds ÷ subscription price', newS, '', { abs: 0.5 }), step('Rights per new share = existing shares ÷ new shares', N, '', tol)],
      solution: [`New shares = ${money0(F)} ÷ ${m2(S)} = ${num(newS)}`, `Rights needed = ${num(old)} ÷ ${num(newS)} = ${N}: ${N} rights plus ${m2(S)} buy one new share.`],
      keystrokes: [`${old} ÷ (${F} ÷ ${S}) =`],
      errors: keep(ans, tol, [err('inverted', 'Divided new shares by existing shares', newS / old, 'N = existing shares ÷ new shares.'), err('market-price', 'Used the market price to count new shares', old / (F / Pcum), 'New shares are sold at the subscription price.'), err('n-plus-one', 'Added one', N + 1, 'N + 1 appears in the value of a right, not in the ratio.')]) };
  } },
  rc_rights_value: { concept: 'c15-rights-value', difficulty: 2, multistep: true, make(r) {
    const co = firm(r), N = pick(r, [2, 3, 4, 5, 6]), S = rs(r, 10, 40, 0.5), Pcum = R2(S * (1 + rs(r, 15, 40, 1) / 100)), newS = ri(r, 2, 40) * 25000, old = N * newS, F = newS * S;
    const Pex = (old * Pcum + F) / (old + newS), right = (Pex - S) / N, ans = R2(right), tol = { abs: 0.01 };
    return { stem: `${co} has ${num(old)} shares trading at ${m2(Pcum)} cum-rights. It will raise ${money0(F)} through a rights offering at a subscription price of ${m2(S)}, with one right per existing share. What is the value of one right? Answer in dollars.`,
      givens: { old, Pcum, F, S }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('New shares = funds ÷ subscription price', newS, '', { abs: 0.5 }), step('Rights per new share N', N, '', tolRatio), step('Ex-rights price = (old × P_cum + funds)/(old + new)', Pex, '$', { abs: 0.01 }), step('Value of a right = (P_ex − S)/N', right, '$', tol)],
      solution: [`New shares = ${money0(F)} ÷ ${m2(S)} = ${num(newS)}; N = ${num(old)}/${num(newS)} = ${N}`, `P_ex = (${num(old)} × ${m2(Pcum)} + ${money0(F)})/(${num(old)} + ${num(newS)}) = ${d6(Pex)}`, `Right = (${d6(Pex)} − ${m2(S)})/${N} = ${d6(right)}; check: P_cum − P_ex = ${d6(Pcum - Pex)}`],
      keystrokes: [`(${Pcum} − ${S}) ÷ (${N} + 1) =`],
      errors: keep(ans, tol, [err('ex-over-n-plus-1', 'Divided (P_ex − S) by N + 1', (Pex - S) / (N + 1), 'Use (P_ex − S)/N or (P_cum − S)/(N + 1).'), err('cum-over-n', 'Divided (P_cum − S) by N', (Pcum - S) / N, 'With the cum-rights price divide by N + 1.'), err('no-new-cash', 'Left the new cash out of the ex-rights price', (old * Pcum / (old + newS) - S) / N, 'The firm receives the subscription money, so add it to the market value.')]) };
  } },
  rc_rights_wealth: { concept: 'c15-rights-wealth', difficulty: 2, make(r) {
    const co = firm(r), who = person(r), h = 100 * ri(r, 1, 20), N = pick(r, [2, 3, 4, 5]), S = rs(r, 10, 40, 0.5), Pcum = R2(S * (1 + rs(r, 15, 40, 1) / 100));
    const Pex = (N * Pcum + S) / (N + 1), right = (Pcum - S) / (N + 1), loss = h * right, ans = R2(loss), tol = tolM(ans);
    return { stem: `${who} owns ${num(h)} shares of ${co}, which trade cum-rights at ${m2(Pcum)}. ${co} is making a rights offering: ${N} rights plus ${m2(S)} buy one new share, and each share carries one right. If ${who} does nothing and lets the rights expire, how much wealth does ${who} lose? Answer in dollars.`,
      givens: { h, N, S, Pcum }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Ex-rights price (N × P_cum + S)/(N + 1)', Pex, '$', tol$), step('Value of a right = P_cum − P_ex', right, '$', { abs: 0.01 }), step('Loss = shares × value of a right', loss, '$')],
      solution: [`P_ex = (${N} × ${m2(Pcum)} + ${m2(S)})/(${N} + 1) = ${d6(Pex)}; a right is worth ${m2(Pcum)} − ${d6(Pex)} = ${d6(right)}`, `Letting ${num(h)} rights lapse loses ${num(h)} × ${d6(right)} = ${m2(loss)}: exercising or selling the rights leaves wealth unchanged.`],
      keystrokes: [`${h} × (${Pcum} − ${S}) ÷ (${N} + 1) =`],
      errors: keep(ans, tol, [err('cum-over-n', 'Valued a right as (P_cum − S)/N', h * (Pcum - S) / N, 'With the cum-rights price divide by N + 1.'), err('exercise-cost', 'Gave the cost of exercising the rights', h / N * S, 'The question asks what is lost by doing nothing.'), err('assumed-no-loss', 'Assumed no loss', 0, 'The share price falls to P_ex; unused rights are worth P_cum − P_ex each.')]) };
  } },
  rc_convertible: { concept: 'c15-hybrids', difficulty: 1, make(r) {
    const ask = pick(r, ['conv', 'floor']), co = firm(r), CR = pick(r, [10, 16, 20, 25, 32, 40, 50]), P = R2(1000 / CR * rs(r, 0.7, 1.4, 0.01)), B = rs(r, 850, 1050, 1);
    const conv = CR * P, floor = Math.max(B, conv), val = ask === 'conv' ? conv : floor, ans = R2(val), tol = tolBig(ans);
    return { stem: `A ${co} convertible bond with a face value of $1,000 can be converted into ${CR} common shares. The shares trade at ${m2(P)}, and an otherwise identical non-convertible bond would be worth ${m2(B)}. ${ask === 'conv' ? 'What is the bond’s conversion value? Answer in dollars.' : 'What is the convertible’s minimum value: the greater of its straight-bond value and its conversion value? Answer in dollars.'}`,
      givens: { ask, CR, P, B }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Conversion value = conversion ratio × share price', conv, '$'), step(ask === 'conv' ? 'Conversion value' : 'Floor = max(straight value, conversion value)', val, '$')],
      solution: [`Conversion value = ${CR} × ${m2(P)} = ${m2(conv)} (conversion price $1,000/${CR} = ${d6(1000 / CR)}).`, ask === 'conv' ? `The bond is worth at least this much, since holders can convert at any time.` : `Floor = max(${m2(B)}, ${m2(conv)}) = ${m2(floor)}; the market price is usually above it because the option to convert has time value.`],
      keystrokes: [`${CR} × ${P} =`],
      errors: keep(ans, tol, [err('conversion-price', 'Gave the conversion price', 1000 / CR, 'Conversion value = shares received × share price.'), err('face-value', 'Gave the face value', 1000, 'The bond’s value depends on the share price and the straight-bond value.'), ask === 'conv' ? err('straight-value', 'Gave the straight-bond value', B, 'The conversion value is what the shares are worth.') : (conv > B ? err('straight-only', 'Gave the straight-bond value', B, 'The floor is the greater of the two values.') : err('conversion-only', 'Gave the conversion value', conv, 'The floor is the greater of the two values.'))]) };
  } },
};

const CH26 = {
  pf_human_capital: { concept: 'c26-human-capital', difficulty: 2, make(r) {
    const who = person(r), S = ri(r, 40, 120) * 1000, g = rs(r, 1, 4, 0.5), T = ri(r, 20, 40), N = ri(r, 20, 45); let R; do { R = rs(r, 4, 8, 0.25); } while (R - g < 1);
    const cf = S * (1 - T / 100), fac = (1 - Math.pow((1 + g / 100) / (1 + R / 100), N)) / ((R - g) / 100), HC = cf * fac, ans = R2(HC), tol = tolBig(ans);
    return { stem: `${who} expects to earn ${money0(S)} before tax next year, rising ${g}% a year over ${N} years of work until retirement. The average tax rate is ${T}% and the discount rate is ${R}% per annum. Treating salaries as end-of-year cash flows, what is ${who}’s human capital (the present value of after-tax earnings)? Answer in dollars.`,
      givens: { S, g, N, T, R }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('After-tax salary next year S (1 − T)', cf, '$'), step('Growing-annuity factor [1 − ((1 + g)/(1 + R))^N]/(R − g)', fac, '', { abs: 0.01 }), step('Human capital', HC, '$')],
      solution: [`After-tax salary = ${money0(S)} × (1 − ${T / 100}) = ${m2(cf)}`, `Factor = [1 − (${R4(1 + g / 100)}/${R4(1 + R / 100)})^${N}]/(${R / 100} − ${g / 100}) = ${f6(fac)}`, `Human capital = ${m2(cf)} × ${f6(fac)} = ${m2(HC)}, about ${f6(HC / S)} times the starting salary.`],
      keystrokes: [`${cf} ÷ ${R4((R - g) / 100)} × (1 − (${R4(1 + g / 100)} ÷ ${R4(1 + R / 100)}) yˣ ${N}) =`],
      errors: keep(ans, tol, [err('pretax-salary', 'Used the pre-tax salary', S * fac, 'Human capital counts after-tax earnings.'), err('perpetuity-for-annuity', 'Used a growing perpetuity', cf / ((R - g) / 100), `Earnings stop after ${N} years: use the growing-annuity factor.`), err('grew-twice', 'Grew the first salary by g', cf * (1 + g / 100) * fac, 'Next year’s salary is the first cash flow; do not grow it again.')]) };
  } },
  pf_debt_consolidation: { concept: 'c26-debt-consolidation', difficulty: 2, multistep: true, make(r) {
    const SRC = [['credit card', 18, 23], ['store credit card', 24, 29], ['car loan', 6, 10], ['personal loan', 8, 13], ['line of credit', 7, 11]];
    const who = person(r), n = ri(r, 3, 4), src = shuffle(r, SRC).slice(0, n), B = src.map(() => ri(r, 2, 20) * 1000), rates = src.map(s => rs(r, s[1], s[2], 0.01)), apr = rs(r, 4, 9, 0.25);
    const tot = sum(B), oldI = sum(B.map((b, i) => b * rates[i] / 100)), ear = Math.pow(1 + apr / 1200, 12) - 1, newI = tot * ear, save = oldI - newI, ans = R2(save), tol = tolM(ans);
    return { stem: `${who} has these debts (treat each rate as an effective annual rate): ${src.map((s, i) => `${money0(B[i])} on a ${s[0]} at ${rates[i]}%`).join('; ')}. A bank offers a consolidation loan for the full ${money0(tot)} at ${apr}% APR compounded monthly. How much interest a year would ${who} save by consolidating? Answer in dollars.`,
      givens: { B, rates, apr }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Current annual interest Σ balance × rate', oldI, '$'), step('EAR of the loan (1 + APR/12)^12 − 1', ear * 100, '%', { abs: 0.0005 }), step('Interest on the consolidation loan', newI, '$'), step('Annual saving', save, '$')],
      solution: [`Current interest = ${src.map((_, i) => `${money0(B[i])} × ${rates[i]}%`).join(' + ')} = ${m2(oldI)} on ${money0(tot)} (an average of ${p6(oldI / tot * 100)})`, `Loan EAR = (1 + ${apr / 100}/12)^12 − 1 = ${p6(ear * 100)}; interest = ${money0(tot)} × ${f6(ear)} = ${m2(newI)}`, `Saving = ${m2(oldI)} − ${m2(newI)} = ${m2(save)} a year.`],
      keystrokes: [`${R4(oldI)} − ${tot} × ((1 + ${apr} ÷ 1200) yˣ 12 − 1) =`],
      errors: keep(ans, tol, [err('apr-as-ear', 'Used the APR as the loan’s annual rate', oldI - tot * apr / 100, 'Monthly compounding makes the EAR higher than the APR.'), err('new-interest-only', 'Gave the new loan’s interest', newI, 'The saving is old interest minus new interest.'), err('simple-average-rate', 'Averaged the rates without weighting by balance', tot * sum(rates) / n / 100 - newI, 'Weight each rate by its balance (or add up the interest on each debt).')]) };
  } },
  pf_mortgage_payment: { concept: 'c26-comparing-mortgages', difficulty: 2, multistep: true, make(r) {
    const who = person(r), PV = ri(r, 20, 90) * 10000, APR = rs(r, 4.5, 7.5, 0.05), years = pick(r, [20, 25, 30]);
    const rm = Math.pow(1 + APR / 200, 1 / 6) - 1, n = 12 * years, pmt = PV * rm / (1 - Math.pow(1 + rm, -n)), ans = R2(pmt), tol = tolM(ans);
    const ear = Math.pow(1 + APR / 200, 2) - 1, P = x => PV * x / (1 - Math.pow(1 + x, -n));
    return { stem: `${who} takes out a ${money0(PV)} Canadian mortgage at ${APR}% per annum compounded semi-annually (as Canadian law requires), amortised over ${years} years with monthly payments. What is the monthly payment? Answer in dollars.`,
      givens: { PV, APR, years }, answer: ans, unit: '$', tolerance: tol,
      steps: [step('Effective monthly rate (1 + APR/2)^(1/6) − 1', rm * 100, '%', { abs: 0.0005 }), step('Number of payments', n, '', { abs: 0.5 }), step('Monthly payment', pmt, '$', tol)],
      solution: [`Semi-annual rate ${APR / 2}%; monthly rate = (1 + ${R4(APR / 200)})^(1/6) − 1 = ${p6(rm * 100)}`, `Payments = 12 × ${years} = ${n}`, `Payment = ${money0(PV)} × ${f6(rm)}/(1 − (1 + ${f6(rm)})^(−${n})) = ${m2(pmt)}`],
      keystrokes: [`N = ${n}, I/Y = ${f6(rm * 100)}, PV = ${PV}, FV = 0, CPT PMT`],
      errors: keep(ans, tol, [err('cdn-apr-over-12', 'Divided the APR by 12', P(APR / 1200), 'Canadian mortgage rates compound semi-annually: monthly rate = (1 + APR/2)^(1/6) − 1.'), err('ear-over-12', 'Divided the EAR by 12', P(ear / 12), 'Convert the EAR to an equivalent monthly rate by taking the 12th root, not dividing.'), err('annual-over-12', 'Computed an annual payment and divided by 12', PV * ear / (1 - Math.pow(1 + ear, -years)) / 12, 'Monthly payments are discounted monthly.')]) };
  } },
};

export const PART3 = Object.assign({}, CH24, CH25, CH14, CH16, CH15, CH26);
