// FIN 201 FINAL generators, part 1: chapters 1, 5, 6 and 7 (the Midterm 1 topics). Same contract as the midterm
// course's generators (../fin201/generators.js): a seeded random source in, a complete numeric question out (stem,
// givens, answer, steps, worked solution, keystrokes, error library). tools/verify_fin201f_part1.py recomputes every
// one from its givens with independently written Python. Pure JS, no DOM.
import { ri, rs, pick, R2, R4, money, money0, firm, person, tol$, tolPct, tolRatio, tolYears, step, err } from './gen_kit.js';

// ---- local helpers
const R3 = x => Math.round(x * 1000) / 1000;
const s6 = x => String(Number(Number(x).toPrecision(6)));                 // six significant figures
const f4 = x => (Math.round(x * 1e4) / 1e4).toFixed(4);                   // four decimals
const k = x => Number(x).toLocaleString('en-CA');                          // 12,345
const tolBig = v => ({ abs: Math.max(0.05, Math.abs(v) * 0.001) });
const tolM = v => (Math.abs(v) >= 1000 ? tolBig(v) : tol$);                // money: cents below $1,000, 0.1% above
const tolR = { abs: 0.0005 };                                              // a rate in % typed to four decimals
const ann = (pmt, R, N) => (Math.abs(R) < 1e-12 ? pmt * N : pmt / R * (1 - Math.pow(1 + R, -N)));   // ordinary annuity PV
const fvAnn = (pmt, R, N) => pmt * (Math.pow(1 + R, N) - 1) / R;           // ordinary annuity FV
const bondP = (pmt, fv, R, N) => ann(pmt, R, N) + fv / Math.pow(1 + R, N); // B = PMT/R × [1 − 1/(1+R)^N] + FV/(1+R)^N
const loanPmt = (P, R, N) => P * R / (1 - Math.pow(1 + R, -N));
const nper = (B, R, pmt) => -Math.log(1 - B * R / pmt) / Math.log(1 + R);
function bisect(f, lo, hi) { let fl = f(lo); for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2, fm = f(m); if ((fm < 0) === (fl < 0)) { lo = m; fl = fm; } else hi = m; } return (lo + hi) / 2; }
const sgn = r => (r() < 0.5 ? -1 : 1);
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CITIES = ['Calgary', 'Edmonton', 'Saskatoon', 'Regina', 'Winnipeg', 'Halifax', 'Moncton', 'Victoria', 'Kelowna', 'Lethbridge'];
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
const art = (useAn, cap) => (useAn ? (cap ? 'An' : 'an') : (cap ? 'A' : 'a'));
const aN = (x, cap) => { const s = String(x); return art(/^8/.test(s) || /^(11|18)(\D|$)/.test(s), cap) + ' ' + s; };   // an 8.75%, an 18-year
const aFirm = (r, cap) => { const f = firm(r); return art(/^[AEIOU]/.test(f), cap) + ' ' + f; };

