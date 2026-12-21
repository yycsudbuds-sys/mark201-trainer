"""FIN 201 Final, part 1 (chapters 1, 5, 6, 7): independent Python solvers and official-answer fixtures.

Imported by tools/verify_fin201f.py. SOLVERS maps every generator in app/courses/fin201f/gen_part1.js to a function
givens -> (answer, [step values]); the maths here is written separately from the JS on purpose: annuities and bond
prices are explicit sums of discounted cash flows, loan balances come from running the amortization schedule, rates
convert through exp/log1p, and yields/IRRs use an Illinois (false-position) root finder rather than bisection.
FIXTURES() reproduces the professor's published numbers (practice paper, lectures 02A/02B/02C/03, the revision
seminar, the handwritten notes) from their stated inputs.
"""
import math


# ---------------------------------------------------------------- helpers (independent of the JS)
def disc(r, t):
    return math.exp(-t * math.log1p(r))


def grow(r, t):
    return math.exp(t * math.log1p(r))


def annuity_pv(pmt, r, n, first=1):
    """PV at time 0 of n level payments, the first at time `first`, by explicit summation."""
    return sum(pmt * disc(r, t) for t in range(first, first + n))


def annuity_fv(pmt, r, n):
    return sum(pmt * grow(r, n - t) for t in range(1, n + 1))


def level_payment(principal, r, n):
    return principal / annuity_pv(1.0, r, n)


def balance_after(principal, r, pmt, k):
    """Run the amortization schedule k payments forward."""
    b = principal
    for _ in range(k):
        b = b + b * r - pmt
    return b


def bond_price(pmt, fv, r, n):
    return annuity_pv(pmt, r, n) + fv * disc(r, n)


def eff_from_periodic(r, m):
    return math.expm1(m * math.log1p(r))


def periodic_from_eff(e, m):
    return math.expm1(math.log1p(e) / m)


def cdn_monthly(apr_pct):
    """Canadian mortgage: APR compounded semi-annually -> effective monthly rate."""
    return periodic_from_eff(eff_from_periodic(apr_pct / 200.0, 2), 12)


def illinois(f, a, b, tol=1e-13, it=500):
    fa, fb = f(a), f(b)
    if fa * fb > 0:
        raise ValueError("root not bracketed")
    side = 0
    for _ in range(it):
        c = (a * fb - b * fa) / (fb - fa)
        fc = f(c)
        if abs(fc) < tol or abs(b - a) < tol:
            return c
        if fc * fb > 0:
            b, fb = c, fc
            if side == -1:
                fa /= 2
            side = -1
        else:
            a, fa = c, fc
            if side == 1:
                fb /= 2
            side = 1
    return c


# ---------------------------------------------------------------- chapter 1
def s_arbitrage_profit(g):
    hi, lo = max(g["pA"], g["pB"]), min(g["pA"], g["pB"])
    gross = (hi - lo) * g["units"]
    net = gross - 2 * g["fee"]
    return net, [hi - lo, gross, net]


def s_arbitrage_bid_ask(g):
    low_ask = min(g["aAsk"], g["bAsk"])
    high_bid = max(g["aBid"], g["bBid"])
    per = high_bid - low_ask
    return per * g["U"], [low_ask, high_bid, per, per * g["U"]]


def s_book_equity(g):
    ta = g["CA"] + g["NFA"]
    tl = g["CL"] + g["LTD"]
    return ta - tl, [ta, tl, ta - tl]


def s_net_income(g):
    ebit = g["S"] - g["C"] - g["D"]
    ti = ebit - g["I"]
    tax = ti * g["T"] / 100
    ni = ti - tax
    return ni - g["Div"], [ebit, ti, tax, ni, ni - g["Div"]]


def s_current_quick(g):
    ca = g["cash"] + g["ar"] + g["inv"]
    cl = g["ap"] + g["np"]
    quick = (g["cash"] + g["ar"]) / cl
    return quick, [ca, cl, ca / cl, quick]


