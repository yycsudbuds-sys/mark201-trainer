#!/usr/bin/env python3
"""Independent solvers and official-answer fixtures for app/courses/fin201f/gen_part3.js (chapters 24, 25, 14, 16,
15, 26). Imported by tools/verify_fin201f.py.

SOLVERS[name](givens) -> (answer, [step values]) recomputes a generated question from its givens with formulas
written here, not copied from the JS: the normal CDF comes from math.erf, binomial trees are valued with the
closed-form risk-neutral sum, bond yields by Newton's method, WACC after a recapitalisation by k_U (1 − T D/V),
human capital as an explicit sum of discounted salaries. FIXTURES() reproduces the professor's worked answers.
"""
import math

SOLVERS = {}


def solver(fn):
    SOLVERS[fn.__name__] = fn
    return fn


def ncdf(x):
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))


def pv_annuity(rate, n, cf=1.0):
    """PV of n end-of-period payments, summed term by term (rate as a decimal)."""
    return sum(cf / (1.0 + rate) ** t for t in range(1, n + 1))


def opt_pay(kind, s, k):
    return max(s - k, 0.0) if kind == "call" else max(k - s, 0.0)


# ---------------------------------------------------------------- chapter 24
@solver
def fwd_payoff(g):
    per = (g["ST"] - g["F0"]) * (1 if g["side"] == "long" else -1)
    return per * g["Q"], [per, per * g["Q"]]


@solver
def fut_hedge_outcome(g):
    q, prod = g["Q"], g["role"] == "producer"
    fut = (g["F0"] - g["ST"]) * q if prod else (g["ST"] - g["F0"]) * q
    spot = g["ST"] * q
    net = g["F0"] * q  # a perfect hedge locks in the futures price
    return net, [q / g["size"], fut, spot, spot + fut if prod else spot - fut]


@solver
def fut_mtm_margin(g):
    q, sgn = g["N"] * g["size"], (1 if g["side"] == "long" else -1)
    path = [g["F0"]] + list(g["F"])
    daily = [sgn * (path[i + 1] - path[i]) * q for i in range(3)]
    bal = g["M0"] + sgn * (path[-1] - path[0]) * q
    return bal, daily + [g["M0"] + sum(daily)]


@solver
def fut_spec_profit(g):
    per = abs(g["E"] - g["F0"])
    return per * g["N"] * g["size"], [per, per * g["N"] * g["size"]]


@solver
def fut_open_interest(g):
    d = g["oo"] - g["cc"]
    ans = g["OI0"] + d if g["ask"] == "oi" else g["oo"] + g["cc"] + g["tr"]
    return ans, [d, ans]


@solver
def fut_carry_price(g):
    fac = (1 + g["R"] / 100) ** (g["m"] / 12)
    return g["S0"] * fac + g["stor"], [fac, g["S0"] * fac, g["S0"] * fac + g["stor"]]


@solver
def fut_basis_price(g):
    prod = g["role"] == "producer"
    basis = g["S1"] - g["F1"]
    gain = g["F0"] - g["F1"] if prod else g["F1"] - g["F0"]
    return g["F0"] + basis, [basis, gain, g["S1"] + gain if prod else g["S1"] - gain]


@solver
def fx_forward_lock(g):
    cad_per_fc = g["q"] if g["style"] == "cad" else 1 / g["q"]
    return g["amt"] * cad_per_fc, [cad_per_fc, g["amt"] * cad_per_fc]


@solver
def opt_hedge_floor(g):
    q, prod = g["N"] * g["size"], g["role"] == "producer"
    pay = opt_pay("put" if prod else "call", g["ST"], g["K"])
    spot, prem = g["ST"] * q, g["prem"] * q
    net = spot + pay * q - prem if prod else spot - pay * q + prem
    return net, [pay, spot, prem, net]


# ---------------------------------------------------------------- chapter 25
@solver
def opt_contract_cost(g):
    return g["n"] * 100 * g["prem"], [100 * g["prem"], g["n"] * 100 * g["prem"]]