export const PART1 = {
  // ================================================================ Chapter 1: markets, statements, ratios
  stmt_arbitrage_profit: { concept: 'c01-law-of-one-price', difficulty: 1, make(r) {
    const kind = pick(r, ['bond', 'share']);
    const lo = kind === 'bond' ? rs(r, 900, 990, 0.05) : rs(r, 15, 120, 0.01);
    const hi = R2(lo + (kind === 'bond' ? rs(r, 0.5, 6, 0.05) : rs(r, 0.1, 0.8, 0.01)));
    const units = kind === 'bond' ? rs(r, 1000, 10000, 500) : rs(r, 10000, 50000, 1000);
    const gross = (hi - lo) * units; const fee = Math.max(20, Math.round(gross * rs(r, 0.02, 0.1, 0.01) / 10) * 10); const net = gross - 2 * fee;
    const aCheap = r() < 0.5; const pA = aCheap ? lo : hi, pB = aCheap ? hi : lo; const f = firm(r);
    const stem = kind === 'bond'
      ? `At the same moment Dealer A quotes a Government of Canada zero-coupon bond paying $1,000 in one year at ${money(pA)} and Dealer B quotes the identical bond at ${money(pB)}. Each trade costs a flat commission of ${money0(fee)}. If you trade ${k(units)} bonds with each dealer to exploit the gap, what is your riskless arbitrage profit, in dollars?`
      : `${f} shares trade at ${money(pA)} on the Toronto Stock Exchange and, converted to Canadian dollars, at ${money(pB)} on a US exchange at the same moment. Each trade costs a flat commission of ${money0(fee)}. If you trade ${k(units)} shares on each exchange to exploit the gap, what is your riskless arbitrage profit, in dollars?`;
    return { stem, givens: { pA, pB, units, fee }, answer: R2(net), unit: '$', tolerance: tolM(net),
      steps: [step('Price gap per unit (higher − lower)', hi - lo), step('Gross profit = gap × units', gross), step('Net profit = gross − two commissions', net)],
      solution: [`Buy where it is cheap (${money(lo)}) and sell where it is dear (${money(hi)}) at the same time: the gap is ${money(hi - lo)} per unit`, `Profit = (${hi} − ${lo}) × ${units} − 2 × ${fee} = ${money(gross)} − ${money0(2 * fee)} = ${money(net)}`, 'Buying pushes the cheap price up and selling pushes the dear price down until the gap closes: arbitrage enforces the law of one price.'],
      keystrokes: [`${hi} − ${lo} = × ${units} = − ${2 * fee} =`],
      errors: [err('forgot-costs', 'Left out the commissions', gross, 'Each of the two trades costs a commission; subtract both.'), err('one-trade-cost', 'Charged only one commission', gross - fee, 'You trade twice (buy and sell), so you pay the commission twice.'), err('reversed-trade', 'Bought at the higher price and sold at the lower', -gross - 2 * fee, 'Arbitrage buys the cheap one and sells the dear one.')] }; } },
  stmt_arbitrage_bid_ask: { concept: 'c01-law-of-one-price', difficulty: 2, make(r) {
    const ask1 = rs(r, 20, 90, 0.01), bid2 = R2(ask1 + rs(r, 0.05, 0.6, 0.01)); const ask2 = R2(bid2 + rs(r, 0.02, 0.12, 0.01)), bid1 = R2(ask1 - rs(r, 0.02, 0.12, 0.01));
    const U = rs(r, 1000, 20000, 500); const swap = r() < 0.5;
    const A = swap ? { bid: bid2, ask: ask2 } : { bid: bid1, ask: ask1 }, B = swap ? { bid: bid1, ask: ask1 } : { bid: bid2, ask: ask2 };
    const per = bid2 - ask1, v = per * U; const mid = ((bid2 + ask2) / 2 - (bid1 + ask1) / 2) * U;
    return { stem: `Two dealers quote ${firm(r)} shares at the same moment. Dealer A: bid ${money(A.bid)}, ask ${money(A.ask)}. Dealer B: bid ${money(B.bid)}, ask ${money(B.ask)}. Ignoring commissions, what riskless profit can you lock in by trading ${k(U)} shares, in dollars?`,
      givens: { aBid: A.bid, aAsk: A.ask, bBid: B.bid, bAsk: B.ask, U }, answer: R2(v), unit: '$', tolerance: tolM(v),
      steps: [step('Buy at the lower ask', ask1), step('Sell at the higher bid', bid2), step('Profit per share = bid − ask', per), step('Total profit', v)],
      solution: [`You buy from a dealer at its ask and sell to a dealer at its bid: the lowest ask is ${money(ask1)} and the highest bid is ${money(bid2)}`, `The bid is above the other dealer's ask, so profit = (${bid2} − ${ask1}) × ${U} = ${money(v)}, riskless`],
      keystrokes: [`${bid2} − ${ask1} = × ${U} =`],
      errors: [err('mid-quotes', 'Used the mid-quotes', mid, 'You trade at the quoted bid and ask, not at the middle.'), err('wrong-side-of-quote', 'Bought at a bid and sold at an ask', (ask2 - bid1) * U, 'The dealer buys at its bid and sells at its ask: you buy at the ask and sell at the bid.'), err('reversed-trade', 'Bought from the dear dealer and sold to the cheap one', (bid1 - ask2) * U, 'Buy at the low ask, sell at the high bid.')] }; } },
  stmt_book_equity: { concept: 'c01-statements-cash-flow', difficulty: 1, make(r) {
    const CA = rs(r, 1000, 9000, 100), NFA = rs(r, 4000, 40000, 100); const CL = Math.round(CA * rs(r, 0.4, 0.95, 0.05) / 100) * 100;
    let LTD = Math.round((CA + NFA - CL) * rs(r, 0.2, 0.7, 0.05) / 100) * 100; if (Math.abs(NFA - LTD) < 300) LTD += 300;
    const TA = CA + NFA, TL = CL + LTD, E = TA - TL;
    return { stem: `${firm(r)} reports current assets of $${k(CA)}k, net fixed assets of $${k(NFA)}k, current liabilities of $${k(CL)}k and long-term debt of $${k(LTD)}k. What is the book value of shareholders' equity, in $ thousands?`,
      givens: { CA, NFA, CL, LTD }, answer: E, unit: '$', tolerance: { abs: 0.5 },
      steps: [step('Total assets = current + net fixed', TA, '$', { abs: 0.5 }), step('Total liabilities = current + long-term', TL, '$', { abs: 0.5 }), step('Equity = assets − liabilities', E, '$', { abs: 0.5 })],
      solution: [`Total assets = ${k(CA)} + ${k(NFA)} = ${k(TA)}; total liabilities = ${k(CL)} + ${k(LTD)} = ${k(TL)}`, `Assets = Liabilities + Shareholders' equity ⇒ equity = ${k(TA)} − ${k(TL)} = $${k(E)}k (a book value; net working capital is ${k(CA - CL)})`],
      keystrokes: [`${CA} + ${NFA} − ${CL} − ${LTD} =`],
      errors: [err('omitted-current-liabilities', 'Subtracted only the long-term debt', TA - LTD, 'Equity is what is left after all liabilities, current ones included.'), err('omitted-long-term-debt', 'Subtracted only the current liabilities', TA - CL, 'Long-term debt is a liability too.'), err('nwc-for-equity', 'Reported net working capital', CA - CL, 'NWC = current assets − current liabilities; equity uses all assets and liabilities.')] }; } },
  stmt_net_income: { concept: 'c01-statements-cash-flow', difficulty: 2, multistep: true, make(r) {
    const S = rs(r, 800, 3000, 10), C = Math.round(S * rs(r, 0.35, 0.6, 0.01)), D = rs(r, 20, 150, 5), I = rs(r, 10, 80, 5), T = pick(r, [25, 26, 27, 30]);
    const EBIT = S - C - D, TI = EBIT - I, tax = TI * T / 100, NI = TI - tax; const Div = Math.round(NI * rs(r, 0.2, 0.6, 0.05)); const add = NI - Div;
    return { stem: `${firm(r)} had sales of $${k(S)}k, costs of $${k(C)}k, depreciation of $${D}k and interest expense of $${I}k. Its tax rate is ${T}% and it paid dividends of $${Div}k. What was the addition to retained earnings, in $ thousands?`,
      givens: { S, C, D, I, T, Div }, answer: R2(add), unit: '$', tolerance: { abs: 0.5 },
      steps: [step('EBIT = sales − costs − depreciation', EBIT, '$', { abs: 0.5 }), step('Taxable income = EBIT − interest', TI, '$', { abs: 0.5 }), step('Taxes = T × taxable income', tax, '$', { abs: 0.5 }), step('Net income', NI, '$', { abs: 0.5 }), step('Addition to retained earnings = NI − dividends', add, '$', { abs: 0.5 })],
      solution: [`EBIT = ${S} − ${C} − ${D} = ${EBIT}; taxable income = ${EBIT} − ${I} = ${TI}`, `Taxes = ${T / 100} × ${TI} = ${R2(tax)}; net income = ${TI} − ${R2(tax)} = ${R2(NI)}`, `Addition to retained earnings = ${R2(NI)} − ${Div} = $${R2(add)}k (dividends are paid out of net income; they are not an expense)`],
      keystrokes: [`${S} − ${C} − ${D} − ${I} = × ${s6(1 - T / 100)} = − ${Div} =`],
      errors: [err('reported-net-income', 'Reported net income', NI, 'The addition to retained earnings is net income minus dividends.'), err('dividends-as-expense', 'Deducted dividends before tax', (TI - Div) * (1 - T / 100), 'Dividends are not tax-deductible: subtract them after tax.'), err('forgot-depreciation', 'Left out depreciation', (S - C - I) * (1 - T / 100) - Div, 'Depreciation is a non-cash expense but it is still deducted before tax.')] }; } },
  ratio_current_quick: { concept: 'c01-ratios-liquidity-efficiency', difficulty: 1, make(r) {
    const cash = rs(r, 50, 600, 10), ar = rs(r, 100, 900, 10); let inv = rs(r, 150, 1200, 10); if (Math.abs(ar - inv) < 60) inv += 80;
    const ap = rs(r, 100, 800, 10); let np = rs(r, 50, 500, 10); const CA = cash + ar + inv;
    if (Math.abs((CA - inv) / (ap + np) - 1) < 0.06) np += 90;
    const CL = ap + np, cur = CA / CL, quick = (CA - inv) / CL;
    return { stem: `${firm(r)}'s balance sheet shows cash of $${cash}k, accounts receivable of $${ar}k, inventory of $${k(inv)}k, accounts payable of $${ap}k and notes payable due within the year of $${np}k. What is its quick ratio, in times?`,
      givens: { cash, ar, inv, ap, np }, answer: R2(quick), unit: 'x', tolerance: tolRatio,
      steps: [step('Current assets', CA, '$', { abs: 0.5 }), step('Current liabilities', CL, '$', { abs: 0.5 }), step('Current ratio = CA/CL', cur, 'x'), step('Quick ratio = (CA − inventory)/CL', quick, 'x')],
      solution: [`CA = ${cash} + ${ar} + ${inv} = ${CA}; CL = ${ap} + ${np} = ${CL}; current ratio = ${CA}/${CL} = ${R2(cur)}`, `Quick ratio = (${CA} − ${inv})/${CL} = ${R2(quick)} times (inventory is the least liquid current asset, so it is left out)`],
      keystrokes: [`${cash} + ${ar} = ÷ (${ap} + ${np}) =`],
      errors: [err('current-for-quick', 'Reported the current ratio', cur, 'The quick ratio drops inventory.'), err('dropped-receivables', 'Dropped receivables instead of inventory', (CA - ar) / CL, 'Receivables stay in; inventory comes out.'), err('inverted-ratio', 'Divided liabilities by assets', CL / (CA - inv), 'Quick assets go on top, current liabilities underneath.')] }; } },
  ratio_cash_cycle: { concept: 'c01-ratios-liquidity-efficiency', difficulty: 3, multistep: true, make(r) {
    const sales = rs(r, 1000, 8000, 10), cogs = Math.round(sales * rs(r, 0.45, 0.75, 0.01)); const inv0 = Math.round(cogs * rs(r, 0.06, 0.25, 0.01));
    const inv1 = Math.round(inv0 * (r() < 0.5 ? rs(r, 0.6, 0.8, 0.05) : rs(r, 1.25, 1.6, 0.05))); const AR = Math.round(sales * rs(r, 0.05, 0.2, 0.01)), AP = Math.round(cogs * rs(r, 0.04, 0.2, 0.01));
    const avg = (inv0 + inv1) / 2, turn = cogs / avg, invD = 365 / turn, arD = AR / (sales / 365), apD = AP / (cogs / 365), ccc = invD + arD - apD; const T1 = { abs: 0.1 };
    return { stem: `${firm(r)} had sales of $${k(sales)}k and cost of goods sold of $${k(cogs)}k this year. Inventory was $${inv0}k at the start of the year and $${inv1}k at the end; accounts receivable are $${AR}k and accounts payable $${AP}k. Using average inventory and a 365-day year, what is the cash conversion cycle, in days?`,
      givens: { sales, cogs, inv0, inv1, AR, AP }, answer: R2(ccc), unit: '', tolerance: T1,
      steps: [step('Inventory turnover = COGS/average inventory', turn, 'x'), step('Inventory days = 365/turnover', invD, '', T1), step('Receivable days = AR/(sales/365)', arD, '', T1), step('Payable days = AP/(COGS/365)', apD, '', T1), step('Cash conversion cycle', ccc, '', T1)],
      solution: [`Average inventory = (${inv0} + ${inv1})/2 = ${avg}; turnover = ${cogs}/${avg} = ${s6(turn)}; inventory days = 365/${s6(turn)} = ${R2(invD)}`, `Receivable days = ${AR}/(${sales}/365) = ${R2(arD)}; payable days = ${AP}/(${cogs}/365) = ${R2(apD)}`, `CCC = ${R2(invD)} + ${R2(arD)} − ${R2(apD)} = ${R2(ccc)} days`],
      keystrokes: [`365 × ${avg} ÷ ${cogs} = (inventory days); 365 × ${AR} ÷ ${sales} = ; 365 × ${AP} ÷ ${cogs} = ; add, add, subtract`],
      errors: [err('sales-for-cogs', 'Used sales for inventory turnover', 365 * avg / sales + arD - apD, 'Inventory is carried at cost: turnover = COGS/average inventory.'), err('added-payables', 'Added the payable period', invD + arD + apD, 'Supplier credit shortens the cycle: subtract payable days.'), err('ending-inventory', 'Used ending instead of average inventory', 365 * inv1 / cogs + arD - apD, 'The lecture divides by average inventory when both figures are given.')] }; } },
  ratio_profit_margins: { concept: 'c01-ratios-profit-leverage', difficulty: 2, make(r) {
    const S = rs(r, 1000, 9000, 10), cogs = Math.round(S * rs(r, 0.4, 0.7, 0.01)), opex = Math.round(S * rs(r, 0.08, 0.2, 0.01)), I = Math.max(5, Math.round(S * rs(r, 0.01, 0.05, 0.005))), T = pick(r, [25, 27, 30]);
    const GP = S - cogs, EBIT = GP - opex, NI = (EBIT - I) * (1 - T / 100); const gm = GP / S * 100, om = EBIT / S * 100, nm = NI / S * 100;
    return { stem: `${firm(r)} had sales of $${k(S)}k, cost of goods sold of $${k(cogs)}k, other operating expenses (including depreciation) of $${k(opex)}k and interest expense of $${I}k; its tax rate is ${T}%. What is its net profit margin, in %?`,
      givens: { S, cogs, opex, I, T }, answer: R2(nm), unit: '%', tolerance: tolPct,
      steps: [step('Gross margin = gross profit/sales', gm, '%'), step('Operating margin = EBIT/sales', om, '%'), step('Net income = (EBIT − interest)(1 − T)', NI, '$', { abs: 0.5 }), step('Net profit margin = NI/sales', nm, '%')],
      solution: [`Gross profit = ${S} − ${cogs} = ${GP} (${R2(gm)}%); EBIT = ${GP} − ${opex} = ${EBIT} (${R2(om)}%)`, `Net income = (${EBIT} − ${I}) × ${s6(1 - T / 100)} = ${R2(NI)}; net margin = ${R2(NI)}/${S} = ${R2(nm)}%`],
      keystrokes: [`${EBIT} − ${I} = × ${s6(1 - T / 100)} = ÷ ${S} = × 100`],
      errors: [err('gross-for-net', 'Reported the gross margin', gm, 'The net margin subtracts every cost, interest and tax.'), err('operating-for-net', 'Reported the operating margin', om, 'Interest and tax come off before net income.'), err('pretax-margin', 'Forgot the tax', (EBIT - I) / S * 100, 'Net income is after tax: multiply by (1 − T).')] }; } },
  ratio_interest_cover: { concept: 'c01-ratios-profit-leverage', difficulty: 2, make(r) {
    const S = rs(r, 1000, 9000, 10), cash = Math.round(S * rs(r, 0.5, 0.8, 0.01)), D = Math.round(S * rs(r, 0.03, 0.1, 0.005)), I = Math.max(5, Math.round(S * rs(r, 0.01, 0.06, 0.005))), T = pick(r, [25, 27, 30]), ver = pick(r, ['EBIT', 'EBITDA']);
    const EBITDA = S - cash, EBIT = EBITDA - D, cover = (ver === 'EBIT' ? EBIT : EBITDA) / I, other = (ver === 'EBIT' ? EBITDA : EBIT) / I;
    return { stem: `${firm(r)} had sales of $${k(S)}k, cash operating costs of $${k(cash)}k, depreciation of $${D}k and interest expense of $${I}k (tax rate ${T}%). What is its interest cover (times interest earned) using ${ver}, in times?`,
      givens: { S, cash, D, I, T, ver }, answer: R2(cover), unit: 'x', tolerance: tolRatio,
      steps: [step('EBITDA = sales − cash operating costs', EBITDA, '$', { abs: 0.5 }), step('EBIT = EBITDA − depreciation', EBIT, '$', { abs: 0.5 }), step(`Interest cover = ${ver}/interest`, cover, 'x')],
      solution: [`EBITDA = ${S} − ${cash} = ${EBITDA}; EBIT = ${EBITDA} − ${D} = ${EBIT}`, `Cover = ${ver}/interest = ${ver === 'EBIT' ? EBIT : EBITDA}/${I} = ${R2(cover)} times (the ${ver === 'EBIT' ? 'EBITDA' : 'EBIT'} version gives ${R2(other)}; say which one you use)`],
      keystrokes: [`${ver === 'EBIT' ? EBIT : EBITDA} ÷ ${I} =`],
      errors: [err('other-earnings-measure', `Used ${ver === 'EBIT' ? 'EBITDA' : 'EBIT'} instead of ${ver}`, other, 'The question names the earnings figure: EBITDA adds back depreciation, EBIT does not.'), err('net-income-on-top', 'Used net income on top', (EBIT - I) * (1 - T / 100) / I, 'Coverage uses earnings before interest (and tax): net income has already paid the interest.'), err('inverted-ratio', 'Divided interest by earnings', I / (ver === 'EBIT' ? EBIT : EBITDA), 'Earnings go on top: how many times they cover the interest.')] }; } },

  // ================================================================ Chapter 5: time value of money
  tvm_future_value: { concept: 'c05-fv-single', difficulty: 1, make(r) {
    const PV = rs(r, 500, 25000, 0.01), R = rs(r, 2, 12, 0.25), N = ri(r, 6, 40); const g = Math.pow(1 + R / 100, N), FV = PV * g;
    return { stem: `If you invest ${money(PV)} at ${R}% per annum for ${N} years, how much will your investment be worth at the end, in dollars?`,
      givens: { PV, R, N }, answer: R2(FV), unit: '$', tolerance: tolM(FV),
      steps: [step('Growth factor (1 + R)^N', g, '', { abs: 0.0005 }), step('FV = PV(1 + R)^N', FV)],
      solution: [`FV = PV(1 + R)^N = ${money(PV)} × (1 + ${s6(R / 100)})^${N}`, `= ${money(PV)} × ${s6(g)} = ${money(FV)}`],
      keystrokes: [`${s6(1 + R / 100)} y^x ${N} × ${PV} =`, `PV = −${PV}, I/Y = ${R}, N = ${N}, PMT = 0 → CPT FV`],
      errors: [err('simple-not-compound', 'Simple interest', PV * (1 + R / 100 * N), 'Interest earns interest: compound with (1 + R)^N.'), err('discounted-not-compounded', 'Divided by the growth factor', PV / g, 'Going forward in time multiplies by (1 + R)^N.'), err('horizon-off-by-one', `Compounded ${N - 1} years`, PV * g / (1 + R / 100), `Money invested today (time 0) grows for the full ${N} periods.`)] }; } },
  tvm_present_value: { concept: 'c05-pv-discounting', difficulty: 1, make(r) {
    const FV = rs(r, 2000, 2000000, 1000), R = rs(r, 3, 12, 0.25), N = ri(r, 6, 25); const df = 1 / Math.pow(1 + R / 100, N), PV = FV * df;
    const ctx = pick(r, ['royalty', 'bonus', 'land']);
    const stem = ctx === 'royalty' ? `If you will receive a music royalty of ${money0(FV)} in ${N} years' time, how much can you borrow against it now if interest rates are ${R}% per annum? Answer in dollars.`
      : ctx === 'bonus' ? `${person(r)} is promised a retention bonus of ${money0(FV)} payable in ${N} years. At a discount rate of ${R}% per annum, what is it worth today, in dollars?`
        : `${firm(r)} can sell a parcel of land for ${money0(FV)} in ${N} years. If its discount rate is ${R}% per annum, what is that sale worth today, in dollars?`;
    return { stem, givens: { FV, R, N }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: [step('Discount factor 1/(1 + R)^N', df, '', { abs: 0.0001 }), step('PV = FV/(1 + R)^N', PV)],
      solution: [`PV = FV/(1 + R)^N = ${money0(FV)}/${s6(1 + R / 100)}^${N}`, `= ${money0(FV)} × ${s6(df)} = ${money(PV)}`],
      keystrokes: [`${s6(1 + R / 100)} y^x ${N} = 1/x × ${FV} =`, `FV = ${FV}, I/Y = ${R}, N = ${N}, PMT = 0 → CPT PV`],
      errors: [err('subtractive-interest', 'Subtractive interest FV(1 − R)^N', FV * Math.pow(1 - R / 100, N), 'Finance uses additive interest: divide by (1 + R)^N, never multiply by (1 − R)^N.'), err('compounded-instead', 'Multiplied by the growth factor', FV / df, 'Going back in time divides by (1 + R)^N.'), err('simple-discount', 'Simple-interest discounting', FV / (1 + R / 100 * N), 'Discounting compounds: (1 + R)^N, not 1 + R × N.')] }; } },
  tvm_solve_rate: { concept: 'c05-solve-rate', difficulty: 2, make(r) {
    const city = pick(r, CITIES), y1 = ri(r, 1981, 2018), y2 = 2026, N = y2 - y1, Rt = rs(r, 2.5, 8, 0.01); const PV = rs(r, 60000, 300000, 1); const FV = Math.round(PV * Math.pow(1 + Rt / 100, N));
    const ratio = FV / PV, R = (Math.pow(ratio, 1 / N) - 1) * 100;
    return { stem: `Housing data show that the average house price in ${city} grew from ${money0(PV)} in January ${y1} to ${money0(FV)} in January ${y2}. If it had grown at a uniform rate each year, what was that annual rate, in % per annum (four decimals)?`,
      givens: { PV, FV, N }, answer: R4(R), unit: '%', tolerance: { abs: 0.005 },
      steps: [step('FV/PV', ratio, '', { abs: 0.0005 }), step('R = (FV/PV)^(1/N) − 1', R, '%', { abs: 0.005 })],
      solution: [`N = ${y2} − ${y1} = ${N} years; FV = PV(1 + R)^N ⇒ R = (FV/PV)^(1/N) − 1`, `= (${FV}/${PV})^(1/${N}) − 1 = ${s6(ratio)}^(1/${N}) − 1 = ${f4(R)}% per annum`],
      keystrokes: [`${FV} ÷ ${PV} = y^x ${N} 1/x = − 1 = × 100`, `PV = −${PV}, FV = ${FV}, N = ${N}, PMT = 0 → CPT I/Y`],
      errors: [err('arith-not-compound', 'Divided the total growth by the years', (ratio - 1) / N * 100, 'Growth compounds: take the N-th root of FV/PV, do not average.'), err('geo-no-root', 'Reported the total growth', (ratio - 1) * 100, 'That is growth over all the years; the question asks per annum.'), err('n-off-by-one', `Counted ${N + 1} years`, (Math.pow(ratio, 1 / (N + 1)) - 1) * 100, `January ${y1} to January ${y2} is ${N} years.`)] }; } },
  tvm_solve_periods: { concept: 'c05-solve-periods', difficulty: 2, make(r) {
    const ctx = pick(r, ['debt', 'saving']); const PV = rs(r, 500, 50000, 50), m = rs(r, 1.3, 6, 0.05), R = rs(r, 3, 20, 0.25); const FV = R2(PV * m);
    const ratio = FV / PV, N = Math.log(ratio) / Math.log(1 + R / 100);
    const stem = ctx === 'debt' ? `How long will it take for a credit card debt of ${money(PV)} to grow to ${money(FV)} if interest is ${R}% per annum and no payments are made? Answer in years.`
      : `${person(r)} invests ${money(PV)} at ${R}% per annum. How long will it take for the investment to grow to ${money(FV)}? Answer in years.`;
    return { stem, givens: { PV, FV, R }, answer: R2(N), unit: 'years', tolerance: tolYears,
      steps: [step('FV/PV', ratio, '', { abs: 0.0005 }), step('N = log(FV/PV)/log(1 + R)', N, 'years', tolYears)],
      solution: [`FV = PV(1 + R)^N ⇒ N = log(FV/PV)/log(1 + R)`, `= log(${s6(ratio)})/log(${s6(1 + R / 100)}) = ${s6(N)} years`],
      keystrokes: [`${FV} ÷ ${PV} = LN ÷ ${s6(1 + R / 100)} LN =`, `PV = ${PV}, FV = −${FV}, I/Y = ${R}, PMT = 0 → CPT N`],
      errors: [err('simple-interest-n', 'Simple interest (FV/PV − 1)/R', (ratio - 1) / (R / 100), 'Interest compounds: use logarithms.'), err('ln-of-r', 'Divided by log(R) shortcut: log(FV/PV)/R', Math.log(ratio) / (R / 100), 'The denominator is log(1 + R), not R.'), err('inverted-ratio', 'Used log(PV/FV)', Math.log(1 / ratio) / Math.log(1 + R / 100), 'Growth from PV to FV: log(FV/PV) is positive.')] }; } },
  tvm_uneven_pv: { concept: 'c05-dcf-streams', difficulty: 2, make(r) {
    const n = ri(r, 3, 4), R = rs(r, 3, 14, 0.5); const flows = []; for (let t = 0; t < n; t++) flows.push(rs(r, 1000, 50000, 500));
    const pvs = flows.map((cf, i) => cf / Math.pow(1 + R / 100, i + 1)); const PV = pvs.reduce((s, x) => s + x, 0); const sum = flows.reduce((s, x) => s + x, 0);
    return { stem: `An investment will pay you ${flows.map((cf, i) => `${money0(cf)} in ${i + 1} year${i ? 's' : ''}`).join(', ')}. If your discount rate is ${R}% per annum, what is it worth to you today, in dollars?`,
      givens: { flows, R }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: [...pvs.map((p, i) => step(`PV of the year-${i + 1} cash flow`, p)), step('PV = sum of the discounted cash flows', PV)],
      solution: [`PV = ${flows.map((cf, i) => `${cf}/${s6(1 + R / 100)}^${i + 1}`).join(' + ')}`, `= ${pvs.map(p => money(p)).join(' + ')} = ${money(PV)}`],
      keystrokes: [`CF0 = 0, ${flows.map((cf, i) => `C0${i + 1} = ${cf}`).join(', ')}, NPV I = ${R}, CPT`],
      errors: [err('undiscounted-sum', 'Added the cash flows without discounting', sum, 'Cash flows at different times cannot be added until each is moved to today.'), err('cf-at-start', 'Discounted each flow one period too few', PV * (1 + R / 100), 'The first cash flow is at time 1, so it is divided by (1 + R)^1.'), err('one-rate-one-date', `Discounted everything ${n} years`, sum / Math.pow(1 + R / 100, n), 'Each cash flow is discounted for its own number of years.')] }; } },
  perpetuity_pv: { concept: 'c05-perpetuity', difficulty: 1, make(r) {
    const PMT = rs(r, 500, 50000, 500), R = rs(r, 3, 12, 0.25), due = r() < 0.5; const base = PMT / (R / 100), PV = due ? base * (1 + R / 100) : base;
    return { stem: due ? `If you will receive ${money0(PMT)} per annum for ever, paid at the beginning of each year (the first payment today), and your discount rate is ${R}% per annum, what is this worth today as a capital amount, in dollars?`
      : `${aFirm(r, 1)} endowment will pay ${money0(PMT)} at the end of every year for ever. If the discount rate is ${R}% per annum, what is it worth today, in dollars?`,
      givens: { PMT, R, due: due ? 1 : 0 }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: due ? [step('Ordinary perpetuity PMT/R', base), step('Perpetuity due = (1 + R) × PMT/R', PV)] : [step('PV = PMT/R', PV)],
      solution: due ? [`Ordinary perpetuity: PMT/R = ${PMT}/${s6(R / 100)} = ${money(base)}`, `Due (first payment today): PV = (1 + R) × PMT/R = ${s6(1 + R / 100)} × ${money(base)} = ${money(PV)} (= PMT/R + PMT)`] : [`PV = PMT/R = ${PMT}/${s6(R / 100)} = ${money(PV)}`, 'Why: invested at R, the capital pays PMT every year and stays intact.'],
      keystrokes: [due ? `${PMT} ÷ ${s6(R / 100)} + ${PMT} =` : `${PMT} ÷ ${s6(R / 100)} =`],
      errors: [due ? err('perpetuity-due-as-ordinary', 'Valued it as an ordinary perpetuity', base, 'The first payment is today: add it (multiply by 1 + R).') : err('ordinary-as-due', 'Treated it as a perpetuity due', base * (1 + R / 100), 'Payments at the end of each year: plain PMT/R.'), err('units', 'Divided by the rate as a whole number', PV / 100, `Use R = ${s6(R / 100)}, not ${R}.`), err('pmt-times-r', 'Multiplied by the rate', PMT * R / 100 * (due ? 1 + R / 100 : 1), 'A perpetuity\'s value is the payment divided by the rate.')] }; } },
  perpetuity_rate: { concept: 'c05-perpetuity', difficulty: 2, make(r) {
    const Pc = rs(r, 20, 80, 0.5), Dc = rs(r, 0.25, 2, 0.05), Pn = pick(r, [25, 50, 100]); const Rq = Dc / Pc, Dn = Rq * Pn; const f = firm(r);
    return { stem: `${f} wants to sell preferred shares at ${money0(Pn)} per share. A very similar preferred issue already outstanding trades at ${money(Pc)} and pays a perpetual dividend of ${money(Dc)} every quarter. What quarterly dividend must ${f} offer for its shares to sell at ${money0(Pn)}, in dollars?`,
      givens: { Pc, Dc, Pn }, answer: R2(Dn), unit: '$', tolerance: { abs: 0.01 },
      steps: [step('Required return per quarter R = D/P of the similar issue', Rq * 100, '%', tolR), step('Dividend = R × new price', Dn, '$', { abs: 0.01 })],
      solution: [`Price = PV of all future dividends, a perpetuity: P = D/R ⇒ R = ${Dc}/${Pc} = ${f4(Rq * 100)}% per quarter`, `New issue: D = R × P = ${s6(Rq)} × ${Pn} = ${money(Dn)} per quarter`],
      keystrokes: [`${Dc} ÷ ${Pc} × ${Pn} =`],
      errors: [err('price-ratio-inverted', 'Scaled the dividend by Pc/Pn', Dc * Pc / Pn, 'A higher price needs a proportionally higher dividend: D = R × P.'), err('annualized-rate', 'Gave an annual dividend', 4 * Dn, 'R is per quarter, so R × P is the quarterly dividend.'), err('kept-dividend', 'Offered the same dividend', Dc, 'The new shares cost more, so they must pay more for the same return.')] }; } },
  perp_growing_pv: { concept: 'c05-growing-perpetuity', difficulty: 2, make(r) {
    const kind = pick(r, ['next', 'last']); const CF = rs(r, 10, 2000, 5), g = rs(r, 1, 5, 0.25), R = R2(g + rs(r, 3, 9, 0.25)); const CF1 = kind === 'next' ? CF : CF * (1 + g / 100); const PV = CF1 / ((R - g) / 100);
    const stem = kind === 'next' ? `A local restaurant offers a deal: pay a fixed amount today for the right to receive a meal at the end of every year for ever. The first meal will be worth ${money(CF)} and you expect its price to grow at ${g}% per annum for ever. If your discount rate is ${R}% per annum, how much would you pay today, in dollars?`
      : `${aFirm(r, 1)} licence has just paid its annual royalty of ${money(CF)} (already received). Royalties are expected to grow at ${g}% per annum for ever and the discount rate is ${R}% per annum. What is the licence worth today, in dollars?`;
    return { stem, givens: { CF, g, R, kind }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: kind === 'next' ? [step('R − g', R - g, '%'), step('PV = CF1/(R − g)', PV)] : [step('Next cash flow CF1 = CF0(1 + g)', CF1), step('PV = CF1/(R − g)', PV)],
      solution: [kind === 'next' ? `Growing perpetuity; the first cash flow is at the end of year 1: CF1 = ${money(CF)}` : `The royalty just paid is CF0; the next one is CF1 = ${CF} × ${s6(1 + g / 100)} = ${money(CF1)}`, `PV = CF1/(R − g) = ${s6(CF1)}/(${s6(R / 100)} − ${s6(g / 100)}) = ${money(PV)}`],
      keystrokes: [`${s6(CF1)} ÷ (${s6(R / 100)} − ${s6(g / 100)}) =`],
      errors: [kind === 'next' ? err('grew-twice', 'Grew the first cash flow again', CF1 * (1 + g / 100) / ((R - g) / 100), 'The stated first cash flow is already CF1.') : err('d0-for-d1', 'Used the payment just received', CF / ((R - g) / 100), 'The formula needs next year\'s cash flow CF1 = CF0(1 + g).'), err('r-plus-g', 'Added g to R', CF1 / ((R + g) / 100), 'Growth shrinks the denominator: R − g.'), err('no-growth', 'Ignored the growth', CF1 / (R / 100), 'Growing cash flows: divide by R − g.')] }; } },
  annuity_pv: { concept: 'c05-annuity-pv', difficulty: 1, make(r) {
    const PMT = rs(r, 500, 30000, 50), R = rs(r, 2, 12, 0.25), N = ri(r, 3, 25); const af = ann(1, R / 100, N), PV = PMT * af; const ctx = pick(r, ['lottery', 'scholarship', 'lease']);
    const stem = ctx === 'lottery' ? `A lottery prize pays ${money0(PMT)} at the end of each year for ${N} years. At a discount rate of ${R}% per annum, what is the prize worth today, in dollars?`
      : ctx === 'scholarship' ? `${aFirm(r, 1)} scholarship will pay ${money0(PMT)} at the end of each year for ${N} years. If the discount rate is ${R}% per annum, how much must be set aside today to fund it, in dollars?`
        : `${firm(r)} receives lease payments of ${money0(PMT)} at the end of each year for ${N} years. At ${R}% per annum, what is the lease worth today, in dollars?`;
    return { stem, givens: { PMT, R, N }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: [step('Annuity factor [1 − 1/(1 + R)^N]/R', af, '', { abs: 0.0005 }), step('PV = PMT × factor', PV)],
      solution: [`PV = PMT/R × [1 − 1/(1 + R)^N] = ${PMT}/${s6(R / 100)} × [1 − 1/${s6(1 + R / 100)}^${N}]`, `= ${PMT} × ${s6(af)} = ${money(PV)}`],
      keystrokes: [`N = ${N}, I/Y = ${R}, PMT = ${PMT}, FV = 0 → CPT PV`, `1 − ${s6(1 + R / 100)} y^x ${N} 1/x = ÷ ${s6(R / 100)} × ${PMT} =`],
      errors: [err('perpetuity-for-annuity', 'Valued it as a perpetuity', PMT / (R / 100), 'The payments stop after N years: subtract the deferred perpetuity.'), err('undiscounted-sum', 'N × PMT without discounting', N * PMT, 'Later payments are worth less today.'), err('n-off-by-one', `Used N = ${N - 1}`, PMT * ann(1, R / 100, N - 1), `There are ${N} payments.`)] }; } },
  annuity_due_pv: { concept: 'c05-annuity-due', difficulty: 2, make(r) {
    const PMT = rs(r, 1000, 50000, 500), R = rs(r, 2, 10, 0.25), N = ri(r, 3, 25); const ord0 = ann(PMT, R / 100, N), PV = ord0 * (1 + R / 100);
    return { stem: `${aFirm(r, 1)} equipment lease requires ${N} annual payments of ${money0(PMT)}, the first one due today. At ${R}% per annum, what is the lease worth today, in dollars?`,
      givens: { PMT, R, N }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: [step('Ordinary annuity PV', ord0), step('Annuity due = (1 + R) × ordinary', PV)],
      solution: [`Ordinary: ${PMT}/${s6(R / 100)} × [1 − 1/${s6(1 + R / 100)}^${N}] = ${money(ord0)}`, `Due: every payment is one period earlier, so PV = (1 + R) × ordinary = ${s6(1 + R / 100)} × ${money(ord0)} = ${money(PV)}`],
      keystrokes: [`BGN mode: N = ${N}, I/Y = ${R}, PMT = ${PMT}, FV = 0 → CPT PV`, `ordinary PV × ${s6(1 + R / 100)} =`],
      errors: [err('annuity-due-as-ordinary', 'Treated it as an ordinary annuity', ord0, 'Payments at the start of each period: multiply by (1 + R).'), err('extra-payment', 'Added a payment today to N end-of-year payments', ord0 + PMT, `There are ${N} payments in total, the first today.`), err('perpetuity-due', 'Used the perpetuity-due formula', PMT / (R / 100) * (1 + R / 100), 'The payments stop after N periods.')] }; } },
  annuity_deferred_pv: { concept: 'c05-deferred', difficulty: 3, multistep: true, make(r) {
    const PMT = rs(r, 1000, 40000, 500), R = rs(r, 3, 12, 0.25), N = ri(r, 3, 25), F = ri(r, 3, 15); const K = F - 1; const atK = ann(PMT, R / 100, N), df = 1 / Math.pow(1 + R / 100, K), PV = atK * df;
    return { stem: `${person(r)} will receive ${N} annual payments of ${money0(PMT)}, the first one in exactly ${F} years. At ${R}% per annum, what are the payments worth today, in dollars?`,
      givens: { PMT, R, N, F }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: [step(`Value at year ${K} (one period before the first payment)`, atK), step(`Discount factor 1/(1 + R)^${K}`, df, '', { abs: 0.0001 }), step('PV today', PV)],
      solution: [`First payment at time K + 1 = ${F}, so K = ${K}; at time ${K} the payments are an ordinary annuity: ${PMT}/${s6(R / 100)} × [1 − 1/${s6(1 + R / 100)}^${N}] = ${money(atK)}`, `PV = 1/(1 + R)^K × that = ${money(atK)}/${s6(1 + R / 100)}^${K} = ${money(PV)}`],
      keystrokes: [`N = ${N}, I/Y = ${R}, PMT = ${PMT} → CPT PV; then FV = that, N = ${K}, PMT = 0 → CPT PV`],
      errors: [err('discounted-to-first-payment', `Discounted ${F} years instead of ${K}`, atK / Math.pow(1 + R / 100, F), 'The annuity formula already values the payments one period before the first one.'), err('not-deferred', 'Ignored the deferral', atK, `Nothing is paid for the first ${K} years: discount the annuity value back.`), err('deferred-k-minus-1', `Discounted ${K - 1} years`, atK / Math.pow(1 + R / 100, K - 1), `With the first payment at year ${F}, defer by K = ${K}.`)] }; } },
  annuity_growing_pv: { concept: 'c05-growing-annuity', difficulty: 3, make(r) {
    const CF1 = rs(r, 1000, 60000, 500), g = rs(r, 1, 5, 0.25), R = R2(g + rs(r, 1, 6, 0.25)), N = ri(r, 5, 40); const ratio = Math.pow((1 + g / 100) / (1 + R / 100), N), PV = CF1 / ((R - g) / 100) * (1 - ratio);
    return { stem: `${person(r)} will receive a pension of ${money0(CF1)} a year for the next ${N} years (first payment in one year, last in ${N} years), increasing by ${g}% a year. Given an interest rate of ${R}% per annum, what is the present value of the pension today, in dollars?`,
      givens: { CF1, g, R, N }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: [step('((1 + g)/(1 + R))^N', ratio, '', { abs: 0.0005 }), step('PV = CF1/(R − g) × [1 − ((1 + g)/(1 + R))^N]', PV)],
      solution: [`PV = CF1/(R − g) × [1 − ((1 + g)/(1 + R))^N] = ${CF1}/(${s6(R / 100)} − ${s6(g / 100)}) × [1 − (${s6(1 + g / 100)}/${s6(1 + R / 100)})^${N}]`, `= ${money(CF1 / ((R - g) / 100))} × ${s6(1 - ratio)} = ${money(PV)}`],
      keystrokes: [`${s6(1 + g / 100)} ÷ ${s6(1 + R / 100)} = y^x ${N} = ± + 1 = × ${CF1} ÷ ${s6((R - g) / 100)} =`],
      errors: [err('growing-perpetuity', 'Treated it as a growing perpetuity', CF1 / ((R - g) / 100), `The payments stop after ${N} years: apply the [1 − ratio^N] factor.`), err('level-annuity', 'Ignored the growth (level annuity)', CF1 * ann(1, R / 100, N), 'The payments grow at g: use the growing annuity.'), err('grew-twice', 'Grew the first payment before using it', CF1 * (1 + g / 100) / ((R - g) / 100) * (1 - ratio), 'The first payment, in one year, is already CF1.')] }; } },
  annuity_fv_savings: { concept: 'c05-annuity-fv', difficulty: 2, make(r) {
    const PMT = rs(r, 50, 2000, 25), APR = rs(r, 2, 9, 0.25), Y = ri(r, 1, 30); const R = APR / 1200, N = 12 * Y, FV = fvAnn(PMT, R, N);
    return { stem: `If you save ${money0(PMT)} at the end of every month for ${Y} year${Y > 1 ? 's' : ''} and your bank pays ${APR}% per annum with monthly compounding, how much money will you have at the end, in dollars?`,
      givens: { PMT, APR, Y }, answer: R2(FV), unit: '$', tolerance: tolM(FV),
      steps: [step('R per month = APR/12', R * 100, '%', tolR), step('N = 12 × years', N, '', { abs: 0.5 }), step('FV = PMT × [(1 + R)^N − 1]/R', FV)],
      solution: [`R = ${APR}%/12 = ${f4(R * 100)}% per month, N = ${N}`, `FV = PMT × [(1 + R)^N − 1]/R = ${PMT} × [${s6(1 + R)}^${N} − 1]/${s6(R)} = ${money(FV)}`],
      keystrokes: [`N = ${N}, I/Y = ${s6(APR / 12)}, PV = 0, PMT = −${PMT} → CPT FV`],
      errors: [err('undiscounted-sum', 'Added the deposits without interest', N * PMT, 'Each deposit earns interest until the end.'), err('pv-not-fv', 'Computed the present value', PMT * ann(1, R, N), 'The question asks for the value at the end: use the FV annuity factor.'), err('annual-not-periodic', 'Saved 12 × PMT once a year at the APR', 12 * PMT * (Math.pow(1 + APR / 100, Y) - 1) / (APR / 100), 'Monthly deposits with monthly compounding: R = APR/12 and N in months.')] }; } },
  annuity_savings_goal: { concept: 'c05-annuity-fv', difficulty: 2, make(r) {
    const FVt = rs(r, 10000, 1000000, 1000), APR = rs(r, 2, 9, 0.25), Y = ri(r, 3, 40); const R = APR / 1200, N = 12 * Y, fac = (Math.pow(1 + R, N) - 1) / R, PMT = FVt / fac;
    return { stem: `${person(r)} wants ${money0(FVt)} in ${Y} years and will save the same amount at the end of every month in an account paying ${APR}% per annum with monthly compounding. How much must be saved each month, in dollars?`,
      givens: { FVt, APR, Y }, answer: R2(PMT), unit: '$', tolerance: tolM(PMT),
      steps: [step('R per month = APR/12', R * 100, '%', tolR), step('FV factor [(1 + R)^N − 1]/R', fac, '', { abs: 0.01 }), step('PMT = FV ÷ factor', PMT)],
      solution: [`R = ${f4(R * 100)}% per month, N = ${N}; FV factor = [${s6(1 + R)}^${N} − 1]/${s6(R)} = ${s6(fac)}`, `PMT = ${money0(FVt)}/${s6(fac)} = ${money(PMT)} per month`],
      keystrokes: [`N = ${N}, I/Y = ${s6(APR / 12)}, PV = 0, FV = ${FVt} → CPT PMT`],
      errors: [err('ignored-interest', 'Divided the target by the number of months', FVt / N, 'The deposits earn interest, so less is needed each month.'), err('pv-formula', 'Used the present-value annuity formula', FVt * R / (1 - Math.pow(1 + R, -N)), 'The target is a future value: use the FV annuity factor.'), err('annual-pmt-over-12', 'Found an annual deposit at the APR and divided by 12', FVt * (APR / 100) / (Math.pow(1 + APR / 100, Y) - 1) / 12, 'Monthly deposits: R = APR/12 and N in months.')] }; } },

  // ================================================================ Chapter 6: loans, rates, inflation
  loan_types_interest: { concept: 'c06-loan-types', difficulty: 2, make(r) {
    const P = rs(r, 5000, 100000, 1000), R = rs(r, 3, 12, 0.25), N = ri(r, 2, 8), kind = pick(r, ['discount', 'interest-only', 'amortizing']); const Rd = R / 100;
    const fv = P * Math.pow(1 + Rd, N), intD = fv - P, intIO = P * Rd * N, pmt = loanPmt(P, Rd, N), intA = N * pmt - P; const f = firm(r);
    const how = kind === 'discount' ? 'as a pure discount loan (one lump-sum repayment of principal and interest at maturity)' : kind === 'interest-only' ? 'as an interest-only loan (interest at the end of each year, principal repaid at the end)' : `repaid with ${N} equal annual payments`;
    const ans = kind === 'discount' ? intD : kind === 'interest-only' ? intIO : intA;
    return { stem: `${f} borrows ${money0(P)} for ${N} years at ${R}% per annum ${how}. How much interest does it pay in total over the life of the loan, in dollars?`,
      givens: { P, R, N, kind }, answer: R2(ans), unit: '$', tolerance: tolM(ans),
      steps: kind === 'discount' ? [step('Repayment FV = P(1 + R)^N', fv), step('Interest = FV − P', intD)] : kind === 'interest-only' ? [step('Interest each year = R × P', P * Rd), step('Total interest = N × R × P', intIO)] : [step('PMT = P × R/[1 − 1/(1 + R)^N]', pmt), step('Total paid = N × PMT', N * pmt), step('Interest = total paid − P', intA)],
      solution: kind === 'discount' ? [`FV = ${money0(P)} × ${s6(1 + Rd)}^${N} = ${money(fv)}`, `Interest = ${money(fv)} − ${money0(P)} = ${money(intD)} (interest compounds on interest because nothing is paid until the end)`] : kind === 'interest-only' ? [`Each year: ${s6(Rd)} × ${money0(P)} = ${money(P * Rd)}; the principal never shrinks`, `Total interest = ${N} × ${money(P * Rd)} = ${money(intIO)}`] : [`PMT = ${P} × ${s6(Rd)}/[1 − 1/${s6(1 + Rd)}^${N}] = ${money(pmt)}`, `Interest = ${N} × ${money(pmt)} − ${money0(P)} = ${money(intA)} (least of the three patterns: the principal is repaid as you go)`],
      keystrokes: [kind === 'amortizing' ? `N = ${N}, I/Y = ${R}, PV = ${P}, FV = 0 → CPT PMT; × ${N} − ${P} =` : kind === 'discount' ? `${s6(1 + Rd)} y^x ${N} × ${P} − ${P} =` : `${P} × ${s6(Rd)} × ${N} =`],
      errors: kind === 'discount' ? [err('simple-not-compound', 'Simple interest P × R × N', intIO, 'Unpaid interest compounds: FV = P(1 + R)^N.'), err('amortizing-pattern', 'Used the equal-payment pattern', intA, 'A pure discount loan repays everything at the end.')]
        : kind === 'interest-only' ? [err('compounded-interest', 'Compounded the interest', intD, 'The interest is paid every year, so it never compounds.'), err('forgot-final-interest', 'Left out the final year\'s interest', P * Rd * (N - 1), 'The last payment is principal plus that year\'s interest.')]
          : [err('interest-only-pattern', 'Charged interest on the full principal every year', intIO, 'Each payment repays principal, so later interest is charged on a smaller balance.'), err('total-paid-for-interest', 'Reported the total paid', N * pmt, 'Interest = total paid − amount borrowed.')] }; } },
  loan_payment_monthly: { concept: 'c06-loan-payment', difficulty: 1, make(r) {
    const P = rs(r, 12000, 60000, 500), APR = rs(r, 2.9, 9.9, 0.1), Y = pick(r, [3, 4, 5, 6, 7]); const R = APR / 1200, N = 12 * Y, pmt = loanPmt(P, R, N);
    return { stem: `${person(r)} borrows ${money0(P)} to buy a car, repaid over ${Y} years with equal monthly payments at ${APR}% per annum with monthly compounding. What is the monthly payment, in dollars?`,
      givens: { P, APR, Y }, answer: R2(pmt), unit: '$', tolerance: tol$,
      steps: [step('R per month = APR/12', R * 100, '%', tolR), step('N = 12 × years', N, '', { abs: 0.5 }), step('PMT = PV × R/[1 − 1/(1 + R)^N]', pmt)],
      solution: [`R = ${APR}%/12 = ${f4(R * 100)}% per month; N = ${N}; PV = ${money0(P)}, FV = 0`, `PMT = ${P} × ${s6(R)}/[1 − 1/${s6(1 + R)}^${N}] = ${money(pmt)}`],
      keystrokes: [`N = ${N}, I/Y = ${s6(APR / 12)}, PV = ${P}, FV = 0 → CPT PMT`],
      errors: [err('annual-pmt-over-12', 'Annual payment at the APR divided by 12', loanPmt(P, APR / 100, Y) / 12, 'Monthly payments need the monthly rate and N in months.'), err('ignored-interest', 'Divided the loan by the number of payments', P / N, 'The payment also covers interest.'), err('annual-rate-monthly-n', 'Used the annual rate with N in months', loanPmt(P, APR / 100, N), `R must be per month: ${APR}%/12.`)] }; } },
  loan_rate_balloon: { concept: 'c06-loan-payment', difficulty: 3, multistep: true, make(r) {
    const P = rs(r, 25000, 80000, 1000), N = pick(r, [36, 48, 60]), FV = Math.round(P * rs(r, 0.1, 0.3, 0.05) / 100) * 100, At = rs(r, 4, 9, 0.25); const Rt = At / 1200;
    const PMT = Math.round((P - FV / Math.pow(1 + Rt, N)) * Rt / (1 - Math.pow(1 + Rt, -N)));
    const R = bisect(x => ann(PMT, x, N) + FV / Math.pow(1 + x, N) - P, -0.02, 0.05), apr = 1200 * R, ear = (Math.pow(1 + R, 12) - 1) * 100;
    const R0 = bisect(x => ann(PMT, x, N) - P, -0.05, 0.05), ear0 = (Math.pow(1 + R0, 12) - 1) * 100;
    return { stem: `A car dealer offers ${person(r)} a ${money0(P)} car for ${N} monthly payments of ${money0(PMT)} (the first in one month) plus a final balloon payment of ${money0(FV)} with the last payment. What effective annual rate (EAR) is the dealer charging, in % per annum?`,
      givens: { P, N, PMT, FV }, answer: R2(ear), unit: '%', tolerance: { abs: 0.02 },
      steps: [step('R per month (solve PV = PMT/R × [1 − 1/(1 + R)^N] + FV/(1 + R)^N)', R * 100, '%', { abs: 0.001 }), step('APR = 12 × R', apr, '%', { abs: 0.02 }), step('EAR = (1 + R)^12 − 1', ear, '%', { abs: 0.02 })],
      solution: [`${P} = ${PMT}/R × [1 − 1/(1 + R)^${N}] + ${FV}/(1 + R)^${N}; no closed form, so by trial and error R = ${f4(R * 100)}% per month`, `APR = 12 × R = ${f4(apr)}%; EAR = (1 + R)^12 − 1 = ${f4(ear)}% per annum`],
      keystrokes: [`N = ${N}, PV = ${P}, PMT = −${PMT}, FV = −${FV} → CPT I/Y (= % per month)`, `${s6(1 + R)} y^x 12 = − 1 = × 100`],
      errors: [err('forgot-balloon', 'Left out the balloon payment', ear0, 'The balloon is part of what you repay: enter it as FV.'), err('apr-for-ear', 'Reported the APR', apr, 'The EAR compounds the monthly rate: (1 + R)^12 − 1.'), err('periodic-not-annual', 'Reported the monthly rate', R * 100, 'Annualize the monthly IRR.')] }; } },
  loan_amort_split: { concept: 'c06-amortization-table', difficulty: 2, multistep: true, make(r) {
    const P = rs(r, 8000, 40000, 100), style = pick(r, ['monthly', 'apr']); const Rm = rs(r, 0.6, 1.9, 0.01), APR = rs(r, 7.5, 15, 0.1); const R = style === 'monthly' ? Rm / 100 : APR / 1200;
    const N = pick(r, [36, 48, 60, 72]); const PMT = R2(loanPmt(P, R, N)); const I1 = R * P, A1 = PMT - I1, B1 = P - A1, I2 = R * B1, A2 = PMT - I2;
    const rate = style === 'monthly' ? `${Rm}% per month` : `${APR}% per annum with monthly compounding`;
    return { stem: `${person(r)} has taken out a car loan of ${money0(P)} at ${rate} with payments of ${money(PMT)} at the end of each month. How much of the second monthly payment is amortization (repayment of principal), in dollars?`,
      givens: { P, R: style === 'monthly' ? Rm : null, APR: style === 'apr' ? APR : null, PMT }, answer: R2(A2), unit: '$', tolerance: tol$,
      steps: [step('Interest in payment 1 = R × P', I1), step('Amortization 1 = PMT − interest', A1), step('Balance after payment 1', B1), step('Interest in payment 2 = R × balance', I2), step('Amortization 2 = PMT − interest', A2)],
      solution: [`${style === 'apr' ? `R = ${APR}%/12 = ${f4(R * 100)}% per month. ` : ''}First payment: interest = ${s6(R)} × ${P} = ${money(I1)}; amortization = ${PMT} − ${R2(I1)} = ${money(A1)}; balance = ${money(B1)}`, `Second payment: interest = ${s6(R)} × ${R2(B1)} = ${money(I2)}; amortization = ${PMT} − ${R2(I2)} = ${money(A2)}`],
      keystrokes: [`${P} × ${s6(R)} = (I1); ${PMT} − I1 = (A1); ${P} − A1 = × ${s6(R)} = (I2); ${PMT} − I2 =`],
      errors: [err('interest-as-amortization', 'Reported the interest in payment 2', I2, 'Each payment = interest + amortization; the question asks for the amortization.'), err('first-payment-only', 'Stopped at the first payment', A1, 'The second payment\'s interest is charged on the lower balance, so its amortization is larger.'), err('straight-line-principal', 'Assumed equal principal each month (P/N)', P / N, 'With equal payments the principal portion starts small and grows.')] }; } },
  loan_interest_first_year: { concept: 'c06-amortization-table', difficulty: 3, make(r) {
    const P = rs(r, 10000, 60000, 500), APR = rs(r, 3, 12, 0.1), Y = pick(r, [3, 4, 5, 6, 7]); const R = APR / 1200, N = 12 * Y, pmt = loanPmt(P, R, N), B12 = ann(pmt, R, N - 12), prin = P - B12, int = 12 * pmt - prin;
    return { stem: `${person(r)} borrows ${money0(P)} at ${APR}% per annum with monthly compounding, repaid with equal monthly payments over ${Y} years. How much interest is paid in total during the first year (the first 12 payments), in dollars?`,
      givens: { P, APR, Y }, answer: R2(int), unit: '$', tolerance: tolM(int),
      steps: [step('Monthly payment', pmt), step('Balance after 12 payments', B12), step('Principal repaid in year 1 = P − balance', prin), step('Interest in year 1 = 12 × PMT − principal repaid', int)],
      solution: [`R = ${f4(R * 100)}% per month; PMT = ${money(pmt)}`, `Balance after 12 = PV of the ${N - 12} payments left = ${money(B12)}, so principal repaid = ${money(prin)}`, `Interest = 12 × ${money(pmt)} − ${money(prin)} = ${money(int)}`],
      keystrokes: [`N = ${N}, I/Y = ${s6(APR / 12)}, PV = ${P}, FV = 0 → CPT PMT; then N = ${N - 12}, FV = 0 → CPT PV (balance)`],
      errors: [err('interest-on-original', 'A year\'s interest on the original principal', P * APR / 100, 'The balance falls with every payment, so interest is charged on less and less.'), err('total-loan-interest', 'Interest over the whole loan', N * pmt - P, 'Only the first 12 payments are asked for.'), err('principal-for-interest', 'Reported the principal repaid', prin, 'Payments minus principal repaid = interest.')] }; } },
  loan_balance: { concept: 'c06-balance-outstanding', difficulty: 2, multistep: true, make(r) {
    const P = rs(r, 12000, 60000, 500), APR = rs(r, 3, 12, 0.1), Y = pick(r, [4, 5, 6, 7]); const N = 12 * Y; const kk = pick(r, [12, 18, 30, 36].filter(x => 2 * x !== N && x < N)); const R = APR / 1200, pmt = loanPmt(P, R, N), B = ann(pmt, R, N - kk);
    return { stem: `${person(r)} borrowed ${money0(P)} for a car at ${APR}% per annum with monthly compounding, repaid with equal monthly payments over ${Y} years. How much is still owed immediately after the ${ord(kk)} payment, in dollars?`,
      givens: { P, APR, Y, k: kk }, answer: R2(B), unit: '$', tolerance: tolM(B),
      steps: [step('R per month = APR/12', R * 100, '%', tolR), step('Monthly payment', pmt), step('Payments left N − k', N - kk, '', { abs: 0.5 }), step('Balance = PMT/R × [1 − 1/(1 + R)^(N − k)]', B)],
      solution: [`Step 1: R = ${f4(R * 100)}% per month, PMT = ${P} × ${s6(R)}/[1 − 1/${s6(1 + R)}^${N}] = ${money(pmt)}`, `Step 2: balance = PV of the ${N - kk} payments still to come = ${s6(pmt)}/${s6(R)} × [1 − 1/${s6(1 + R)}^${N - kk}] = ${money(B)}`],
      keystrokes: [`N = ${N}, I/Y = ${s6(APR / 12)}, PV = ${P}, FV = 0 → CPT PMT; N = ${N - kk}, FV = 0 → CPT PV`, `or N = ${kk}, PV = ${P}, PMT = −PMT → CPT FV`],
      errors: [err('paid-count-for-remaining', `PV of the ${kk} payments already made`, ann(pmt, R, kk), 'The balance is the PV of the payments still to come.'), err('ignored-interest', 'Principal minus the payments made', P - kk * pmt, 'Part of every payment is interest, so the balance falls by less.'), err('forgot-payments', 'Grew the loan without the payments', P * Math.pow(1 + R, kk), 'Subtract the payments (grown to the same date).')] }; } },
  mortgage_term_balance: { concept: 'c06-balance-outstanding', difficulty: 3, multistep: true, make(r) {
    const P = rs(r, 200000, 800000, 5000), APR = rs(r, 3, 8.5, 0.05), Y = pick(r, [25, 30]), T = pick(r, [3, 5]); const rm = Math.pow(1 + APR / 200, 1 / 6) - 1, N = 12 * Y, kk = 12 * T, pmt = loanPmt(P, rm, N), B = ann(pmt, rm, N - kk);
    return { stem: `${person(r)} takes out a ${money0(P)} Canadian mortgage at ${APR}% per annum (semi-annual compounding) with monthly payments and a ${Y}-year amortization. What is the outstanding principal balance at the end of the ${T}-year term, in dollars?`,
      givens: { P, APR, Y, T }, answer: R2(B), unit: '$', tolerance: tolBig(B),
      steps: [step('Monthly rate (1 + APR/2)^(1/6) − 1', rm * 100, '%', tolR), step('Monthly payment', pmt), step('Payments left', N - kk, '', { abs: 0.5 }), step('Balance = PV of the remaining payments', B)],
      solution: [`r = (1 + ${s6(APR / 200)})^(1/6) − 1 = ${f4(rm * 100)}% per month; PMT = ${P} × ${s6(rm)}/[1 − 1/${s6(1 + rm)}^${N}] = ${money(pmt)}`, `Balance = PV of the ${N} − ${kk} = ${N - kk} payments left = ${s6(pmt)}/${s6(rm)} × [1 − 1/${s6(1 + rm)}^${N - kk}] = ${money(B)}`],
      keystrokes: [`${s6(1 + APR / 200)} y^x 6 1/x = − 1 = (r); N = ${N}, I/Y = 100r, PV = ${P} → CPT PMT; N = ${N - kk} → CPT PV`],
      errors: [err('paid-count-for-remaining', `PV of the ${kk} payments made in the term`, ann(pmt, rm, kk), 'The balance is the PV of the payments still to come.'), err('ignored-interest', 'Principal minus the payments made', P - kk * pmt, 'Most of each early payment is interest.'), err('forgot-payments', 'Grew the principal without the payments', P * Math.pow(1 + rm, kk), 'Subtract the payments made (grown to the same date).')] }; } },
  rate_apr_to_ear: { concept: 'c06-apr-ear', difficulty: 1, make(r) {
    const APR = rs(r, 4, 18, 0.05), M = pick(r, [2, 4, 12, 52, 365]); const NAME = { 2: 'semi-annual', 4: 'quarterly', 12: 'monthly', 52: 'weekly', 365: 'daily' }; const Rp = APR / M, EAR = (Math.pow(1 + APR / 100 / M, M) - 1) * 100;
    return { stem: `A deposit pays ${APR}% per annum with ${NAME[M]} compounding. What is the effective annual rate (EAR), in % per annum (four decimals)?`,
      givens: { APR, M }, answer: R4(EAR), unit: '%', tolerance: { abs: 0.005 },
      steps: [step('Rate per period R = APR/M', Rp, '%', { abs: 0.0005 }), step('EAR = (1 + APR/M)^M − 1', EAR, '%', { abs: 0.005 })],
      solution: [`R = ${APR}%/${M} = ${s6(Rp)}% per period`, `EAR = (1 + ${s6(APR / 100 / M)})^${M} − 1 = ${f4(EAR)}% per annum`],
      keystrokes: [`${s6(1 + APR / 100 / M)} y^x ${M} = − 1 = × 100`],
      errors: [err('apr-as-ear', 'Reported the APR', APR, 'The APR ignores compounding within the year.'), err('periodic-not-annual', 'Reported the rate per period', Rp, 'Compound the periodic rate over the M periods of a year.'), err('apr-not-divided', 'Compounded the APR without dividing by M', (Math.pow(1 + APR / 100, M) - 1) * 100, 'Each period earns APR/M, not the whole APR.')] }; } },
  rate_ear_to_apr: { concept: 'c06-apr-ear', difficulty: 2, make(r) {
    const EAR = rs(r, 4, 18, 0.05), M = pick(r, [2, 4, 12, 365]); const NAME = { 2: 'semi-annually', 4: 'quarterly', 12: 'monthly', 365: 'daily' }; const Rp = (Math.pow(1 + EAR / 100, 1 / M) - 1) * 100, APR = M * Rp;
    return { stem: `${firm(r)} wants its savings account to deliver an effective annual rate of ${EAR}%. The account compounds ${NAME[M]}. What APR must it quote, in % per annum (four decimals)?`,
      givens: { EAR, M }, answer: R4(APR), unit: '%', tolerance: { abs: 0.005 },
      steps: [step('Rate per period R = (1 + EAR)^(1/M) − 1', Rp, '%', { abs: 0.0005 }), step('APR = M × R', APR, '%', { abs: 0.005 })],
      solution: [`APR = M[(1 + EAR)^(1/M) − 1] = ${M} × [${s6(1 + EAR / 100)}^(1/${M}) − 1]`, `= ${M} × ${s6(Rp / 100)} = ${f4(APR)}% per annum`],
      keystrokes: [`${s6(1 + EAR / 100)} y^x ${M} 1/x = − 1 = × ${M} × 100`],
      errors: [err('ear-for-apr', 'Quoted the EAR as the APR', EAR, 'With compounding the APR must be below the EAR.'), err('converted-wrong-way', 'Converted APR → EAR instead', (Math.pow(1 + EAR / 100 / M, M) - 1) * 100, 'Going from EAR to APR takes the M-th root.'), err('periodic-not-annual', 'Reported the periodic rate', Rp, 'APR = M × periodic rate.')] }; } },
  rate_periodic_mismatch: { concept: 'c06-periodic-rate', difficulty: 2, make(r) {
    const m = pick(r, [1, 2, 4]); const M = m === 4 ? 12 : pick(r, [12, 4]); const APR = m === 4 ? rs(r, 12, 16, 0.25) : rs(r, 8, 16, 0.25);
    const EAR = (Math.pow(1 + APR / 100 / m, m) - 1) * 100, R = (Math.pow(1 + APR / 100 / m, m / M) - 1) * 100; const per = M === 12 ? 'month' : 'quarter';
    const quote = m === 1 ? `${APR}% per annum effective (EAR)` : `${APR}% per annum APR with ${m === 2 ? 'semi-annual' : 'quarterly'} compounding`;
    return { stem: `You will make deposits every ${per} into an account that pays ${quote}. What effective rate per ${per} should you use in your time value of money calculations, in % per ${per} (four decimals)?`,
      givens: { APR, m, M }, answer: R4(R), unit: '%', tolerance: { abs: 0.0005 },
      steps: m === 1 ? [step(`R = (1 + EAR)^(1/${M}) − 1`, R, '%', tolR)] : [step('Rate per compounding period APR/m', APR / m, '%', tolR), step('EAR = (1 + APR/m)^m − 1', EAR, '%', { abs: 0.005 }), step(`R = (1 + EAR)^(1/${M}) − 1`, R, '%', tolR)],
      solution: [m === 1 ? `The EAR is ${APR}%; R = (1 + EAR)^(1/${M}) − 1 = ${s6(1 + APR / 100)}^(1/${M}) − 1` : `Method 1: EAR = (1 + ${s6(APR / 100 / m)})^${m} − 1 = ${f4(EAR)}%, then R = (1 + EAR)^(1/${M}) − 1. Method 2: R = (1 + ${s6(APR / 100 / m)})^(${m}/${M}) − 1`, `R = ${f4(R)}% per ${per}`],
      keystrokes: [`${s6(1 + APR / 100 / m)} y^x (${m} ÷ ${M}) = − 1 = × 100`],
      errors: [err(m === 1 ? 'ear-divided-by-m' : 'apr-divided-by-payments', m === 1 ? `Divided the EAR by ${M}` : `Divided the APR by ${M}`, APR / M, 'The compounding and payment periods differ: go through the EAR or take a root.'), err(m === 1 ? 'annual-not-periodic' : 'periodic-of-compounding', m === 1 ? 'Used the annual rate' : 'Used the rate per compounding period', APR / m, `The cash flows are every ${per}, so R must be per ${per}.`), ...(m === 1 ? [] : [err('apr-as-ear', 'Treated the APR as an EAR', (Math.pow(1 + APR / 100, 1 / M) - 1) * 100, 'An APR is nominal: divide by m before compounding.')])] }; } },
  mortgage_payment: { concept: 'c06-canadian-mortgage', difficulty: 2, multistep: true, make(r) {
    const P = rs(r, 250000, 900000, 5000), APR = rs(r, 5.5, 8.5, 0.05), Y = pick(r, [25, 30]); const h = APR / 200, EAR = (Math.pow(1 + h, 2) - 1) * 100, rm = Math.pow(1 + h, 1 / 6) - 1, N = 12 * Y, pmt = loanPmt(P, rm, N);
    return { stem: `${person(r)} takes out a ${money0(P)} Canadian mortgage at ${APR}% per annum (compounded semi-annually, as Canadian law requires) with monthly payments and a ${Y}-year amortization. What is the monthly payment, in dollars?`,
      givens: { P, APR, Y }, answer: R2(pmt), unit: '$', tolerance: tol$,
      steps: [step('EAR = (1 + APR/2)^2 − 1', EAR, '%', { abs: 0.005 }), step('Monthly rate r = (1 + APR/2)^(1/6) − 1', rm * 100, '%', tolR), step('N = 12 × amortization years', N, '', { abs: 0.5 }), step('PMT = PV × r/[1 − 1/(1 + r)^N]', pmt)],
      solution: [`EAR = (1 + ${s6(h)})^2 − 1 = ${f4(EAR)}%; r = (1 + ${s6(h)})^(1/6) − 1 = ${f4(rm * 100)}% per month (never APR/12)`, `PMT = ${P} × ${s6(rm)}/[1 − 1/${s6(1 + rm)}^${N}] = ${money(pmt)}`],
      keystrokes: [`${s6(1 + h)} y^x 6 1/x = − 1 = (r); N = ${N}, I/Y = 100r, PV = ${P}, FV = 0 → CPT PMT`],
      errors: [err('cdn-divided-by-12', 'Used APR/12 as the monthly rate', loanPmt(P, APR / 1200, N), 'Canadian mortgages compound semi-annually: r = (1 + APR/2)^(1/6) − 1.'), err('sixth-root-of-apr', 'Took the sixth root of 1 + APR', loanPmt(P, Math.pow(1 + APR / 100, 1 / 6) - 1, N), 'Halve the APR first: the six-month rate is APR/2.'), err('ear-divided-by-12', 'Divided the EAR by 12', loanPmt(P, EAR / 1200, N), 'An effective rate is never divided: take the 12th root.')] }; } },
  mortgage_refinance: { concept: 'c06-refinancing', difficulty: 3, multistep: true, make(r) {
    const P = rs(r, 250000, 800000, 1000), A1 = rs(r, 2, 7, 0.05), Y = pick(r, [25, 30]), T = pick(r, [3, 5]); let A2 = R2(A1 + sgn(r) * rs(r, 1.5, 3, 0.05)); if (A2 < 0.5) A2 = R2(A1 + 2);
    const r1 = Math.pow(1 + A1 / 200, 1 / 6) - 1, N = 12 * Y, left = 12 * (Y - T), p1 = loanPmt(P, r1, N), B = ann(p1, r1, left), r2 = Math.pow(1 + A2 / 200, 1 / 6) - 1, p2 = loanPmt(B, r2, left);
    return { stem: `${person(r)} took out a ${money0(P)} Canadian mortgage at ${A1}% (semi-annual compounding) with monthly payments and a ${Y}-year amortization. After ${T} years the balance is refinanced at ${A2}% (semi-annual compounding) over the remaining ${Y - T} years of the amortization. What is the new monthly payment, in dollars?`,
      givens: { P, A1, A2, Y, T }, answer: R2(p2), unit: '$', tolerance: tol$,
      steps: [step('Old monthly rate', r1 * 100, '%', tolR), step('Old payment', p1), step(`Balance after ${T} years`, B), step('New monthly rate', r2 * 100, '%', tolR), step('New payment', p2)],
      solution: [`1. r_old = (1 + ${s6(A1 / 200)})^(1/6) − 1 = ${f4(r1 * 100)}%; PMT_old = ${money(p1)}`, `2. Balance = PV of the ${left} payments left at r_old = ${money(B)}`, `3. r_new = (1 + ${s6(A2 / 200)})^(1/6) − 1 = ${f4(r2 * 100)}%`, `4. PMT_new = ${R2(B)} × ${s6(r2)}/[1 − 1/${s6(1 + r2)}^${left}] = ${money(p2)}`],
      keystrokes: [`old: N = ${N}, I/Y = 100r_old, PV = ${P} → CPT PMT; N = ${left} → CPT PV (balance); new: I/Y = 100r_new, PV = balance, N = ${left} → CPT PMT`],
      errors: [err('original-balance', 'New payment on the original principal', loanPmt(P, r2, left), 'Refinance today\'s balance, not the amount first borrowed.'), err('wrong-n-annuity', `Used the full ${N} months for the new payment`, loanPmt(B, r2, N), `Only ${left} months of the amortization are left.`), err('kept-old-payment', 'Reported the old payment', p1, 'A new rate on the balance changes the payment.')] }; } },
  loan_transfer_months: { concept: 'c06-refinancing', difficulty: 3, make(r) {
    const B = rs(r, 3000, 15000, 100), A1 = rs(r, 18, 26, 0.5), A2 = rs(r, 4.9, 12.9, 1), PMT = Math.round(B * rs(r, 0.025, 0.05, 0.005) / 5) * 5; const r1 = A1 / 1200, r2 = A2 / 1200;
    const n1 = nper(B, r1, PMT), n2 = nper(B, r2, PMT), saved = n1 - n2; const T = { abs: 0.05 };
    return { stem: `${person(r)} owes ${money0(B)} on a credit card charging ${A1}% per annum compounded monthly and pays ${money0(PMT)} at the end of every month. Another card offers ${A2}% compounded monthly on transferred balances. Keeping the same monthly payment, how many fewer months will it take to pay off the balance after transferring it?`,
      givens: { B, A1, A2, PMT }, answer: R2(saved), unit: '', tolerance: T,
      steps: [step('Months to pay off at the old rate', n1, '', T), step('Months to pay off at the new rate', n2, '', T), step('Months saved', saved, '', T)],
      solution: [`Solve B = PMT/R × [1 − 1/(1 + R)^N] for N: N = −log(1 − B × R/PMT)/log(1 + R)`, `Old: R = ${f4(A1 / 12)}%, N = ${s6(n1)}; new: R = ${f4(A2 / 12)}%, N = ${s6(n2)}`, `Saved = ${s6(n1)} − ${s6(n2)} = ${R2(saved)} months`],
      keystrokes: [`I/Y = ${s6(A1 / 12)}, PV = ${B}, PMT = −${PMT}, FV = 0 → CPT N; repeat with I/Y = ${s6(A2 / 12)}`],
      errors: [err('reported-new-months', 'Reported the months at the new rate', n2, 'The question asks how many fewer months.'), err('reported-old-months', 'Reported the months at the old rate', n1, 'Subtract the months needed after the transfer.'), err('ignored-interest', 'Compared with B/PMT (no interest)', n1 - B / PMT, 'The new card still charges interest: solve for N at the new rate.')] }; } },
  rate_real_exact: { concept: 'c06-fisher-real-rate', difficulty: 1, make(r) {
    const dir = pick(r, ['real', 'nominal']), inf = rs(r, 1.5, 6, 0.05);
    if (dir === 'real') {
      const nom = R2(inf + rs(r, 2, 8, 0.05)); const fac = (1 + nom / 100) / (1 + inf / 100), real = (fac - 1) * 100;
      return { stem: `${person(r)}'s savings earn ${nom}% per annum while inflation is ${inf}% per annum. What is the real rate of interest, in % per annum (four decimals)?`,
        givens: { dir, nom, inf }, answer: R4(real), unit: '%', tolerance: { abs: 0.005 },
        steps: [step('1 + R_REAL = (1 + R_NOMINAL)/(1 + R_INFLATION)', fac, '', { abs: 0.0001 }), step('R_REAL', real, '%', { abs: 0.005 })],
        solution: [`(1 + R_nominal) = (1 + R_inflation)(1 + R_real) ⇒ R_real = ${s6(1 + nom / 100)}/${s6(1 + inf / 100)} − 1`, `= ${f4(real)}% per annum (inflation compounds: do not subtract)`],
        keystrokes: [`${s6(1 + nom / 100)} ÷ ${s6(1 + inf / 100)} = − 1 = × 100`],
        errors: [err('simple-fisher', 'Subtracted inflation', nom - inf, 'The Fisher relation is multiplicative; subtraction is only an approximation.'), err('fisher-inverted', 'Inverted the ratio', ((1 + inf / 100) / (1 + nom / 100) - 1) * 100, 'Nominal growth goes on top.'), err('multiplied-fisher', 'Multiplied the growth factors', ((1 + nom / 100) * (1 + inf / 100) - 1) * 100, 'To remove inflation, divide by (1 + R_inflation).')] };
    }
    const real = rs(r, 1.5, 6, 0.05); const fac = (1 + real / 100) * (1 + inf / 100), nom = (fac - 1) * 100;
    return { stem: `Investors require a real return of ${real}% per annum and expect inflation of ${inf}% per annum. What nominal rate must a one-year Treasury bill offer, in % per annum (four decimals)?`,
      givens: { dir, real, inf }, answer: R4(nom), unit: '%', tolerance: { abs: 0.005 },
      steps: [step('1 + R_NOMINAL = (1 + R_INFLATION)(1 + R_REAL)', fac, '', { abs: 0.0001 }), step('R_NOMINAL', nom, '%', { abs: 0.005 })],
      solution: [`(1 + R_nominal) = (1 + R_inflation)(1 + R_real) = ${s6(1 + inf / 100)} × ${s6(1 + real / 100)} = ${s6(fac)}`, `R_nominal = ${f4(nom)}% per annum`],
      keystrokes: [`${s6(1 + inf / 100)} × ${s6(1 + real / 100)} = − 1 = × 100`],
      errors: [err('simple-fisher', 'Added the two rates', real + inf, 'The rates compound: multiply the growth factors.'), err('divided-fisher', 'Divided the growth factors', ((1 + real / 100) / (1 + inf / 100) - 1) * 100, 'Going from real to nominal multiplies by (1 + R_inflation).')] }; } },
  rate_purchasing_power: { concept: 'c06-real-cash-flows', difficulty: 2, make(r) {
    const U = rs(r, 100, 2000, 0.0001), N = ri(r, 1, 5), inf = rs(r, 1, 6, 0.01), nom = R2(inf + rs(r, 1, 7, 0.01)); const real = (1 + nom / 100) / (1 + inf / 100) - 1, gf = Math.pow(1 + real, N), u = U * gf;
    const ans = R4(u), lim = Math.abs(ans) * 0.004 + 0.005, simple = U * Math.pow(1 + (nom - inf) / 100, N);
    return { stem: `${N === 1 ? 'A year ago' : `${N} years ago`} you had enough money to buy ${U.toFixed(4)} units of a cryptocurrency, but instead you put the money in a bank deposit paying ${nom}% per annum. Over ${N === 1 ? 'the year' : 'those years'} the crypto price rose at the inflation rate of ${inf}% per annum. How many units of the cryptocurrency can you buy now (four decimals)?`,
      givens: { U, N, nom, inf }, answer: ans, unit: '', tolerance: { abs: 0.001 },
      steps: [step('R_REAL = (1 + R_NOMINAL)/(1 + R_INFLATION) − 1', real * 100, '%', tolR), step(`Real growth factor (1 + R_REAL)^${N}`, gf, '', { abs: 0.0001 }), step('Units now', u, '', { abs: 0.001 })],
      solution: [`R_real = ${s6(1 + nom / 100)}/${s6(1 + inf / 100)} − 1 = ${f4(real * 100)}% per annum`, `Units now = ${U.toFixed(4)} × (1 + ${s6(real)})^${N} = ${u.toFixed(4)}`],
      keystrokes: [`${s6(1 + nom / 100)} ÷ ${s6(1 + inf / 100)} = y^x ${N} × ${U.toFixed(4)} =`],
      errors: [err('nominal-real-mix', 'Grew the units at the nominal rate', U * Math.pow(1 + nom / 100, N), 'Prices rose too: purchasing power grows at the real rate.'), err('fisher-inverted', 'Inverted the Fisher ratio', U * Math.pow((1 + inf / 100) / (1 + nom / 100), N), 'Divide the nominal growth by the inflation growth.'), ...(Math.abs(simple - ans) > lim ? [err('simple-fisher', 'Used nominal − inflation as the real rate', simple, 'The Fisher relation is multiplicative.')] : [])] }; } },
  rate_real_cf_pv: { concept: 'c06-real-cash-flows', difficulty: 3, make(r) {
    const kind = pick(r, ['perp', 'annuity']), nom = rs(r, 6, 12, 0.25), inf = rs(r, 1, 3, 0.25); const real = (1 + nom / 100) / (1 + inf / 100) - 1;
    if (kind === 'perp') {
      const X = rs(r, 100000, 2000000, 50000); const fut = X / real, PV = X + fut;
      return { stem: `${aFirm(r, 1)} foundation will pay ${money0(X)} today and then a payment at the end of every year for ever that keeps pace with inflation of ${inf}% per annum (so next year's payment is ${money(X * (1 + inf / 100))}). The nominal discount rate is ${nom}% per annum. What is the whole stream worth today, in dollars?`,
        givens: { kind, X, nom, inf }, answer: R2(PV), unit: '$', tolerance: tolBig(PV),
        steps: [step('R_REAL = (1 + R_NOMINAL)/(1 + R_INFLATION) − 1', real * 100, '%', tolR), step('PV of the future payments = X/R_REAL', fut), step('Total PV = X + X/R_REAL', PV)],
        solution: [`In real terms every payment is ${money0(X)}: a perpetuity due at R_real = ${s6(1 + nom / 100)}/${s6(1 + inf / 100)} − 1 = ${f4(real * 100)}%`, `PV = X + X/R_real = ${money0(X)} + ${money(fut)} = ${money(PV)}`, `Check in nominal terms: X + X(1 + g)/(R − g) with g = ${inf}% gives the same ${money(PV)}`],
        keystrokes: [`${s6(1 + nom / 100)} ÷ ${s6(1 + inf / 100)} − 1 = (R_real); ${X} ÷ R_real + ${X} =`],
        errors: [err('omitted-cf0', 'Left out the payment made today', fut, 'The first payment is today: add it.'), err('nominal-real-mix', 'Level payments at the nominal rate', X + X / (nom / 100), 'Payments that grow with inflation are level in real terms: discount them at the real rate (or grow them and use the nominal rate).'), err('d0-for-d1', 'Used today\'s payment in the nominal growing perpetuity', X + X / ((nom - inf) / 100), 'Next year\'s payment is X(1 + g).')] };
    }
    const X = rs(r, 5000, 80000, 500), N = ri(r, 5, 30); const PV = X * ann(1, real, N), simple = X * ann(1, (nom - inf) / 100, N), lim = Math.abs(R2(PV)) * 0.004 + 0.005;
    return { stem: `${person(r)} wants ${money0(X)} a year in today's dollars (real terms) at the end of each of the next ${N} years. Inflation is ${inf}% per annum and the nominal discount rate is ${nom}% per annum. What is the present value of these payments, in dollars?`,
      givens: { kind, X, N, nom, inf }, answer: R2(PV), unit: '$', tolerance: tolBig(PV),
      steps: [step('R_REAL = (1 + R_NOMINAL)/(1 + R_INFLATION) − 1', real * 100, '%', tolR), step('PV = X/R_REAL × [1 − 1/(1 + R_REAL)^N]', PV)],
      solution: [`Real cash flows go with the real rate: R_real = ${s6(1 + nom / 100)}/${s6(1 + inf / 100)} − 1 = ${f4(real * 100)}%`, `PV = ${X}/${s6(real)} × [1 − 1/${s6(1 + real)}^${N}] = ${money(PV)}`],
      keystrokes: [`N = ${N}, I/Y = ${f4(real * 100)}, PMT = ${X}, FV = 0 → CPT PV`],
      errors: [err('nominal-real-mix', 'Discounted real payments at the nominal rate', X * ann(1, nom / 100, N), 'Match the money to the rate: real cash flows, real rate.'), err('deflated-twice', 'Deflated the real payments again', X * ann(1, (1 + nom / 100) * (1 + inf / 100) - 1, N), 'They are already in today\'s dollars.'), ...(Math.abs(simple - R2(PV)) > lim ? [err('simple-fisher', 'Used nominal − inflation as the real rate', simple, 'The real rate is (1 + R_nom)/(1 + R_inf) − 1.')] : [])] }; } },
  rate_spot_pv: { concept: 'c06-yield-curve', difficulty: 2, make(r) {
    const up = r() < 0.7; const R1 = rs(r, 2, 5, 0.05); const d1 = rs(r, 0.5, 1.5, 0.05), d2 = rs(r, 0.5, 1.5, 0.05); const R2s = R2(up ? R1 + d1 : R1 + d1 + d2), R3s = R2(up ? R1 + d1 + d2 : R1); const Rs = [up ? R1 : R2(R1 + d1 + d2 + 0.5), R2s, R3s].map(x => R2(x));
    const base = rs(r, 5000, 50000, 500); const cf = [0, 1, 2].map(() => Math.round(base * rs(r, 0.5, 1.5, 0.05) / 100) * 100);
    const pvs = cf.map((c, i) => c / Math.pow(1 + Rs[i] / 100, i + 1)), PV = pvs.reduce((s, x) => s + x, 0);
    return { stem: `Zero-coupon (spot) rates are ${Rs[0]}% per annum for one year, ${Rs[1]}% for two years and ${Rs[2]}% for three years (effective annual rates; the yield curve is ${up ? 'upward sloping' : 'inverted'}). What is the present value of receiving ${money0(cf[0])} in one year, ${money0(cf[1])} in two years and ${money0(cf[2])} in three years, in dollars?`,
      givens: { cf, Rs }, answer: R2(PV), unit: '$', tolerance: tolM(PV),
      steps: [step('PV of year 1 at R1', pvs[0]), step('PV of year 2 at R2', pvs[1]), step('PV of year 3 at R3', pvs[2]), step('PV = sum', PV)],
      solution: [`Each cash flow is discounted at the spot rate for its own maturity: PV = CF1/(1 + R1) + CF2/(1 + R2)^2 + CF3/(1 + R3)^3`, `= ${cf[0]}/${s6(1 + Rs[0] / 100)} + ${cf[1]}/${s6(1 + Rs[1] / 100)}^2 + ${cf[2]}/${s6(1 + Rs[2] / 100)}^3 = ${pvs.map(p => money(p)).join(' + ')} = ${money(PV)}`],
      keystrokes: [`${cf[0]} ÷ ${s6(1 + Rs[0] / 100)} + ${cf[1]} ÷ ${s6(1 + Rs[1] / 100)} x² + ${cf[2]} ÷ ${s6(1 + Rs[2] / 100)} y^x 3 =`],
      errors: [err('one-rate-for-all', 'Discounted everything at the one-year rate', cf.reduce((s, c, i) => s + c / Math.pow(1 + Rs[0] / 100, i + 1), 0), 'Each maturity has its own spot rate.'), err('longest-rate-for-all', 'Discounted everything at the three-year rate', cf.reduce((s, c, i) => s + c / Math.pow(1 + Rs[2] / 100, i + 1), 0), 'Use R1 for year 1 and R2 for year 2.'), err('undiscounted-sum', 'Added the cash flows', cf[0] + cf[1] + cf[2], 'Discount each cash flow first.')] }; } },
  rate_forward: { concept: 'c06-forward-rates', difficulty: 3, make(r) {
    const kind = pick(r, ['mm', 'years']);
    if (kind === 'mm') {
      const dA = pick(r, [30, 60, 90]), dB = dA + pick(r, [60, 90, 120, 180]), RA = rs(r, 2, 5, 0.05), RB = R2(RA + rs(r, 0.4, 1.5, 0.05)); const gB = 1 + RB / 100 * dB / 365, gA = 1 + RA / 100 * dA / 365, gF = gB / gA, F = (gF - 1) * 365 / (dB - dA) * 100;
      return { stem: `A bank's GICs pay ${RA}% per annum for ${dA} days and ${RB}% per annum for ${dB} days (simple interest, actual/365). What forward rate for the ${dB - dA} days starting in ${dA} days makes rolling over equal to investing directly for ${dB} days, in % per annum (APR)?`,
        givens: { kind, dA, dB, RA, RB }, answer: R4(F), unit: '%', tolerance: { abs: 0.005 },
        steps: [step(`Growth to day ${dB}: 1 + R_B × ${dB}/365`, gB, '', { abs: 0.0001 }), step(`Growth to day ${dA}: 1 + R_A × ${dA}/365`, gA, '', { abs: 0.0001 }), step('Forward growth factor = ratio', gF, '', { abs: 0.0001 }), step(`F = (ratio − 1) × 365/${dB - dA}`, F, '%', { abs: 0.005 })],
        solution: [`(1 + R_B d_B/365) = (1 + R_A d_A/365)(1 + F (d_B − d_A)/365)`, `${s6(gB)} = ${s6(gA)} × (1 + F × ${dB - dA}/365) ⇒ F = (${s6(gF)} − 1) × 365/${dB - dA} = ${f4(F)}% per annum`],
        keystrokes: [`(1 + ${s6(RB / 100)} × ${dB} ÷ 365) ÷ (1 + ${s6(RA / 100)} × ${dA} ÷ 365) − 1 = × 365 ÷ ${dB - dA} × 100`],
        errors: [err('rate-difference', 'Subtracted the two rates', RB - RA, 'A forward rate is solved from the roll-over equation, not a difference of rates.'), err('wrong-forward-days', `Annualized over ${dB} days`, (gF - 1) * 365 / dB * 100, `The forward period is ${dB - dA} days.`), err('spot-for-forward', 'Reported the longer spot rate', RB, 'The forward rate covers only the later period.')] };
    }
    const A = pick(r, [1, 2]), B = A + pick(r, [1, 2]); const RA = rs(r, 2, 5, 0.05), RB = R2(RA + rs(r, 0.4, 1.5, 0.05)); const gB = Math.pow(1 + RB / 100, B), gA = Math.pow(1 + RA / 100, A), F = (Math.pow(gB / gA, 1 / (B - A)) - 1) * 100;
    return { stem: `The ${A}-year spot rate is ${RA}% per annum and the ${B}-year spot rate is ${RB}% per annum (effective annual). What is the implied forward rate from year ${A} to year ${B}, in % per annum?`,
      givens: { kind, A, B, RA, RB }, answer: R4(F), unit: '%', tolerance: { abs: 0.005 },
      steps: [step(`(1 + R_B)^${B}`, gB, '', { abs: 0.0001 }), step(`(1 + R_A)^${A}`, gA, '', { abs: 0.0001 }), step('F_AB', F, '%', { abs: 0.005 })],
      solution: [`(1 + R_B)^B = (1 + R_A)^A (1 + F_AB)^(B − A) ⇒ (1 + F)^${B - A} = ${s6(gB)}/${s6(gA)}`, `F = (${s6(gB / gA)})^(1/${B - A}) − 1 = ${f4(F)}% per annum`],
      keystrokes: [`${s6(1 + RB / 100)} y^x ${B} ÷ ${s6(1 + RA / 100)} y^x ${A} = y^x ${B - A} 1/x = − 1 = × 100`],
      errors: [err('rate-difference', 'Subtracted the two rates', RB - RA, 'Solve the roll-over equation for F.'), err('spot-for-forward', 'Reported the longer spot rate', RB, 'The forward rate covers only the later years.')] }; } },

  // ================================================================ Chapter 7: bonds
  bond_quote_cost: { concept: 'c07-bond-markets', difficulty: 1, make(r) {
    const F = pick(r, [10000, 25000, 50000, 100000, 250000, 1000000]), c = rs(r, 2, 6, 0.25), yrs = ri(r, 2, 25); const ask = R3(rs(r, 90, 110, 0.005)), bid = R3(ask - rs(r, 0.02, 0.3, 0.005));
    const cost = ask / 100 * F, proc = bid / 100 * F, loss = cost - proc;
    return { stem: `A dealer quotes a Government of Canada ${c}% bond with ${yrs} years to run at bid ${bid.toFixed(3)} and ask ${ask.toFixed(3)} (clean prices per $100 of face value). You buy ${money0(F)} of the bond and immediately sell it back to the same dealer. Ignoring accrued interest, how much do you lose on the round trip, in dollars?`,
      givens: { F, bid, ask }, answer: R2(loss), unit: '$', tolerance: tol$,
      steps: [step('Cost at the ask = ask/100 × face', cost), step('Proceeds at the bid = bid/100 × face', proc), step('Loss = cost − proceeds', loss)],
      solution: [`You buy at the dealer's ask: ${ask.toFixed(3)}/100 × ${money0(F)} = ${money(cost)}`, `You sell at the dealer's bid: ${bid.toFixed(3)}/100 × ${money0(F)} = ${money(proc)}`, `Loss = (ask − bid)/100 × face = ${money(loss)}, the dealer's spread`],
      keystrokes: [`${ask.toFixed(3)} − ${bid.toFixed(3)} = ÷ 100 × ${F} =`],
      errors: [err('spread-per-100', 'Reported the spread per $100 of face', ask - bid, 'Quotes are per $100 of face: scale by face/100.'), err('cost-not-loss', 'Reported the purchase cost', cost, 'The round trip loses only the gap between ask and bid.'), err('quote-not-percent', 'Multiplied the spread by the whole face value', (ask - bid) * F, 'A quote is a percentage of face, so divide by 100.')] }; } },
  bond_coupon_cash: { concept: 'c07-bond-terminology', difficulty: 1, make(r) {
    const F = pick(r, [10000, 50000, 100000, 1000000, 5000000]), c = rs(r, 2, 9, 0.25), n = ri(r, 2, 15); const pmt = c / 200 * F, N = 2 * n, tot = N * pmt + F;
    return { stem: `You buy ${money0(F)} of ${aN(c)}% ${firm(r)} bond with semi-annual coupons exactly ${n} years before it matures (a coupon has just been paid). How much cash in total, coupons plus face value, will you receive if you hold it to maturity, in dollars?`,
      givens: { F, c, n }, answer: R2(tot), unit: '$', tolerance: tolM(tot),
      steps: [step('PMT = coupon rate/2 × FV', pmt), step('Coupons left N = 2 × years', N, '', { abs: 0.5 }), step('Total = N × PMT + FV', tot)],
      solution: [`Bond quantity is face value, so FV = ${money0(F)}; PMT = ${c}%/2 × ${money0(F)} = ${money(pmt)} every six months`, `N = 2 × ${n} = ${N} coupons; total = ${N} × ${money(pmt)} + ${money0(F)} = ${money(tot)}`, 'This sum is also the bond\'s price at a 0% yield, where its price-yield curve meets the price axis.'],
      keystrokes: [`${s6(c / 200)} × ${F} = × ${N} + ${F} =`],
      errors: [err('coupon-not-halved', 'Paid the annual coupon every six months', N * c / 100 * F + F, 'The coupon rate is per annum: each semi-annual coupon is half of it.'), err('n-not-doubled', 'Counted years instead of coupons', n * pmt + F, `There are two coupons a year: N = 2 × ${n}.`), err('forgot-face', 'Left out the face value', N * pmt, 'The face value is repaid at maturity with the last coupon.')] }; } },
  bond_zero_price: { concept: 'c07-zero-coupon', difficulty: 1, make(r) {
    const F = pick(r, [100, 1000, 10000, 100000]), y = rs(r, 4, 7.5, 0.05), n = ri(r, 15, 30); const R = y / 200, N = 2 * n, g = Math.pow(1 + R, N), B = F / g;
    return { stem: `${aN(n, 1)}-year Government of Canada strip (a zero-coupon bond) with face value ${money0(F)} is priced to yield ${y}% per annum (APR with semi-annual compounding). What is its price, in dollars?`,
      givens: { F, y, n }, answer: R2(B), unit: '$', tolerance: tolM(B),
      steps: [step('R per six months = APR/2', R * 100, '%', tolR), step('Growth factor (1 + R)^N', g, '', { abs: 0.0005 }), step('B = FV/(1 + R)^N', B)],
      solution: [`R = ${y}%/2 = ${s6(y / 2)}% per six months; N = 2 × ${n} = ${N}`, `B = FV/(1 + R)^N = ${F}/${s6(1 + R)}^${N} = ${F}/${s6(g)} = ${money(B)}`],
      keystrokes: [`${s6(1 + R)} y^x ${N} = 1/x × ${F} =`, `N = ${N}, I/Y = ${s6(y / 2)}, PMT = 0, FV = ${F} → CPT PV`],
      errors: [err('annual-compounding', 'Compounded annually at the APR', F / Math.pow(1 + y / 100, n), 'Bond yields are APRs with semi-annual compounding: R = APR/2 and N = 2 × years.'), err('n-not-doubled', 'Halved the rate but kept N in years', F / Math.pow(1 + R, n), `With six-month periods N = 2 × ${n} = ${N}.`), err('simple-not-compound', 'Discounted with simple interest', F / (1 + y / 100 * n), 'Discounting compounds: divide by (1 + R)^N.')] }; } },
  bond_zero_yield: { concept: 'c07-zero-coupon', difficulty: 2, make(r) {
    const n = ri(r, 1, 30), yt = rs(r, 3, 8, 0.05); const N = 2 * n, B = R3(100 / Math.pow(1 + yt / 200, N)); const ratio = 100 / B, R = Math.pow(ratio, 1 / N) - 1, apr = 200 * R;
    return { stem: `A Government of Canada zero-coupon bond maturing in exactly ${n} year${n > 1 ? 's' : ''} trades at ${B.toFixed(3)} per $100 of face value. What is its yield, as an APR with semi-annual compounding, in % per annum?`,
      givens: { B, n }, answer: R2(apr), unit: '%', tolerance: tolPct,
      steps: [step('FV/B', ratio, '', { abs: 0.0005 }), step('R per six months = (FV/B)^(1/N) − 1', R * 100, '%', tolR), step('APR = 2 × R', apr, '%')],
      solution: [`B = FV/(1 + R)^N ⇒ R = (FV/B)^(1/N) − 1 = (100/${B.toFixed(3)})^(1/${N}) − 1 = ${f4(R * 100)}% per six months`, `APR = 2 × R = ${f4(apr)}% per annum (as an EAR: ${f4((Math.pow(1 + R, 2) - 1) * 100)}%)`],
      keystrokes: [`100 ÷ ${B.toFixed(3)} = y^x ${N} 1/x = − 1 = × 200`, `N = ${N}, PV = −${B.toFixed(3)}, PMT = 0, FV = 100 → CPT I/Y; × 2`],
      errors: [err('annual-compounding', 'Solved with annual periods (gives the EAR)', (Math.pow(ratio, 1 / n) - 1) * 100, 'Bond yields are quoted as APRs with semi-annual compounding: N = 2 × years, then double R.'), err('periodic-not-annual', 'Reported the six-month rate', R * 100, 'Annualize: the APR is 2 × R.'), ...(n > 1 ? [err('simple-not-compound', 'Spread the total gain evenly over the years', (ratio - 1) / n * 100, 'Yields compound: take the N-th root.')] : [])] }; } },
  bond_price_semi: { concept: 'c07-bond-pricing', difficulty: 2, make(r) {
    const F = pick(r, [100, 100, 1000, 10000, 100000]), c = rs(r, 2, 9, 0.25); const d = rs(r, 0.5, 3, 0.25) * sgn(r); const y = R2(c + d < 1.5 ? c + Math.abs(d) : c + d); const n = ri(r, 2, 25);
    const pmt = c / 200 * F, R = y / 200, N = 2 * n, pvC = ann(pmt, R, N), pvF = F / Math.pow(1 + R, N), B = pvC + pvF;
    return { stem: `${firm(r)} has ${aN(c)}% bond with semi-annual coupons and exactly ${n} years to maturity. Similar bonds are yielding ${y}% per annum (APR). How much should you pay ${F === 100 ? 'per $100 of face value' : `for ${money0(F)} of face value`}, in dollars?`,
      givens: { F, c, y, n }, answer: R2(B), unit: '$', tolerance: tolM(B),
      steps: [step('PMT = coupon rate/2 × FV', pmt), step('PV of coupons PMT/R × [1 − 1/(1 + R)^N]', pvC), step('PV of face FV/(1 + R)^N', pvF), step('B = PV of coupons + PV of face', B)],
      solution: [`FV = ${money0(F)}, PMT = ${c}%/2 × ${money0(F)} = ${money(pmt)}, N = 2 × ${n} = ${N}, R = ${y}%/2 = ${s6(y / 2)}%`, `B = ${s6(pmt)}/${s6(R)} × [1 − 1/${s6(1 + R)}^${N}] + ${F}/${s6(1 + R)}^${N} = ${money(pvC)} + ${money(pvF)} = ${money(B)}`, y < c ? 'Yield below the coupon rate: a premium bond.' : 'Yield above the coupon rate: a discount bond.'],
      keystrokes: [`N = ${N}, I/Y = ${s6(y / 2)}, PMT = ${s6(pmt)}, FV = ${F} → CPT PV`],
      errors: [err('coupon-not-halved', 'Used the annual coupon each period', bondP(c / 100 * F, F, R, N), 'Semi-annual coupons: PMT = coupon rate/2 × FV.'), err('n-not-doubled', 'Used N = years with the six-month rate', bondP(pmt, F, R, n), `N counts coupons: 2 × ${n} = ${N}.`), err('dropped-face', 'Left out the face value', pvC, 'Add the PV of the face value repaid at maturity.'), err('discounted-at-coupon', 'Discounted at the coupon rate', F, 'Discount at the market yield; the coupon rate only sets PMT.')] }; } },
  bond_price_annual: { concept: 'c07-bond-pricing', difficulty: 1, make(r) {
    const c = rs(r, 3, 10, 0.25); const d = rs(r, 1, 4, 0.25) * sgn(r); const y = R2(c + d < 2 ? c + Math.abs(d) : c + d); const n = ri(r, 3, 20); const pmt = c * 10, pvC = ann(pmt, y / 100, n), pvF = 1000 / Math.pow(1 + y / 100, n), B = pvC + pvF;
    return { stem: `${aFirm(r, 1)} Eurobond pays ${aN(c)}% coupon once a year, has a face value of $1,000 and matures in ${n} years. If its yield to maturity is ${y}% per annum, what is its price, in dollars?`,
      givens: { c, y, n }, answer: R2(B), unit: '$', tolerance: tolM(B),
      steps: [step('Annual coupon PMT', pmt), step('PV of coupons', pvC), step('PV of face', pvF), step('Price B', B)],
      solution: [`Annual coupons: PMT = ${c}% × 1000 = ${money(pmt)}, R = ${y}%, N = ${n}`, `B = ${pmt}/${s6(y / 100)} × [1 − 1/${s6(1 + y / 100)}^${n}] + 1000/${s6(1 + y / 100)}^${n} = ${money(pvC)} + ${money(pvF)} = ${money(B)}`],
      keystrokes: [`N = ${n}, I/Y = ${y}, PMT = ${pmt}, FV = 1000 → CPT PV`],
      errors: [err('dropped-face', 'Left out the face value', pvC, 'Add the PV of the $1,000 repaid at maturity.'), err('face-not-discounted', 'Added the face value without discounting', pvC + 1000, `The face value arrives in ${n} years: discount it.`), err('discounted-at-coupon', 'Discounted at the coupon rate', 1000, 'Discounting at the coupon rate always gives par; use the yield.')] }; } },
  bond_price_ear: { concept: 'c07-discount-rate', difficulty: 3, multistep: true, make(r) {
    const F = pick(r, [1e6, 2e6, 5e6, 10e6, 20e6]), c = rs(r, 2, 5, 0.5), EAR = rs(r, 7.5, 12, 0.25), n = ri(r, 6, 20); const R = Math.sqrt(1 + EAR / 100) - 1, pmt = c / 200 * F, N = 2 * n, B = bondP(pmt, F, R, N);
    return { stem: `How much would you pay for ${money0(F)} of a ${c}% APR semi-annual ${firm(r)} bond which has ${n} years to run, if your discount rate for this issue is ${EAR}% per annum effective? Answer in dollars.`,
      givens: { F, c, EAR, n }, answer: R2(B), unit: '$', tolerance: tolBig(B),
      steps: [step('R per six months = (1 + EAR)^(1/2) − 1', R * 100, '%', tolR), step('PMT = coupon rate/2 × FV', pmt), step('N = 2 × years', N, '', { abs: 0.5 }), step('B = PMT/R × [1 − 1/(1 + R)^N] + FV/(1 + R)^N', B)],
      solution: [`The discount rate is an EAR, so R = (1 + ${s6(EAR / 100)})^(1/2) − 1 = ${f4(R * 100)}% per six months (not EAR/2)`, `PMT = ${c}%/2 × ${money0(F)} = ${money(pmt)}, N = ${N}`, `B = ${s6(pmt)}/${s6(R)} × [1 − 1/${s6(1 + R)}^${N}] + ${F}/${s6(1 + R)}^${N} = ${money(B)}`],
      keystrokes: [`${s6(1 + EAR / 100)} √ − 1 = × 100 (I/Y); N = ${N}, PMT = ${pmt}, FV = ${F} → CPT PV`],
      errors: [err('halved-ear', 'Halved the EAR', bondP(pmt, F, EAR / 200, N), 'Only an APR with semi-annual compounding is halved; an EAR needs a square root.'), err('annual-not-periodic', 'Used the EAR as the six-month rate', bondP(pmt, F, EAR / 100, N), 'R must be the rate per coupon period.'), err('discounted-at-coupon', 'Discounted at the coupon rate', F, 'The coupon rate sets PMT; the discount rate sets R.')] }; } },
  bond_ytm: { concept: 'c07-ytm', difficulty: 3, make(r) {
    const c = rs(r, 2, 9, 0.25); const d = rs(r, 0.75, 3, 0.25) * sgn(r); const yt = c + d < 1.5 ? c + Math.abs(d) : c + d; const n = ri(r, 3, 30), N = 2 * n; const B = R3(bondP(c / 2, 100, yt / 200, N)); const kind = pick(r, ['APR', 'EAR']);
    const R = bisect(x => bondP(c / 2, 100, x, N) - B, 1e-6, 0.5), apr = 200 * R, ear = (Math.pow(1 + R, 2) - 1) * 100, ans = kind === 'APR' ? apr : ear;
    return { stem: `${aFirm(r, 1)} ${c}% bond with semi-annual coupons and ${n} years to maturity trades at ${B.toFixed(3)} per $100 of face value. What is its yield to maturity ${kind === 'APR' ? 'as an APR with semi-annual compounding' : 'as an effective annual rate (EAR)'}, in % per annum?`,
      givens: { c, n, B, kind }, answer: R2(ans), unit: '%', tolerance: { abs: 0.02 },
      steps: [step('R per six months (solve B = PMT/R × [1 − 1/(1 + R)^N] + FV/(1 + R)^N)', R * 100, '%', { abs: 0.002 }), step('YTM as an APR = 2 × R', apr, '%', { abs: 0.02 }), ...(kind === 'EAR' ? [step('EAR = (1 + R)^2 − 1', ear, '%', { abs: 0.02 })] : [])],
      solution: [`${B.toFixed(3)} = ${s6(c / 2)}/R × [1 − 1/(1 + R)^${N}] + 100/(1 + R)^${N}; by trial and error R = ${f4(R * 100)}% per six months`, kind === 'APR' ? `YTM = 2 × R = ${f4(apr)}% per annum (APR); ${B < 100 ? 'a discount bond, so the yield is above the coupon rate' : 'a premium bond, so the yield is below the coupon rate'}` : `EAR = (1 + R)^2 − 1 = ${f4(ear)}% per annum (the APR would be ${f4(apr)}%)`],
      keystrokes: [`N = ${N}, PV = −${B.toFixed(3)}, PMT = ${s6(c / 2)}, FV = 100 → CPT I/Y (per six months)`, kind === 'APR' ? '× 2 =' : `÷ 100 + 1 = x² − 1 = × 100`],
      errors: [err('periodic-not-annual', 'Reported the six-month rate', R * 100, 'Annualize R.'), err('coupon-as-yield', 'Reported the coupon rate', c, 'The coupon rate is fixed; the yield comes from the price.'), err('coupon-over-price', 'Annual coupon divided by price', c / B * 100, 'That ignores the gain or loss as the price is pulled to par.'), kind === 'APR' ? err('ear-for-apr', 'Reported the EAR', ear, 'An APR doubles R; it does not compound it.') : err('apr-for-ear', 'Reported the APR', apr, 'An EAR compounds R: (1 + R)^2 − 1.')] }; } },
  bond_coupon_to_par: { concept: 'c07-premium-par-discount', difficulty: 2, make(r) {
    const kind = pick(r, ['EAR', 'APR']), y = rs(r, 5, 10, 0.05), F = pick(r, [50, 100, 250, 500]), n = pick(r, [5, 10, 20, 30]); const R = kind === 'EAR' ? Math.sqrt(1 + y / 100) - 1 : y / 200, cpn = 200 * R;
    return { stem: `${firm(r)} wants to raise $${F} million by issuing ${n}-year bonds with semi-annual coupons that trade at par when issued. Bonds of similar-risk companies are yielding ${y}% ${kind === 'EAR' ? 'per annum effective (EAR)' : 'per annum (APR with semi-annual compounding)'}. What coupon rate should it offer, in % per annum?`,
      givens: { kind, y }, answer: R2(cpn), unit: '%', tolerance: tolPct,
      steps: [step('Yield per six months R', R * 100, '%', tolR), step('Coupon rate = 2 × R (an APR, like the coupon)', cpn, '%')],
      solution: [`A bond trades at par when its coupon rate equals its yield, both stated the same way (APR with semi-annual compounding)`, kind === 'EAR' ? `R = (1 + ${s6(y / 100)})^(1/2) − 1 = ${f4(R * 100)}%, so the coupon = 2 × R = ${f4(cpn)}% per annum` : `The yield is already an APR: coupon = ${y}% (R = ${s6(y / 2)}% per six months)`],
      keystrokes: [kind === 'EAR' ? `${s6(1 + y / 100)} √ − 1 = × 200` : `${y} (no conversion)`],
      errors: kind === 'EAR' ? [err('ear-for-apr', 'Set the coupon equal to the EAR', y, 'Coupon rates are APRs: convert the EAR first.'), err('converted-wrong-way', 'Compounded instead of converting down', (Math.pow(1 + y / 200, 2) - 1) * 100, 'From EAR to APR take the square root.')]
        : [err('converted-needlessly', 'Treated the APR as an EAR', 200 * (Math.sqrt(1 + y / 100) - 1), 'The quote is already an APR with semi-annual compounding.'), err('ear-of-yield', 'Quoted the EAR of the yield', (Math.pow(1 + y / 200, 2) - 1) * 100, 'Coupon and yield must be stated the same way (APR).')] }; } },
  bond_accrued_interest: { concept: 'c07-accrued-interest', difficulty: 1, make(r) {
    const F = pick(r, [10000, 50000, 100000, 250000, 1000000]), c = rs(r, 2, 9, 0.25), m = pick(r, [1, 2, 4, 5]); const pmt = c / 200 * F, frac = m / 6, ai = frac * pmt;
    return { stem: `Suppose you are buying ${money0(F)} of ${aN(c)}% bond with semi-annual coupons today, and you are ${m} month${m > 1 ? 's' : ''} into the current six-month coupon period (30/360 day count). How much interest has accrued, in dollars?`,
      givens: { F, c, m }, answer: R2(ai), unit: '$', tolerance: tolM(ai),
      steps: [step('PMT = coupon rate/2 × FV', pmt), step('Fraction of the period elapsed', frac, '', { abs: 0.0005 }), step('Accrued interest = fraction × PMT', ai)],
      solution: [`PMT = ${c}%/2 × ${money0(F)} = ${money(pmt)}`, `AI = (${m} × 30)/(6 × 30) × ${money(pmt)} = ${money(ai)}, owed to the seller on top of the clean price`],
      keystrokes: [`${s6(c / 200)} × ${F} × ${m} ÷ 6 =`],
      errors: [err('months-remaining', 'Used the months still to run', (6 - m) / 6 * pmt, 'Accrued interest is for the time already elapsed since the last coupon.'), err('annual-coupon', 'Used the annual coupon', frac * c / 100 * F, 'The coupon for a six-month period is half the annual coupon.'), err('fraction-of-year', 'Took the months as a fraction of a year', m / 12 * pmt, 'The fraction is of the six-month coupon period.')] }; } },
  bond_dirty_price: { concept: 'c07-accrued-interest', difficulty: 2, make(r) {
    const L = ri(r, 0, 5), m = pick(r, [2, 4, 5]), c = rs(r, 4, 9, 0.25), clean = rs(r, 90, 110, 0.05), F = pick(r, [100, 10000, 100000, 1000000]), yM = 2027 + ri(r, 1, 12);
    const pmt = c / 2, ai = m / 6 * pmt, dirty = clean + ai, inv = dirty / 100 * F;
    return { stem: `Today is 1 ${MON[L + m]} 2026 and you are buying ${F === 100 ? aN(c) : money0(F) + ' of ' + aN(c)}% ${firm(r)} bond maturing on 1 ${MON[L + 6]} ${yM}, with coupons paid on 1 ${MON[L]} and 1 ${MON[L + 6]} each year. The clean price is quoted at ${clean} per $100 of face value and the bond uses the 30/360 convention. How much will you pay${F === 100 ? ' per $100 of face value' : ''}, in dollars?`,
      givens: { m, c, clean, F }, answer: R2(inv), unit: '$', tolerance: tolM(inv),
      steps: [step('PMT per $100 = coupon rate/2 × 100', pmt), step('Accrued interest per $100 = months elapsed/6 × PMT', ai), step('Dirty price per $100 = clean + accrued', dirty), ...(F === 100 ? [] : [step('Invoice = dirty/100 × face', inv)])],
      solution: [`The last coupon was on 1 ${MON[L]} 2026, so ${m} of the 6 months have elapsed; PMT = ${c}%/2 × 100 = ${s6(pmt)}`, `AI = (${m} × 30)/(6 × 30) × ${s6(pmt)} = ${s6(ai)}; dirty = ${clean} + ${s6(ai)} = ${s6(dirty)} per $100`, ...(F === 100 ? [] : [`Invoice = ${s6(dirty)}/100 × ${money0(F)} = ${money(inv)}`])],
      keystrokes: [`${c} ÷ 2 × ${m} ÷ 6 + ${clean} = ÷ 100 × ${F} =`],
      errors: [err('subtracted-ai', 'Subtracted the accrued interest', (clean - ai) / 100 * F, 'The buyer pays the seller for the interest already earned: dirty = clean + AI.'), err('months-remaining', 'Used the months to the next coupon', (clean + (6 - m) / 6 * pmt) / 100 * F, 'Count the months elapsed since the last coupon.'), err('annual-coupon', 'Accrued the annual coupon', (clean + m / 6 * c) / 100 * F, 'The six-month coupon is half the annual rate.'), err('fraction-of-year', 'Took the months as a fraction of a year', (clean + m / 12 * pmt) / 100 * F, 'The fraction is of the six-month coupon period.')] }; } },
  bond_rate_shock: { concept: 'c07-interest-rate-risk', difficulty: 2, multistep: true, make(r) {
    const c = rs(r, 2, 9, 0.25), y0 = rs(r, 2, 9, 0.25), n = ri(r, 2, 30); let dbp = pick(r, [-200, -150, -100, -50, 50, 100, 150, 200]); if (y0 + dbp / 100 < 0.5) dbp = -dbp; const y1 = R2(y0 + dbp / 100), N = 2 * n;
    const B0 = bondP(c / 2, 100, y0 / 200, N), B1 = bondP(c / 2, 100, y1 / 200, N), ch = (B1 / B0 - 1) * 100; const dollar = B1 - B0, lim = Math.abs(R2(ch)) * 0.004 + 0.05;
    return { stem: `${aN(c, 1)}% ${firm(r)} bond with semi-annual coupons has ${n} years to maturity and yields ${y0}% per annum (APR). If its yield ${dbp > 0 ? 'rises' : 'falls'} by ${Math.abs(dbp)} basis points, by what percentage does its price change, in % (negative for a fall)?`,
      givens: { c, y0, y1, n }, answer: R2(ch), unit: '%', tolerance: tolPct,
      steps: [step(`Price per $100 at ${y0}%`, B0), step(`Price per $100 at ${y1}%`, B1), step('% change = B_new/B_old − 1', ch, '%')],
      solution: [`B at ${y0}%: R = ${s6(y0 / 2)}%, N = ${N}, PMT = ${s6(c / 2)} ⇒ ${money(B0)}; at ${y1}%: ${money(B1)}`, `% change = ${R2(B1)}/${R2(B0)} − 1 = ${R2(ch)}% (yields ${dbp > 0 ? 'up, price down' : 'down, price up'}; longer bonds move more)`],
      keystrokes: [`N = ${N}, PMT = ${s6(c / 2)}, FV = 100, I/Y = ${s6(y0 / 2)} → CPT PV; I/Y = ${s6(y1 / 2)} → CPT PV; new ÷ old − 1 × 100`],
      errors: [err('sign-flipped', 'Got the direction wrong', -ch, 'Prices move in the opposite direction to yields.'), err('n-not-doubled', 'Used N = years with six-month rates', (bondP(c / 2, 100, y1 / 200, n) / bondP(c / 2, 100, y0 / 200, n) - 1) * 100, `N counts coupons: ${N}.`), ...(Math.abs(dollar - ch) > lim ? [err('dollar-not-percent', 'Reported the dollar change per $100', dollar, 'Divide the change by the original price.')] : [])] }; } },
  bond_macaulay: { concept: 'c07-macaulay-duration', difficulty: 3, multistep: true, make(r) {
    const F = pick(r, [1000, 10000, 100000]), c = rs(r, 4, 10, 0.5), y = rs(r, 4, 9, 0.25), N = ri(r, 3, 6); const R = y / 200, pmt = c / 200 * F;
    const pvs = []; for (let i = 1; i <= N; i++) pvs.push((pmt + (i === N ? F : 0)) / Math.pow(1 + R, i)); const B = pvs.reduce((s, x) => s + x, 0), W = pvs.reduce((s, x, i) => s + (i + 1) / 2 * x, 0), D = W / B;
    return { stem: `${person(r)} holds ${money0(F)} face value of ${aN(c)}% ${firm(r)} bond with semi-annual coupons and exactly ${N / 2} years left to maturity. If its yield to maturity is ${y}% per annum (APR with semi-annual compounding), what is its Macaulay duration, in years?`,
      givens: { F, c, y, N }, answer: R2(D), unit: 'years', tolerance: { abs: 0.01 },
      steps: [step('Bond value B = Σ PV of payments', B), step('Σ (years to payment × PV of payment)', W), step('D = Σ (t × PV)/Σ PV', D, 'years', { abs: 0.01 })],
      solution: [`R = ${s6(y / 2)}% per six months, PMT = ${money(pmt)}; PVs: ${pvs.map(p => R2(p)).join(', ')}; B = ${money(B)}`, `Σ t × PV = ${pvs.map((p, i) => `${(i + 1) / 2} × ${R2(p)}`).join(' + ')} = ${R2(W)}`, `D = ${R2(W)}/${R2(B)} = ${f4(D)} years, a bit less than the ${N / 2}-year maturity because the coupons arrive earlier`],
      keystrokes: [`each PV: CF ÷ ${s6(1 + R)} y^x i; D = Σ (i ÷ 2 × PV) ÷ Σ PV`],
      errors: [err('periods-not-years', 'Left the duration in six-month periods', 2 * D, 'Divide the period numbers by 2 to get years.'), err('maturity-as-duration', 'Gave the maturity', N / 2, 'Only a zero has duration equal to maturity.'), err('modified-for-macaulay', 'Divided by (1 + y/2)', D / (1 + R), 'That is modified duration; Macaulay duration is the PV-weighted time.')] }; } },
  bond_modified_duration: { concept: 'c07-modified-duration', difficulty: 2, make(r) {
    const V = pick(r, [5, 10, 20, 50, 100, 250]), D = rs(r, 1.5, 14, 0.05), y = rs(r, 2, 9, 0.25), dbp = pick(r, [-75, -50, -25, -10, 10, 25, 50, 75]); const B = V * 1e6, Ds = D / (1 + y / 200), dB = -Ds * B * dbp / 10000;
    return { stem: `A pension fund holds a ${money0(B)} bond portfolio with a Macaulay duration of ${D} years; the portfolio yields ${y}% per annum (APR with semi-annual compounding). Using modified duration, by approximately how much does the portfolio's value change if yields ${dbp > 0 ? 'rise' : 'fall'} by ${Math.abs(dbp)} basis points, in dollars (negative for a loss)?`,
      givens: { B, D, y, dbp }, answer: R2(dB), unit: '$', tolerance: tolBig(dB),
      steps: [step('D* = D/(1 + y/2)', Ds, '', { abs: 0.0005 }), step('ΔB ≈ −D* × B × Δy', dB)],
      solution: [`D* = D/(1 + y/2) = ${D}/${s6(1 + y / 200)} = ${s6(Ds)}`, `ΔB ≈ −D* × B × Δy = −${s6(Ds)} × ${money0(B)} × ${s6(dbp / 10000)} = ${money(dB)}`],
      keystrokes: [`${D} ÷ ${s6(1 + y / 200)} × ${B} × ${s6(dbp / 10000)} = ±`],
      errors: [err('macaulay-in-delta-b', 'Used Macaulay duration directly', -D * B * dbp / 10000, 'Convert to modified duration first: D* = D/(1 + y/2).'), err('bp-as-percent', 'Entered the basis points as percent', dB * 100, `${Math.abs(dbp)} bp = ${s6(Math.abs(dbp) / 10000)} in decimals.`), err('divided-by-1-plus-y', 'Divided by (1 + y)', -D / (1 + y / 100) * B * dbp / 10000, 'y is the APR; the six-month rate is y/2.'), err('sign-flipped', 'Dropped the minus sign', -dB, 'Yields up means value down.')] }; } },
  bond_duration_estimate: { concept: 'c07-modified-duration', difficulty: 1, make(r) {
    const V = pick(r, [2, 5, 10, 20, 40, 100]), Ds = rs(r, 0.5, 15, 0.01), dbp = pick(r, [-50, -25, -15, -10, -5, 5, 10, 15, 25, 50]); const B = V * 1e6, dy = dbp / 10000, ch = -Ds * dy * 100, dB = -Ds * B * dy;
    return { stem: `Your bond portfolio is worth ${money0(B)} and has a duration of ${Ds}. If interest rates unexpectedly ${dbp > 0 ? 'rise' : 'fall'} by ${Math.abs(dbp)} basis points, what is the expected change in the portfolio's value, in dollars (negative for a loss)?`,
      givens: { B, Ds, dbp }, answer: R2(dB), unit: '$', tolerance: tolBig(dB),
      steps: [step('Δy in decimals', dy, '', { abs: 0.00001 }), step('% change ≈ −D* × Δy', ch, '%', tolR), step('ΔB ≈ −D* × B × Δy', dB)],
      solution: [`"Duration" means modified duration; ${Math.abs(dbp)} bp = ${s6(Math.abs(dy))}`, `ΔB ≈ −D* × B × Δy = −${Ds} × ${money0(B)} × ${s6(dy)} = ${money(dB)}`],
      keystrokes: [`${Ds} × ${B} × ${s6(dy)} = ±`],
      errors: [err('bp-as-percent', 'Entered the basis points as percent', dB * 100, '1 bp = 0.01% = 0.0001.'), err('sign-flipped', 'Dropped the minus sign', -dB, 'Rates up means value down.')] }; } },
};

// Safety net: a draw whose error-library value happens to land on the answer is redrawn (deterministic for a seed).
function lim(q) { const t = q.tolerance || {}; return Math.max(t.abs || 0, (t.rel || 0) * Math.abs(q.answer), Math.abs(q.answer) * 0.004 + 0.005); }
function clean(q) { return Number.isFinite(q.answer) && q.errors.length >= 2 && q.errors.every(e => Number.isFinite(e.value) && Math.abs(e.value - q.answer) > lim(q) + 1e-9); }
function dedupe(q) { const seen = []; q.errors = q.errors.filter(e => { if (seen.some(v => Math.abs(v - e.value) < 1e-6)) return false; seen.push(e.value); return true; }); return q; }
for (const g of Object.values(PART1)) { const build = g.make; g.make = r => { let q; for (let i = 0; i < 40; i++) { q = dedupe(build(r)); if (clean(q)) return q; } return q; }; }