def s_cash_cycle(g):
    avg = (g["inv0"] + g["inv1"]) / 2
    inv_days = 365 * avg / g["cogs"]
    ar_days = 365 * g["AR"] / g["sales"]
    ap_days = 365 * g["AP"] / g["cogs"]
    ccc = inv_days + ar_days - ap_days
    return ccc, [g["cogs"] / avg, inv_days, ar_days, ap_days, ccc]


def s_profit_margins(g):
    gp = g["S"] - g["cogs"]
    ebit = gp - g["opex"]
    ni = (ebit - g["I"]) * (100 - g["T"]) / 100
    return 100 * ni / g["S"], [100 * gp / g["S"], 100 * ebit / g["S"], ni, 100 * ni / g["S"]]


def s_interest_cover(g):
    ebitda = g["S"] - g["cash"]
    ebit = ebitda - g["D"]
    cover = (ebit if g["ver"] == "EBIT" else ebitda) / g["I"]
    return cover, [ebitda, ebit, cover]


# ---------------------------------------------------------------- chapter 5
def s_future_value(g):
    f = grow(g["R"] / 100, g["N"])
    return g["PV"] * f, [f, g["PV"] * f]


def s_present_value(g):
    d = disc(g["R"] / 100, g["N"])
    return g["FV"] * d, [d, g["FV"] * d]


def s_solve_rate(g):
    ratio = g["FV"] / g["PV"]
    r = math.expm1(math.log(ratio) / g["N"]) * 100
    return r, [ratio, r]


def s_solve_periods(g):
    ratio = g["FV"] / g["PV"]
    n = math.log(ratio) / math.log1p(g["R"] / 100)
    return n, [ratio, n]


def s_uneven_pv(g):
    r = g["R"] / 100
    pvs = [cf * disc(r, t) for t, cf in enumerate(g["flows"], start=1)]
    return sum(pvs), pvs + [sum(pvs)]


def s_perpetuity_pv(g):
    r = g["R"] / 100
    base = g["PMT"] / r
    if g["due"]:
        pv = g["PMT"] + base
        return pv, [base, pv]
    return base, [base]


def s_perpetuity_rate(g):
    rq = g["Dc"] / g["Pc"]
    return rq * g["Pn"], [rq * 100, rq * g["Pn"]]


def s_growing_perp(g):
    gg, r = g["g"] / 100, g["R"] / 100
    cf1 = g["CF"] if g["kind"] == "next" else g["CF"] * (1 + gg)
    pv = cf1 / (r - gg)
    return pv, ([g["R"] - g["g"], pv] if g["kind"] == "next" else [cf1, pv])


def s_annuity_pv(g):
    r = g["R"] / 100
    af = annuity_pv(1.0, r, g["N"])
    return g["PMT"] * af, [af, g["PMT"] * af]


def s_annuity_due(g):
    r = g["R"] / 100
    ordinary = annuity_pv(g["PMT"], r, g["N"])
    due = annuity_pv(g["PMT"], r, g["N"], first=0)
    return due, [ordinary, due]


def s_deferred(g):
    r, k = g["R"] / 100, g["F"] - 1
    at_k = annuity_pv(g["PMT"], r, g["N"])
    pv = annuity_pv(g["PMT"], r, g["N"], first=g["F"])
    return pv, [at_k, disc(r, k), pv]


def s_growing_annuity(g):
    r, gg, n = g["R"] / 100, g["g"] / 100, g["N"]
    pv = sum(g["CF1"] * grow(gg, t - 1) * disc(r, t) for t in range(1, n + 1))
    return pv, [((1 + gg) / (1 + r)) ** n, pv]


def s_fv_savings(g):
    r, n = g["APR"] / 1200, 12 * g["Y"]
    fv = annuity_fv(g["PMT"], r, n)
    return fv, [r * 100, n, fv]


def s_savings_goal(g):
    r, n = g["APR"] / 1200, 12 * g["Y"]
    fac = annuity_fv(1.0, r, n)
    return g["FVt"] / fac, [r * 100, fac, g["FVt"] / fac]