@solver
def opt_intrinsic_time(g):
    iv = opt_pay(g["type"], g["S"], g["K"])
    return g["prem"] - iv, [iv, g["prem"] - iv]


@solver
def opt_payoff(g):
    per = opt_pay(g["type"], g["ST"], g["K"])
    pay = per * 100 * g["n"] * (1 if g["side"] == "long" else -1)
    return pay, [per, pay]


@solver
def opt_profit(g):
    per = opt_pay(g["type"], g["ST"], g["K"])
    pps = (per - g["prem"]) if g["side"] == "long" else (g["prem"] - per)
    return pps * 100 * g["n"], [per, pps, pps * 100 * g["n"]]


@solver
def opt_hedge_strategy(g):
    sh = g["ST"] - g["S0"]
    if g["strat"] == "put":
        opt = max(g["K"] - g["ST"], 0.0); per = sh + opt - g["prem"]
    else:
        opt = -max(g["ST"] - g["K"], 0.0); per = sh + opt + g["prem"]
    return per * g["h"], [sh, opt, per, per * g["h"]]


@solver
def opt_straddle(g):
    pay = abs(g["ST"] - g["K"]); prem = g["C"] + g["P"]
    prof = (pay - prem) if g["side"] == "long" else (prem - pay)
    return prof, [pay, prem, prof]


@solver
def opt_bounds(g):
    t = g["m"] / 12
    pvk = g["K"] * math.exp(-math.log(1 + g["rate"] / 100) * t) if g["style"] == "ear" else g["K"] * math.exp(-g["rate"] / 100 * t)
    lb = g["S"] - pvk if g["type"] == "call" else pvk - g["S"]
    return lb, [pvk, lb]


def tree_params(months, steps, sigma, R):
    dt = months / 12 / steps
    u = math.exp(sigma / 100 * math.sqrt(dt)); d = 1 / u; a = (1 + R / 100) ** dt
    return dt, u, d, a, (a - d) / (u - d)


@solver
def opt_binom_params(g):
    dt, u, d, a, p = tree_params(g["m"], g["N"], g["sigma"], g["R"])
    return p, [dt, u, d, a, p]


@solver
def opt_binom1(g):
    _, u, d, a, p = tree_params(g["m"], 1, g["sigma"], g["R"])
    vu, vd = opt_pay(g["type"], g["S0"] * u, g["K"]), opt_pay(g["type"], g["S0"] * d, g["K"])
    v0 = (p * vu + (1 - p) * vd) / a
    size = g.get("size", 1)
    st = [u, d, p, vu, vd, v0] + ([v0 * size] if g["asset"] == "oil" else [])
    return v0 * size, st


def two_step(g):
    _, u, d, a, p = tree_params(g["m"], 2, g["sigma"], g["R"])
    s0, k, kind = g["S0"], g["K"], g["type"]
    vuu, vud, vdd = opt_pay(kind, s0 * u * u, k), opt_pay(kind, s0 * u * d, k), opt_pay(kind, s0 * d * d, k)
    vu, vd = (p * vuu + (1 - p) * vud) / a, (p * vud + (1 - p) * vdd) / a
    v0 = sum(math.comb(2, j) * p ** j * (1 - p) ** (2 - j) * opt_pay(kind, s0 * u ** j * d ** (2 - j), k) for j in range(3)) / a ** 2
    return v0 * g["size"], [u, p, vuu, vud, vdd, vu, vd, v0]


SOLVERS["opt_binom2_call"] = two_step
SOLVERS["opt_binom2_put"] = two_step


@solver
def opt_replication(g):
    t = g["m"] / 12; grow = (1 + g["R"] / 100) ** t
    cu, cd = max(g["Su"] - g["K"], 0.0), max(g["Sd"] - g["K"], 0.0)
    delta = (cu - cd) / (g["Su"] - g["Sd"]); b = (cd - delta * g["Sd"]) / grow
    q = (g["S0"] * grow - g["Sd"]) / (g["Su"] - g["Sd"])  # risk-neutral probability: same price as replication
    return (q * cu + (1 - q) * cd) / grow, [cu, delta, b, delta * g["S0"] + b]