# ---------------------------------------------------------------- chapter 6
def s_loan_types(g):
    p, r, n = g["P"], g["R"] / 100, g["N"]
    if g["kind"] == "discount":
        fv = p * grow(r, n)
        return fv - p, [fv, fv - p]
    if g["kind"] == "interest-only":
        return p * r * n, [p * r, p * r * n]
    pmt = level_payment(p, r, n)
    return n * pmt - p, [pmt, n * pmt, n * pmt - p]


def s_loan_payment(g):
    r, n = g["APR"] / 1200, 12 * g["Y"]
    pmt = level_payment(g["P"], r, n)
    return pmt, [r * 100, n, pmt]


def s_loan_balloon(g):
    p, n, pmt, fv = g["P"], g["N"], g["PMT"], g["FV"]
    r = illinois(lambda x: annuity_pv(pmt, x, n) + fv * disc(x, n) - p, 1e-7, 0.05)
    ear = eff_from_periodic(r, 12) * 100
    return ear, [r * 100, 1200 * r, ear]


def s_amort_split(g):
    r = g["R"] / 100 if g.get("R") is not None else g["APR"] / 1200
    pmt, p = g["PMT"], g["P"]
    i1 = r * p
    b1 = balance_after(p, r, pmt, 1)
    i2 = r * b1
    return pmt - i2, [i1, pmt - i1, b1, i2, pmt - i2]


def s_interest_first_year(g):
    r, n = g["APR"] / 1200, 12 * g["Y"]
    pmt = level_payment(g["P"], r, n)
    interest = 0.0
    b = g["P"]
    for _ in range(12):
        interest += b * r
        b = b + b * r - pmt
    return interest, [pmt, b, g["P"] - b, interest]


def s_loan_balance(g):
    r, n, k = g["APR"] / 1200, 12 * g["Y"], g["k"]
    pmt = level_payment(g["P"], r, n)
    b = balance_after(g["P"], r, pmt, k)
    return b, [r * 100, pmt, n - k, b]


def s_mortgage_term_balance(g):
    rm, n, k = cdn_monthly(g["APR"]), 12 * g["Y"], 12 * g["T"]
    pmt = level_payment(g["P"], rm, n)
    b = balance_after(g["P"], rm, pmt, k)
    return b, [rm * 100, pmt, n - k, b]


def s_apr_to_ear(g):
    rp = g["APR"] / g["M"]
    ear = eff_from_periodic(rp / 100, g["M"]) * 100
    return ear, [rp, ear]


def s_ear_to_apr(g):
    rp = periodic_from_eff(g["EAR"] / 100, g["M"]) * 100
    return g["M"] * rp, [rp, g["M"] * rp]


def s_periodic_mismatch(g):
    apr, m, mm = g["APR"], g["m"], g["M"]
    ear = eff_from_periodic(apr / 100 / m, m)
    r = periodic_from_eff(ear, mm) * 100
    if m == 1:
        return r, [r]
    return r, [apr / m, ear * 100, r]


def s_mortgage_payment(g):
    h = g["APR"] / 200
    ear = eff_from_periodic(h, 2)
    rm = periodic_from_eff(ear, 12)
    n = 12 * g["Y"]
    pmt = level_payment(g["P"], rm, n)
    return pmt, [ear * 100, rm * 100, n, pmt]


def s_refinance(g):
    r1, r2 = cdn_monthly(g["A1"]), cdn_monthly(g["A2"])
    n, k = 12 * g["Y"], 12 * g["T"]
    p1 = level_payment(g["P"], r1, n)
    b = balance_after(g["P"], r1, p1, k)
    p2 = level_payment(b, r2, n - k)
    return p2, [r1 * 100, p1, b, r2 * 100, p2]


def months_to_pay(b, r, pmt):
    return illinois(lambda n: pmt * (1 - math.exp(-n * math.log1p(r))) / r - b, 1e-6, 5000.0)


def s_transfer_months(g):
    n1 = months_to_pay(g["B"], g["A1"] / 1200, g["PMT"])
    n2 = months_to_pay(g["B"], g["A2"] / 1200, g["PMT"])
    return n1 - n2, [n1, n2, n1 - n2]


def s_real_exact(g):
    if g["dir"] == "real":
        fac = (100 + g["nom"]) / (100 + g["inf"])
        return (fac - 1) * 100, [fac, (fac - 1) * 100]
    fac = (100 + g["real"]) * (100 + g["inf"]) / 10000
    return (fac - 1) * 100, [fac, (fac - 1) * 100]


def s_purchasing_power(g):
    # Units now = U x (deposit growth) / (price growth): no real rate needed.
    dep = grow(g["nom"] / 100, g["N"])
    price = grow(g["inf"] / 100, g["N"])
    u = g["U"] * dep / price
    real = ((100 + g["nom"]) / (100 + g["inf"]) - 1) * 100
    return u, [real, dep / price, u]


def s_real_cf_pv(g):
    nom, inf = g["nom"] / 100, g["inf"] / 100
    real = (1 + nom) / (1 + inf) - 1
    if g["kind"] == "perp":
        x = g["X"]
        fut = x * (1 + inf) / (nom - inf)          # nominal growing perpetuity, an independent route
        return x + fut, [real * 100, fut, x + fut]
    pv = sum(g["X"] * grow(inf, t) * disc(nom, t) for t in range(1, g["N"] + 1))   # nominal flows, nominal rate
    return pv, [real * 100, pv]


def s_spot_pv(g):
    pvs = [cf * disc(r / 100, t) for t, (cf, r) in enumerate(zip(g["cf"], g["Rs"]), start=1)]
    return sum(pvs), pvs + [sum(pvs)]


def s_forward(g):
    if g["kind"] == "mm":
        gb = 1 + g["RB"] / 100 * g["dB"] / 365
        ga = 1 + g["RA"] / 100 * g["dA"] / 365
        f = (gb / ga - 1) * 365 / (g["dB"] - g["dA"]) * 100
        return f, [gb, ga, gb / ga, f]
    gb, ga = grow(g["RB"] / 100, g["B"]), grow(g["RA"] / 100, g["A"])
    f = math.expm1(math.log(gb / ga) / (g["B"] - g["A"])) * 100
    return f, [gb, ga, f]


# ---------------------------------------------------------------- chapter 7
def s_quote_cost(g):
    cost, proc = g["ask"] * g["F"] / 100, g["bid"] * g["F"] / 100
    return cost - proc, [cost, proc, cost - proc]


def s_coupon_cash(g):
    pmt = g["F"] * g["c"] / 200
    n = 2 * g["n"]
    return n * pmt + g["F"], [pmt, n, n * pmt + g["F"]]


def s_zero_price(g):
    r, n = g["y"] / 200, 2 * g["n"]
    return g["F"] * disc(r, n), [r * 100, grow(r, n), g["F"] * disc(r, n)]


def s_zero_yield(g):
    ratio, n = 100 / g["B"], 2 * g["n"]
    r = math.expm1(math.log(ratio) / n)
    return 200 * r, [ratio, r * 100, 200 * r]


def s_price_semi(g):
    pmt, r, n = g["F"] * g["c"] / 200, g["y"] / 200, 2 * g["n"]
    pvc, pvf = annuity_pv(pmt, r, n), g["F"] * disc(r, n)
    return pvc + pvf, [pmt, pvc, pvf, pvc + pvf]


def s_price_annual(g):
    pmt, r, n = 10 * g["c"], g["y"] / 100, g["n"]
    pvc, pvf = annuity_pv(pmt, r, n), 1000 * disc(r, n)
    return pvc + pvf, [pmt, pvc, pvf, pvc + pvf]


def s_price_ear(g):
    r = periodic_from_eff(g["EAR"] / 100, 2)
    pmt, n = g["F"] * g["c"] / 200, 2 * g["n"]
    b = bond_price(pmt, g["F"], r, n)
    return b, [r * 100, pmt, n, b]


def s_ytm(g):
    n, pmt = 2 * g["n"], g["c"] / 2
    r = illinois(lambda x: bond_price(pmt, 100, x, n) - g["B"], 1e-7, 0.5)
    apr, ear = 200 * r, eff_from_periodic(r, 2) * 100
    if g["kind"] == "APR":
        return apr, [r * 100, apr]
    return ear, [r * 100, apr, ear]