@solver
def opt_bsm(g):
    t, s = g["m"] / 12, g["sigma"] / 100
    rc = g["rate"] / 100 if g["style"] == "cont" else math.log(1 + g["rate"] / 100)
    d1 = (math.log(g["S"] / g["K"]) + (rc + s * s / 2) * t) / (s * math.sqrt(t)); d2 = d1 - s * math.sqrt(t)
    pvk = g["K"] * math.exp(-rc * t)
    call = g["S"] * ncdf(d1) - pvk * ncdf(d2)
    if g["type"] == "call":
        price, n1, n2 = call, ncdf(d1), ncdf(d2)
    else:
        price, n1, n2 = call - g["S"] + pvk, ncdf(-d2), ncdf(-d1)  # put-call parity
    return price, ([rc * 100] if g["style"] == "ear" else []) + [d1, d2, n1, n2, price]


# ---------------------------------------------------------------- chapter 14
@solver
def coc_preferred(g):
    div = g["D"] if "D" in g else g["par"] * g["rate"] / 100
    return div / g["P0"] * 100, [div, div / g["P0"] * 100]


@solver
def coc_equity_capm(g):
    mrp = g["mrp"] if "mrp" in g else g["rm"] - g["rf"]
    return g["rf"] + g["beta"] * mrp, [mrp, g["rf"] + g["beta"] * mrp]


@solver
def coc_equity_dgm(g):
    d1 = g["D0"] * (1 + g["g"] / 100) if "D0" in g else g["D1"]
    y = d1 / g["P0"] * 100
    return y + g["g"], [d1, y, y + g["g"]]


@solver
def coc_dgm_vs_capm(g):
    kd = g["D0"] * (1 + g["g"] / 100) / g["P0"] * 100 + g["g"]; kc = g["rf"] + g["beta"] * g["mrp"]
    return (kd + kc) / 2, [kd, kc, (kd + kc) / 2]


@solver
def coc_debt_loan_ear(g):
    ear = (math.exp(g["M"] * math.log1p(g["apr"] / 100 / g["M"])) - 1) * 100
    return ear, [g["apr"] / g["M"], ear]


def bond_yield(price, c, n):
    y = c / 100 if c > 0 else 0.01
    for _ in range(100):
        f = sum(c / (1 + y) ** t for t in range(1, n + 1)) + 100 / (1 + y) ** n - price
        df = -sum(t * c / (1 + y) ** (t + 1) for t in range(1, n + 1)) - n * 100 / (1 + y) ** (n + 1)
        y -= f / df
    return y


@solver
def coc_debt_bond_ytm(g):
    c, n = g["cpn"] / 2, 2 * g["yrs"]
    y = bond_yield(g["B"], c, n)
    return ((1 + y) ** 2 - 1) * 100, [c, y * 100, ((1 + y) ** 2 - 1) * 100]


@solver
def coc_debt_aftertax(g):
    ear = g["y1"] if g["style"] == "ear" else ((1 + g["y1"] / 200) ** 2 - 1) * 100
    return ear * (1 - g["T"] / 100), [ear, ear * (1 - g["T"] / 100)]


@solver
def coc_flotation(g):
    net = g["P0"] * (1 - g["F"] / 100)
    if g["kind"] == "preferred":
        return g["D"] / net * 100, [net, g["D"] / net * 100]
    d1 = g["D0"] * (1 + g["g"] / 100)
    return d1 / net * 100 + g["g"], [net, d1, d1 / net * 100 + g["g"]]


@solver
def coc_mv_weights(g):
    if g["style"] == "de":
        we = 100 / (1 + g["DE"])
        return 100 - we, [we, 100 - we]
    d, e = g["faceM"] * g["q"] / 100, g["sh"] * g["price"]
    return d / (d + e) * 100, [d, e, d / (d + e) * 100]


def wacc(parts, tax):
    """parts: list of (value, cost, taxed?)"""
    v = sum(p[0] for p in parts)
    return sum(p[0] / v * p[1] * ((1 - tax / 100) if p[2] else 1) for p in parts)


@solver
def coc_wacc2(g):
    v = g["D"] + g["E"]; w = wacc([(g["D"], g["kD"], True), (g["E"], g["kE"], False)], g["T"])
    return w, [g["D"] / v * 100, g["kD"] * (1 - g["T"] / 100), w]


@solver
def coc_wacc_full(g):
    d, e = g["faceM"] * g["q"] / 100, g["sh"] * g["price"]; ke = g["D1"] / g["price"] * 100 + g["g"]
    w = wacc([(d, g["kD"], True), (e, ke, False)], g["T"])
    return w, [d, e, d / (d + e) * 100, ke, w]


@solver
def coc_wacc3(g):
    kp = g["Dp"] / g["Pp"] * 100; ke = g["rf"] + g["beta"] * (g["rm"] - g["rf"])
    w = wacc([(g["VD"], g["y1"], True), (g["VP"], kp, False), (g["VE"], ke, False)], g["T"])
    return w, [kp, ke, g["y1"] * (1 - g["T"] / 100), w]


@solver
def coc_wacc_npv(g):
    w = wacc([(g["D"], g["kD"], True), (g["E"], g["kE"], False)], g["T"])
    fac = pv_annuity(w / 100, g["N"]); pv = g["CF"] * fac
    return pv - g["I0"], [w, fac, pv, pv - g["I0"]]


@solver
def coc_project_sml(g):
    req = g["rf"] + g["bP"] * g["mrp"]
    return g["IRR"] - req, [req, g["IRR"] - req]


@solver
def coc_subjective_npv(g):
    if g["style"] == "subjective":
        rate = g["wacc"] + g["adj"] if g["cls"] == "high" else g["wacc"] - g["adj"]
    else:
        rate = g["rf"] + g["bpp"] * g["mrp"]
    fac = pv_annuity(rate / 100, g["N"])
    return g["CF"] * fac - g["I0"], [rate, fac, g["CF"] * fac - g["I0"]]


# ---------------------------------------------------------------- chapter 16
@solver
def cs_weights_de(g):
    if g["style"] == "dv":
        return g["dv"] / (100 - g["dv"]), [100 - g["dv"], g["dv"] / (100 - g["dv"])]
    return 100 / (1 + g["de"]), [100 * g["de"] / (1 + g["de"]), 100 / (1 + g["de"])]


@solver
def cs_eps_levered(g):
    tax = g.get("T", 0); bought = g["D"] / g["P"]; interest = g["kD"] / 100 * g["D"]
    ni = (g["EBIT"] - interest) * (1 - tax / 100)
    return ni / (g["N"] - bought), [bought, interest, ni, ni / (g["N"] - bought)]


@solver
def cs_breakeven_ebit(g):
    bought = g["D"] / g["P"]; interest = g["kD"] / 100 * g["D"]
    be = g["kD"] / 100 * g["P"] * g["N1"]  # EPS* = k_D × P at the break-even point
    return be, [g["N1"] - bought, interest, interest * g["N1"] / bought]


@solver
def cs_homemade_leverage(g):
    v = g["N"] * g["P"]
    return g["n"] * g["D"] / v, [v, g["D"] / v * 100, g["n"] * g["D"] / v]


@solver
def cs_mm2_notax(g):
    de = g["D"] / g["E"] if g["style"] == "amounts" else g["dvp"] / (100 - g["dvp"])
    return g["kU"] + de * (g["kU"] - g["kD"]), [de, g["kU"] + de * (g["kU"] - g["kD"])]


@solver
def cs_beta_relever(g):
    t = 1 - g["T"] / 100; bu = g["bE"] / (1 + t * g["DEc"])
    return bu * (1 + t * g["DEt"]), [bu, bu * (1 + t * g["DEt"])]