def s_coupon_to_par(g):
    r = periodic_from_eff(g["y"] / 100, 2) if g["kind"] == "EAR" else g["y"] / 200
    return 200 * r, [r * 100, 200 * r]


def s_accrued(g):
    pmt = g["F"] * g["c"] / 200
    return pmt * g["m"] / 6, [pmt, g["m"] / 6, pmt * g["m"] / 6]


def s_dirty(g):
    pmt = g["c"] / 2
    ai = pmt * g["m"] * 30 / 180
    dirty = g["clean"] + ai
    inv = dirty * g["F"] / 100
    return inv, ([pmt, ai, dirty] if g["F"] == 100 else [pmt, ai, dirty, inv])


def s_rate_shock(g):
    n, pmt = 2 * g["n"], g["c"] / 2
    b0 = bond_price(pmt, 100, g["y0"] / 200, n)
    b1 = bond_price(pmt, 100, g["y1"] / 200, n)
    return (b1 - b0) / b0 * 100, [b0, b1, (b1 - b0) / b0 * 100]


def s_macaulay(g):
    r, pmt, n = g["y"] / 200, g["F"] * g["c"] / 200, g["N"]
    flows = [(i, pmt + (g["F"] if i == n else 0)) for i in range(1, n + 1)]
    b = sum(cf * disc(r, i) for i, cf in flows)
    w = sum(i / 2 * cf * disc(r, i) for i, cf in flows)
    return w / b, [b, w, w / b]


def s_modified_duration(g):
    ds = g["D"] / (1 + g["y"] / 200)
    db = -ds * g["B"] * g["dbp"] * 1e-4
    return db, [ds, db]


def s_duration_estimate(g):
    dy = g["dbp"] * 1e-4
    return -g["Ds"] * g["B"] * dy, [dy, -g["Ds"] * dy * 100, -g["Ds"] * g["B"] * dy]


SOLVERS = {
    "stmt_arbitrage_profit": s_arbitrage_profit, "stmt_arbitrage_bid_ask": s_arbitrage_bid_ask,
    "stmt_book_equity": s_book_equity, "stmt_net_income": s_net_income, "ratio_current_quick": s_current_quick,
    "ratio_cash_cycle": s_cash_cycle, "ratio_profit_margins": s_profit_margins, "ratio_interest_cover": s_interest_cover,
    "tvm_future_value": s_future_value, "tvm_present_value": s_present_value, "tvm_solve_rate": s_solve_rate,
    "tvm_solve_periods": s_solve_periods, "tvm_uneven_pv": s_uneven_pv, "perpetuity_pv": s_perpetuity_pv,
    "perpetuity_rate": s_perpetuity_rate, "perp_growing_pv": s_growing_perp, "annuity_pv": s_annuity_pv,
    "annuity_due_pv": s_annuity_due, "annuity_deferred_pv": s_deferred, "annuity_growing_pv": s_growing_annuity,
    "annuity_fv_savings": s_fv_savings, "annuity_savings_goal": s_savings_goal,
    "loan_types_interest": s_loan_types, "loan_payment_monthly": s_loan_payment, "loan_rate_balloon": s_loan_balloon,
    "loan_amort_split": s_amort_split, "loan_interest_first_year": s_interest_first_year, "loan_balance": s_loan_balance,
    "mortgage_term_balance": s_mortgage_term_balance, "rate_apr_to_ear": s_apr_to_ear, "rate_ear_to_apr": s_ear_to_apr,
    "rate_periodic_mismatch": s_periodic_mismatch, "mortgage_payment": s_mortgage_payment,
    "mortgage_refinance": s_refinance, "loan_transfer_months": s_transfer_months, "rate_real_exact": s_real_exact,
    "rate_purchasing_power": s_purchasing_power, "rate_real_cf_pv": s_real_cf_pv, "rate_spot_pv": s_spot_pv,
    "rate_forward": s_forward,
    "bond_quote_cost": s_quote_cost, "bond_coupon_cash": s_coupon_cash, "bond_zero_price": s_zero_price,
    "bond_zero_yield": s_zero_yield, "bond_price_semi": s_price_semi, "bond_price_annual": s_price_annual,
    "bond_price_ear": s_price_ear, "bond_ytm": s_ytm, "bond_coupon_to_par": s_coupon_to_par,
    "bond_accrued_interest": s_accrued, "bond_dirty_price": s_dirty, "bond_rate_shock": s_rate_shock,
    "bond_macaulay": s_macaulay, "bond_modified_duration": s_modified_duration,
    "bond_duration_estimate": s_duration_estimate,
}