@solver
def cs_its_pv(g):
    interest = g["kD"] / 100 * g["D"]
    val = g["T"] / 100 * g["D"] if g["ask"] == "pv" else g["T"] / 100 * interest
    return val, [interest, val]


@solver
def cs_mm1_tax(g):
    vu = g["EBIT"] * (1 - g["T"] / 100) / (g["kU"] / 100); its = g["T"] / 100 * g["D"]; vl = vu + its
    if g["ask"] == "VL":
        return vl, [vu, its, vl]
    return vl - g["D"], [vu, its, vl, vl - g["D"]]


@solver
def cs_mm2_tax(g):
    x = g["D"] / g["E"] * (1 - g["T"] / 100)
    return g["kU"] + x * (g["kU"] - g["kD"]), [x, g["kU"] + x * (g["kU"] - g["kD"])]


@solver
def cs_unlever_ke(g):
    x = g["DE"] * (1 - g["T"] / 100)
    return (g["kE"] + x * g["kD"]) / (1 + x), [x, (g["kE"] + x * g["kD"]) / (1 + x)]


@solver
def cs_wacc_lev(g):
    t, tc = 1 - g["T"] / 100, g["T"] / 100
    v0 = g["D"] + g["E"]; w0 = wacc([(g["D"], g["kD"], True), (g["E"], g["kE"], False)], g["T"])
    x = g["D"] / g["E"] * t; ku = (g["kE"] + x * g["kD"]) / (1 + x)
    v1 = v0 + tc * g["dD"]; d1 = g["D"] + g["dD"]; e1 = v1 - d1
    ke1 = ku + d1 / e1 * t * (ku - g["kD"])
    w1_direct = wacc([(d1, g["kD"], True), (e1, ke1, False)], g["T"])
    w1 = ku * (1 - tc * d1 / v1)  # MM with taxes: WACC = k_U (1 − T D/V)
    return w1, [w0, ku, v1, d1 / v1 * 100, ke1, w1_direct]


@solver
def cs_recap_equity(g):
    its = g["T"] / 100 * g["D"]
    return g["E0"] - g["D"] + its, [its, g["E0"] - g["D"] + its]


@solver
def cs_recap_roe(g):
    interest = g["kD"] / 100 * g["D"]; its = g["T"] / 100 * g["D"]; ea = g["E0"] - g["D"] + its
    ni = (g["EBIT"] - interest) * (1 - g["T"] / 100)
    return ni / ea * 100, [interest, its, ea, ni, ni / ea * 100]


@solver
def cs_tradeoff(g):
    vl = [g["VU"] + g["T"] / 100 * d - c for d, c in zip(g["Dl"], g["C"])]
    return max(vl), vl


# ---------------------------------------------------------------- chapter 15
@solver
def rc_premoney(g):
    if g["style"] == "pct":
        post = g["I"] / (g["f"] / 100)
        return post - g["I"], [post, post - g["I"]]
    price = g["I"] / g["n"]
    return price * g["Ns"], [price, price * g["Ns"]]


@solver
def rc_founder_stake(g):
    tot = g["Fs"] + g["As"] + g["Vn"]
    val = g["Fs"] * g["Pn"] if g["ask"] == "value" else g["Fs"] / tot * 100
    return val, [tot, val]


@solver
def rc_ipo_comparables(g):
    equity = g["pe"] * g["E"] if g["ask"] == "pe" else g["ps"] * g["Rev"]
    return equity / g["S"], [equity, equity / g["S"]]


@solver
def rc_spread(g):
    sp = g["P"] - g["Pn"]
    val = sp / g["P"] * 100 if g["ask"] == "pct" else g["n"] * g["Pn"]
    return val, [sp, val]


@solver
def rc_dutch(g):
    bids = sorted(zip(g["P"], g["Q"]), key=lambda b: -b[0])
    run = 0; prev = 0; price = None
    for pr, q in bids:
        prev, run = run, run + q
        if run >= g["Soff"]:
            price = pr; break
    if g["ask"] == "price":
        return price, [prev, run, price]
    proceeds = price * g["Soff"] / 1e6
    return proceeds / (g["ff"] / 100), [prev, run, price, proceeds, proceeds / (g["ff"] / 100)]