# ---------------------------------------------------------------- official answers
def FIXTURES():
    out = []
    add = lambda label, got, want, tol: out.append((label, got, want, tol))

    # Midterm 1 practice paper
    add("PRAC q2 FV of $1234.56 at 10% for 3 years", s_future_value({"PV": 1234.56, "R": 10, "N": 3})[0], 1643.19936, 1e-5)
    add("PRAC q8 accrued interest, $100,000 6% bond, 1 month in", s_accrued({"F": 100000, "c": 6, "m": 1})[0], 500.0, 1e-9)
    add("PRAC q9 Edmonton house price growth 1990-2026 (%)", s_solve_rate({"PV": 152332, "FV": 649243, "N": 36})[0], 4.109255, 5e-6)
    pp = s_purchasing_power({"U": 457.3216, "N": 1, "nom": 7.05, "inf": 3.46})
    add("PRAC q10 crypto units now", pp[0], 473.190386, 2e-6)
    add("PRAC q10 real rate (%)", pp[1][0], 3.46994, 5e-6)
    add("PRAC q11 pizza growing perpetuity", s_growing_perp({"CF": 20, "g": 2, "R": 8, "kind": "next"})[0], 333.3333, 5e-5)
    a2 = s_amort_split({"P": 17000, "R": 1.78, "APR": None, "PMT": 372.25})
    add("PRAC q12 interest in payment 1", a2[1][0], 302.60, 0.005)
    add("PRAC q12 amortization in payment 1", a2[1][1], 69.65, 0.005)
    add("PRAC q12 balance after payment 1", a2[1][2], 16930.35, 0.005)
    add("PRAC q12 interest in payment 2", a2[1][3], 301.36, 0.005)
    add("PRAC q12 amortization in payment 2", a2[0], 70.88977, 5e-6)

    # Lecture 02A (financial mathematics)
    add("L02A FV $1000 at 5% for 3 years", s_future_value({"PV": 1000, "R": 5, "N": 3})[0], 1157.625, 1e-9)
    add("L02A PV of $1M royalty in 2 years at 4%", s_present_value({"FV": 1e6, "R": 4, "N": 2})[0], 924556.213018, 1e-6)
    add("L02A rate for $10,000 -> $15,000 in 3 years (%)", s_solve_rate({"PV": 10000, "FV": 15000, "N": 3})[0], 14.4714, 5e-5)
    add("L02A years for $1000 -> $2000 at 20%", s_solve_periods({"PV": 1000, "FV": 2000, "R": 20})[0], 3.801784, 5e-7)
    add("L02A EAR of 12% APR monthly (%)", s_apr_to_ear({"APR": 12, "M": 12})[1][1], 12.6825, 5e-5)
    add("L02A discount factor 4%, 3 years", disc(0.04, 3), 0.888996, 5e-7)
    add("L02A PV of $10,000 in 3 years at 4%", s_present_value({"FV": 10000, "R": 4, "N": 3})[0], 8889.96, 0.005)
    add("L02A PV of $10,000 in 3 months at 4% APR monthly", 10000 * disc(0.04 / 12, 3), 9900.66, 0.005)
    add("L02A DCF $1.6M + $1.2M at 9% ($M)", s_uneven_pv({"flows": [1.6, 1.2], "R": 9})[0], 2.477906, 5e-7)
    add("L02A annual car loan $20,000 4% 5 years", s_loan_types({"P": 20000, "R": 4, "N": 5, "kind": "amortizing"})[1][0], 4492.5422699, 1e-6)
    add("L02A monthly car loan $20,000 4% 5 years", s_loan_payment({"P": 20000, "APR": 4, "Y": 5})[0], 368.33, 0.005)
    mp3 = s_mortgage_payment({"P": 100000, "APR": 3, "Y": 25})
    add("L02A Canadian 3%: EAR (%)", mp3[1][0], 3.0225, 1e-9)
    add("L02A Canadian 3%: monthly rate (%)", mp3[1][1], 0.248452, 5e-7)
    add("L02A SOFR $10,000 for 90 days at 4% ACT/360", 10000 * (1 + 0.04 * 90 / 360), 10100.00, 1e-9)

    # Lecture 02B / 02C and handwritten notes
    add("L02B $1M forever at 10%", s_perpetuity_pv({"PMT": 1e6, "R": 10, "due": 0})[0], 10e6, 1e-6)
    add("L02B $600k growing 4% forever at 10%", s_growing_perp({"CF": 600000, "g": 4, "R": 10, "kind": "next"})[0], 10e6, 1e-6)
    add("HW 0908 car loan $30,000 6% EAR 5 annual payments", s_loan_types({"P": 30000, "R": 6, "N": 5, "kind": "amortizing"})[1][0], 7121.89, 0.005)
    pmt30 = level_payment(30000, 0.06, 5)
    add("HW 0908 amortization table: year-3 interest", 0.06 * balance_after(30000, 0.06, pmt30, 2), 1142.21, 0.005)
    add("HW 0910 balance after 3 years (PMT 7,121.89)", annuity_pv(7121.89, 0.06, 2), 13057.22, 0.005)
    add("HW 0910 $1M growing with 2% inflation at 10% ($M, nominal)", s_real_cf_pv({"kind": "perp", "X": 1, "nom": 10, "inf": 2})[0], 13.75, 1e-9)
    add("HW 0910 real rate 1.10/1.02 (%)", s_real_exact({"dir": "real", "nom": 10, "inf": 2})[0], 7.84314, 5e-6)
    add("HW 0910 money-market forward 60 vs 180 days (%)", s_forward({"kind": "mm", "dA": 60, "dB": 180, "RA": 2.5, "RB": 3.25})[0], 3.6102, 5e-5)
    bl = s_loan_balloon({"P": 70000, "N": 48, "PMT": 1500, "FV": 10000})
    add("HW 0910 car-loan IRR (% per month)", bl[1][0], 0.594597, 5e-7)
    add("HW 0910 car-loan EAR (%)", bl[0], 7.3732, 5e-5)
    add("L02C real rate, 10% nominal, 3% inflation (%)", s_real_exact({"dir": "real", "nom": 10, "inf": 3})[0], 6.7961, 5e-5)
    mp13 = s_mortgage_payment({"P": 100000, "APR": 13, "Y": 25})
    add("HW 0917 Canadian 13%: EAR (%)", mp13[1][0], 13.4225, 5e-5)
    add("HW 0917 Canadian 13%: monthly rate (%)", mp13[1][1], 1.0551, 5e-5)
    add("HW 0924 car loan $20,000 7%/12 60 months", s_loan_payment({"P": 20000, "APR": 7, "Y": 5})[0], 396.02, 0.005)
    rv = s_amort_split({"P": 20000, "R": None, "APR": 7, "PMT": 396.02})
    add("HW 0924 interest in payment 2", rv[1][3], 115.04, 0.005)
    add("HW 0924 amortization in payment 2", rv[0], 280.98, 0.005)
    rf = s_refinance({"P": 399000, "A1": 2.36, "A2": 0.71, "Y": 25, "T": 5})
    add("Golnoush refinance: original payment", rf[1][1], 1759.69, 0.005)
    bal = annuity_pv(1759.69, cdn_monthly(2.36), 240)          # the handout carries the rounded $1,759.69 forward
    add("Golnoush refinance: balance after 5 years (PMT 1,759.69)", bal, 336749.02, 0.005)
    add("Golnoush refinance: new payment", level_payment(bal, cdn_monthly(0.71), 240), 1505.36, 0.005)

    # Revision seminar (week 4)
    add("S-REV preferred dividend (comparable $40 paying $1/quarter, new $100)", s_perpetuity_rate({"Pc": 40, "Dc": 1, "Pn": 100})[0], 2.50, 1e-9)
    add("S-REV Hoffstein growing perpetuity", s_growing_perp({"CF": 2.25, "g": 3.5, "R": 12, "kind": "next"})[0], 26.47, 0.005)
    add("S-REV Gilles growing pension", s_growing_annuity({"CF1": 35000, "g": 3, "R": 4, "N": 26})[0], 777492.6, 0.05)
    mp = s_mortgage_payment({"P": 100000, "APR": 8.5, "Y": 30})
    add("S-REV Canadian mortgage payment", mp[0], 758.54, 0.005)
    add("S-REV Canadian mortgage EAR (%)", mp[1][0], 8.680625, 1e-9)
    add("S-REV balance at end of 3-year term", s_mortgage_term_balance({"P": 100000, "APR": 8.5, "Y": 30, "T": 3})[0], 97455.72, 0.005)
    add("S-REV 8.5% APR monthly: monthly rate (%)", s_periodic_mismatch({"APR": 8.5, "m": 12, "M": 12})[0], 0.708333, 5e-7)
    add("S-REV APR for 12% EAR monthly (%)", s_ear_to_apr({"EAR": 12, "M": 12})[0], 11.3866, 5e-5)
    add("S-REV 1% per month: EAR (%)", eff_from_periodic(0.01, 12) * 100, 12.68, 0.005)
    add("S-REV 3% per quarter: EAR (%)", eff_from_periodic(0.03, 4) * 100, 12.55, 0.005)
    add("S-REV 8% APR quarterly: monthly rate (%)", s_periodic_mismatch({"APR": 8, "m": 4, "M": 12})[0], 0.662271, 5e-7)
    add("S-REV RRSP FV $2000/yr 7.5% 40 years", annuity_fv(2000, 0.075, 40), 454513, 0.5)
    add("S-REV RRSP PV", annuity_pv(2000, 0.075, 40), 25188.817, 5e-4)
    add("S-REV growing perpetuity $5000 x 1.005 at 0.662271% monthly", s_growing_perp({"CF": 5000, "g": 0.5, "R": 100 * periodic_from_eff(eff_from_periodic(0.02, 4), 12), "kind": "last"})[0], 3096672.47, 1.0)

    # Lecture 03 (bonds) and bond notes
    add("L03 XYZ 8% bond 4 years at 6% APR", s_price_semi({"F": 100, "c": 8, "y": 6, "n": 4})[0], 107.019692, 5e-7)
    add("L03 two tenors: 5% 4-year bond at 0% yield", bond_price(2.5, 100, 1e-12, 8), 120.0, 1e-6)
    add("L03 two tenors: 5% 10-year bond at 0% yield", bond_price(2.5, 100, 1e-12, 20), 150.0, 1e-6)
    add("L03 two tenors: 5% bond at a 5% yield", s_price_semi({"F": 100, "c": 5, "y": 5, "n": 10})[0], 100.0, 1e-9)
    add("L03 duration estimate $20M, D 6.78, +25 bp", s_duration_estimate({"B": 20e6, "Ds": 6.78, "dbp": 25})[0], -339000, 1e-6)
    add("S-REV Bond A (zero, 1 year) + Bond B (zero, 2 years), equal PVs: portfolio duration",
        (1 * 1100 * disc(0.1, 1) + 2 * 1210 * disc(0.1, 2)) / (1100 * disc(0.1, 1) + 1210 * disc(0.1, 2)), 1.5, 1e-9)
    mc = s_macaulay({"F": 100000, "c": 8, "y": 5, "N": 4})
    add("S-REV Cartman bond price", mc[1][0], 105642.96, 0.005)
    add("S-REV Cartman Macaulay duration (paper: 1.89)", mc[0], 1.89, 0.005)
    add("S-REV 10-year zero at 10% semi-annual: price", s_zero_price({"F": 1000, "y": 10, "n": 10})[0], 376.89, 0.005)
    return out