@solver
def rc_underpricing(g):
    gain = g["Pc"] - g["P"]
    val = gain / g["P"] * 100 if g["ask"] == "ret" else g["n"] * gain / 1e6
    return val, [gain, val]


@solver
def rc_grossup(g):
    gross = (g["net"] + g["fx"]) / (1 - g["s0"] / 100)
    shares = math.ceil(gross / g["P"] - 1e-9)
    return shares, [gross, shares]


@solver
def rc_seo_drop(g):
    cap = g["Nsh"] * g["P"]
    return cap * g["d"] / 100, [cap, cap * g["d"] / 100]


@solver
def rc_rights_terms(g):
    new = g["F"] / g["S"]
    return g["old"] / new, [new, g["old"] / new]


@solver
def rc_rights_value(g):
    new = g["F"] / g["S"]; n = g["old"] / new
    pex = (g["old"] * g["Pcum"] + g["F"]) / (g["old"] + new)
    return (g["Pcum"] - g["S"]) / (n + 1), [new, n, pex, (pex - g["S"]) / n]


@solver
def rc_rights_wealth(g):
    pex = (g["N"] * g["Pcum"] + g["S"]) / (g["N"] + 1); right = g["Pcum"] - pex
    return g["h"] * right, [pex, right, g["h"] * right]


@solver
def rc_convertible(g):
    conv = g["CR"] * g["P"]
    val = conv if g["ask"] == "conv" else max(conv, g["B"])
    return val, [conv, val]


# ---------------------------------------------------------------- chapter 26
@solver
def pf_human_capital(g):
    cf = g["S"] * (1 - g["T"] / 100); R, gr = g["R"] / 100, g["g"] / 100
    hc = sum(cf * (1 + gr) ** (t - 1) / (1 + R) ** t for t in range(1, g["N"] + 1))
    fac = (1 - ((1 + gr) / (1 + R)) ** g["N"]) / (R - gr)
    return hc, [cf, fac, cf * fac]


@solver
def pf_debt_consolidation(g):
    old = sum(b * r / 100 for b, r in zip(g["B"], g["rates"])); tot = sum(g["B"])
    ear = (1 + g["apr"] / 1200) ** 12 - 1
    return old - tot * ear, [old, ear * 100, tot * ear, old - tot * ear]


@solver
def pf_mortgage_payment(g):
    rm = (1 + g["APR"] / 200) ** (1 / 6) - 1; n = 12 * g["years"]
    pmt = g["PV"] / pv_annuity(rm, n)
    return pmt, [rm * 100, n, pmt]


# ---------------------------------------------------------------- fixtures
def FIXTURES():
    out = []
    add = lambda label, got, want, tol: out.append((label, got, want, tol))
    # Practice final q15: two-step call on oil, S 80, K 85, 8 months (ΔT = 1/3), σ 30%, EAR 4%, 1,000 barrels
    a, st = two_step({"S0": 80, "K": 85, "m": 8, "sigma": 30, "R": 4, "size": 1000, "type": "call"})
    add("PRAC q15 u", st[0], 1.1891099, 1e-6); add("PRAC q15 p", st[1], 0.494605, 1e-6)
    add("PRAC q15 C_uu", st[2], 28.1186, 1e-4); add("PRAC q15 C_u", st[5], 13.72697, 1e-4)
    add("PRAC q15 C per barrel", st[7], 6.701247, 1e-5); add("PRAC q15 price for 1,000 barrels", a, 6701.25, 0.01)
    # ch25 lecture/meta binomial examples
    add("binomial one-step call (S 40, K 42, 6 m, σ 30%, EAR 6%)", opt_binom1({"asset": "share", "type": "call", "m": 6, "S0": 40, "K": 42, "sigma": 30, "R": 6})[0], 3.7374, 0.0001)
    add("binomial one-step put (same tree)", opt_binom1({"asset": "share", "type": "put", "m": 6, "S0": 40, "K": 42, "sigma": 30, "R": 6})[0], 4.5314, 0.0001)
    add("binomial two-step call × 100 (S 50, K 52, 6 m, σ 30%, EAR 5%)", two_step({"S0": 50, "K": 52, "m": 6, "sigma": 30, "R": 5, "size": 100, "type": "call"})[0], 383.03, 0.005)
    add("risk-neutral p (6 m, 2 steps, σ 25%, EAR 5%)", opt_binom_params({"m": 6, "N": 2, "sigma": 25, "R": 5})[0], 0.517752, 1e-6)
    add("Seminar 8 replicating call (20 → 22/18, K 21, 10%)", opt_replication({"S0": 20, "Su": 22, "Sd": 18, "K": 21, "R": 10, "m": 12})[0], 0.91, 0.005)
    # Seminar 8 Black-Scholes: the paper uses table N() values 0.2420/0.2236 (0.5842); exact normal CDF gives 0.580
    add("Seminar 8 Black-Scholes call (S 70, K 80, 9 m, σ 6.93%, r 11.94% cont.; table answer)", opt_bsm({"type": "call", "style": "cont", "S": 70, "K": 80, "m": 9, "sigma": 6.93, "rate": 11.94})[0], 0.5842, 0.006)
    # ch14
    ke = 0.18 / 2.16 * 100
    add("L08 s16 WACC (D 103, E 129.6, k_D 5.06%, k_E 8.333%, T 30%)", coc_wacc2({"D": 103, "E": 129.6, "kD": 5.06, "kE": ke, "T": 30})[0], 6.2116, 0.0001)
    loan = coc_debt_loan_ear({"L": 10e6, "apr": 5, "M": 12, "T": 30})[0]
    bond = coc_debt_bond_ytm({"B": 98, "cpn": 6, "yrs": 5})
    pref = coc_flotation({"kind": "preferred", "D": 2, "P0": 50, "F": 2})[0]
    add("L08 loan EAR (5% APR monthly)", loan, 5.1162, 0.0001)
    add("L08 bond semi-annual yield (98, 6%, 5 years)", bond[1][1], 3.2373, 0.0001); add("L08 bond EAR", bond[0], 6.5794, 0.0001)
    add("L08 preferred with 2% flotation", pref, 4.0816, 0.0001)
    add("L08 s27 four-source WACC (loan 10, bonds 98, pref 25, ordinary 185 at 7.1%)", (10 * loan * 0.7 + 98 * bond[0] * 0.7 + 25 * pref + 185 * 7.1) / 318, 5.9833, 0.0005)
    add("L08 s25 flotation, g = 0 (D 0.16, P 1.25, F 2%)", coc_flotation({"kind": "ordinary", "D0": 0.16, "g": 0, "P0": 1.25, "F": 2})[0], 13.0612, 0.0001)
    add("L08 s25 flotation, g = 3%", coc_flotation({"kind": "ordinary", "D0": 0.16, "g": 3, "P0": 1.25, "F": 2})[0], 16.4531, 0.0001)
    # ch16
    a, st = cs_recap_roe({"E0": 50, "EBIT": 5, "D": 20, "kD": 4, "T": 30})
    add("PRAC q14 equity after recap", st[2], 36, 1e-9); add("PRAC q14 ROE", a, 8.1667, 0.0001)
    a, st = cs_wacc_lev({"D": 30, "E": 70, "kD": 5, "kE": 11, "T": 35, "dD": 10})
    for lab, got, want in zip(["WACC before", "k_U", "V after", "w_D after", "k_E after", "WACC after (direct)"], st, [8.675, 9.692737, 103.5, 38.6473, 11.61417, 8.381643]):
        add(f"HW 1119 {lab}", got, want, 0.0001)
    add("HW 1119 WACC after = k_U (1 − T D/V)", a, 8.381643, 0.000001)
    a, st = cs_wacc_lev({"D": 30, "E": 70, "kD": 4, "kE": 10, "T": 30, "dD": 10})
    for lab, got, want in zip(["WACC before", "k_U", "k_E after"], [st[0], st[1], st[4]], [7.84, 8.615385, 10.666667]):
        add(f"REV s31 {lab}", got, want, 0.000001)
    add("REV s31 WACC after", a, 7.611650, 0.000001)
    add("S9 Ex 1 k_E (MM II, no tax)", cs_mm2_notax({"style": "amounts", "D": 2, "E": 3, "kU": 14, "kD": 10})[0], 16.666667, 0.000001)
    a, st = cs_mm1_tax({"ask": "VL", "EBIT": 500000, "T": 40, "kU": 15, "D": 1000000})
    add("S9 Ex 2 V_U", st[0], 2000000, 0.01); add("S9 Ex 2 V_L", a, 2400000, 0.01)
    add("S9 Ex 2 k_E", cs_mm2_tax({"kU": 15, "kD": 8, "D": 1, "E": 1.4, "T": 40})[0], 18, 1e-9)
    add("S9 Ex 3 k_U", cs_unlever_ke({"kE": 11.11875, "kD": 9.5, "DE": 0.75, "T": 35})[0], 10.588235, 0.000001)
    # ch15
    xyz = {"Soff": 1000000, "ff": 45, "P": [52, 65, 48, 58, 55], "Q": [500000, 200000, 300000, 200000, 300000]}
    add("L10 s18 XYZ Dutch auction price", rc_dutch(dict(xyz, ask="price"))[0], 52, 1e-9)
    add("L10 s18 XYZ implied value ($M)", rc_dutch(dict(xyz, ask="value"))[0], 115.5556, 0.0001)
    # HW 1126 rights example (inputs reconstructed from its four printed answers: 2,000,000 shares at $10, raise $4M at $8)
    a, st = rc_rights_value({"old": 2000000, "Pcum": 10, "F": 4000000, "S": 8})
    add("HW 1126 new shares", st[0], 500000, 1e-6); add("HW 1126 N", st[1], 4, 1e-9); add("HW 1126 ex-rights price", st[2], 9.60, 1e-9); add("HW 1126 value of a right", a, 0.40, 1e-9)
    add("HW 1126 loss on 100 shares if rights lapse", rc_rights_wealth({"h": 100, "N": 4, "S": 8, "Pcum": 10})[0], 40, 1e-9)
    add("gross-up: $45M net, 7% spread, $18 (shares)", rc_grossup({"net": 45e6, "fx": 0, "s0": 7, "P": 18})[0], 2688173, 0)
    # ch26
    add("L human capital (N 45, S 65,000, g 3%, T 30%, R 5%)", pf_human_capital({"S": 65000, "g": 3, "N": 45, "T": 30, "R": 5})[0], 1317501.61, 0.01)
    a, st = pf_debt_consolidation({"B": [15000, 6000, 12000, 8000], "rates": [19.99, 21.5, 8.3, 10.8], "apr": 5})
    add("L s65 unsecured interest", st[0], 6148.50, 0.005); add("L s65 consolidation loan interest", st[2], 2097.64, 0.005); add("L s65 saving", a, 4050.86, 0.005)
    # ch24
    a, st = fut_hedge_outcome({"role": "user", "m": 3, "Q": 1500, "size": 100, "F0": 2415.60, "ST": 2302.00})
    add("Q&P 4 mirror contracts", st[0], 15, 1e-9); add("Q&P 4 mirror futures result", st[1], -170400, 0.01); add("Q&P 4 mirror net cost", a, 3623400, 0.01)
    return out


if __name__ == "__main__":
    bad = 0
    for label, got, want, tol in FIXTURES():
        ok = math.isfinite(got) and abs(got - want) <= tol + 1e-12
        bad += not ok
        print("PASS" if ok else "FAIL", f"{label}: computed {got:.6f}, paper {want}")
    print(f"{len(FIXTURES())} fixtures, {bad} failing; {len(SOLVERS)} solvers")
