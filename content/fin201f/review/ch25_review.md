# Chapter 25 review: options (course fin201f)

Fact-check of chapter 25, done against kb/FIN201_REVIEW_SPEC.md and the fact-checker role in kb/FIN201F_SPEC.md.
**What I read:**
- All 17 concept cards, 6 activities and 19 formulas in `ch25_meta.json`.
- All 248 questions in `ch25_q1`, `q2`, `q3`, `q10`, `q11`, `q20`, `q21` and `q30`.

**What I checked against:**
- The ground truth, `kb/fin201f/inventory_ch25.md`.
- The lecture `FIN_201_KG_07_Derivatives_and_Risk_Management.txt`:
  - s27–31 calls, puts and payoffs
  - s36–46 hedging and strategies
  - s49–50 pricing methods and bounds
  - s54–57 determinants
  - s58–66 binomial, replication and delta
- `Seminar_8_Options.txt`.
- The review lecture.
- The textbook's options chapter (ESO facts).
- The formula and N(x) table sheets (`img/formula_sheet_p2.png`, `img/table_sheet_p2.png`).

All my scripts are in `kb/fin201f/scratch/ch25_fc/`. Backups of the original parts files are in `backup/` there.

## What was checked

- **Every number, recomputed from the stem with my own code.** `lib.py` is independent of the writers' `check`
  strings. It contains:
  - a binomial tree using the professor's convention: u = e^(σ√ΔT), d = 1/u, a = (1 + EAR)^ΔT (or e^(rΔT) for a
    continuous rate), p = (a − d)/(u − d), discount at every step;
  - a one-step tree from given up and down prices, with Δ and B;
  - Black–Scholes with N(x) read from a rebuilt 4-dp table (13 entries checked against the table image) by linear
    interpolation, and again with d rounded to 2 dp as Seminar 8 does.

  `verify.py` recomputes every numeric answer, every step value and every error-library value for the 64 numeric and
  multistep questions, plus the key and listed distractors of every MC calc question. Result: **0 mismatches**.
  Every binomial key (u, d, a, p, each node payoff, each step-1 value, today's value, contract multiplier) matches.
  So does the official PRAC q15 answer: q25-003, $6,701.25.
- **Tolerances against a student who rounds intermediates to 4 decimals.** `stepcheck.py` and `stepcheck2.py` run
  every binomial question through four rounding habits and take the worst case for each step:
  - d = 1/rounded u;
  - d rounded from the exact value;
  - share prices and payoffs to the cent;
  - p left unrounded.

  Eleven questions rejected such a student, and their tolerances were widened (table below). Every widened tolerance
  still rejects every error-library value. For Black–Scholes I compared the interpolated and the 2-dp-rounded N(d).
  The MC Black–Scholes items (q25-3039, q25-3040) pick the same option either way.
- **Every MC key, and that every other option is clearly wrong.**
  - I read every conceptual option.
  - In every NOT/EXCEPT question the other options are really true.
  - All 7 keyed "None of the above" questions (q25-051, 090, 101, 1006, 2003, 2013, 3016) have no correct listed
    option.
  - The professor's determinants rule holds everywhere: time and volatility raise both calls and puts; r helps calls
    and hurts puts; dividends hurt calls and help puts.
  - The official keys match: q2 D (profit $4), q3 D (both more valuable), q15 $6,701.25.
- **Scope.**
  - Put–call parity is never needed. It appears only as a distractor, in q25-3010.
  - Early exercise at a binomial node appeared in q25-024 and q25-1027. Both are rewritten (see below).
  - No question uses the lecture's strangle (Oct $35 call + Oct $45 put).
  - The ESO questions are conceptual. q25-2046 is intrinsic value only. I checked the ESO facts against the textbook:
    a 10-year life, vesting of up to about three years, repricing, backdating.
- **Give-aways and duplicates.**
  - I scanned stems and explanations for positional references. Two explanations had one and are fixed.
  - No key is the longest option (only "None of the above" keys are).
  - The key positions are spread out (A 38, B 36, C 41, D 45, E 18).
  - No two numeric questions share identical givens.
- **Meta.** I recomputed every worked example on the concept cards:
  - payoff tables
  - covered call 50/56/$4 and protective put 50/55/$8
  - straddle break-evens
  - bounds ($16.15, $0.80)
  - one- and two-step trees ($3.74, $3.83, $383.03)
  - hedge ratio (Δ = 0.4444, B = −13.81, C = $3.97)
  - Black–Scholes ($4.29 call, $5.30 put)
  - volatility comparison ($12.11 and $21.65 calls)

  All are right.

## Changes

| Question | Problem | Fix |
|---|---|---|
| q25-024 | **Scope.** It asked for the value of an AMERICAN put on a two-step tree, checking early exercise node by node (key $6.06). No lecture, seminar or review example does this; slide 49 only says a tree "can model early exercise". | Rewritten as the same contract but EUROPEAN (S $50, K $52, 1 year, 2 steps, σ 30%, 5% EAR). **New answer $5.45** (5.4543; ±0.02 accepts 4-dp working 5.4531 and 3-dp working 5.431). New steps: u 1.236311, d 0.808858, a 1.024695, p 0.504938, P_dd 19.2874, P_u 0.9663, P_d 10.3039, P0 5.4543. New errors: no final discount 5.59, call instead of put 5.93, one step 7.01, full year in u 7.62, intrinsic 2.00. Solution, keystrokes and explanation rewritten. `also` c25-american-european removed. |
| q25-1027 | **Scope.** It asked for an American put's node value, continuation $5.40 against exercise $6.00. | Rewritten as a conceptual American-versus-European question taken from lecture s50 ("American puts: also P ≥ K − S"). Kodiak Mining at $44, American put K $50, 6 months, r 4%: the lowest no-arbitrage price is **$6.00**. Distractors: European bound 50e^(−0.02) − 44 = $5.01; strike compounded forward $7.01; $0.00; None of the above. Difficulty 3 → 2. |
| q25-3016 | Distractor $3.25 was explained as "discounting at a 12% required return", but the stem gives no 12%. | Replaced with $3.90 (the 65% real-world probability with no discounting). Explanation updated. Key "None of the above" (correct $3.47) unchanged. |
| q25-3006 | Distractor 0.5324 (a = 1 + 0.06 × 0.25) was only 0.0014 from the key 0.5310, so a student rounding to 3 dp could land on it. | Replaced with 0.7194 (the full-year a = 1.06 used for each step). Explanation updated. |
| q25-2017 | Asked about 6-month against 3-month EUROPEAN calls and puts. The key (both worth more) is the professor's rule, but the textbook calls a European put's response to time ambiguous. | The stem now says AMERICAN call and put, so the key holds under both sources. Explanation says why. |
| q25-2007 | The stem said the profit chart "rises … above the break-even of $58", which implies the rise starts at $58. A protective put rises from the $55 strike. | "flat at −$3 for every share price up to $55, then rises dollar for dollar, crossing zero at the break-even of $58". |
| q25-1005 | Explanation said "the first statement", a positional reference. | Names the statement instead. |
| q25-2022 | Explanation said "the first wrong choice", a positional reference. | Names the statement instead. |
| q25-003 (official) | 4-dp working gives $6,702.40–6,703.60, outside ±1. | Answer and contract step ±3; per-barrel step ±0.004. Nearest error is 17 away. |
| q25-012 | 4-dp working gives $462.30–462.38, outside ±0.1. | Answer and contract step ±0.3. Nearest error 11.42. |
| q25-013 | 4-dp working gives $9,527.50–9,535.00, outside ±2. | Answer and contract step ±6; C0-per-pound step ±0.0003. Nearest error 19.89 (see doubt 4). |
| q25-014 | 4-dp working gives $14,433–14,448 (gold at $2,400, so rounding u is magnified), outside ±2. Steps C_uu, C_u and C0 failed at ±0.05. | Answer and contract step ±22; C_uu ±0.35, C_u ±0.3, C0 ±0.22. Nearest error 2,453. |
| q25-015 | 4-dp working gives $275.25–275.69, outside ±0.1. | Answer and contract step ±0.3. Nearest error 2.72. |
| q25-023 | 4-dp working gives up to $450.40, outside ±0.2. | Answer and contract step ±0.35. Nearest error 13.31. |
| q25-3017 | 4-dp working gives $17,262.50–17,275.50, outside ±3. The per-ounce step failed at ±0.001. | Answer and contract step ±10; per-ounce step ±0.0025. Nearest error 28.87. |
| q25-3019 | The C_u and per-share steps (±0.005) sat at the edge for 4-dp working (deviation 0.0047). | Those two steps ±0.008. The answer stays ±3, because the nearest error is only 4.15 away. |
| q25-3020 | 4-dp working gives as low as $6,409.70, outside ±2. The p step sat at the edge (±0.0002). | Answer and position step ±3.5; p step ±0.0004. Nearest error 20.83. |
| q25-076 | Black–Scholes, deep out of the money. With d rounded to 2 dp (Seminar 8 method) the price is 0.6688 against key 0.72 (interpolated 0.71699), outside ±0.05. | Answer and C step ±0.06. The no-discount error 0.6311 stays outside. |
| q25-079 | Black–Scholes put. 2-dp d gives 5.6645 against key 5.83 (5.8284), outside ±0.1. | Answer and P step ±0.2. Nearest error 6.11 stays outside. |
| meta c25-binomial-two-step | `explain` told students that for an American option they should "compare each intermediate value with immediate exercise and keep the larger". This is a method the course never works. | Now: the lecture notes that a tree can also model early exercise at any step, but no worked example does this; the exam's binomial question prices a European option. |
| meta c25-speculation-strategies figure and activity a25-04 | Both reproduced the lecture's strangle legs (Oct $35 call + Oct $45 put). | Changed to Oct $44 call + Oct $36 put. |

## Checked and left alone

- **Official items q25-001 to q25-011.** All keys and answers confirmed. This includes:
  - q25-006, S8 ex2 replication: Δ 0.25, B −$4.09, C $0.91;
  - q25-007, the simple model: $3;
  - q25-008, S8 ex3 Black–Scholes: $0.58.
- **q25-1031 and q25-1032.** The task flagged these as early-exercise items. They are time-value questions and are
  correct. The real node-exercise items were q25-024 and q25-1027 (above).
- **Ross mirrors q25-053 to q25-074.** These are the textbook's certain-payoff method. Each carries the professor's
  "simplistic" caveat. q25-070 correctly gives $0 when no outcome beats the strike.
- **Conceptual mentions of early exercise.** I kept these because each only restates lecture s49 and none asks for a
  node calculation:
  - q25-099 option D ("the binomial model can value the right to exercise early");
  - q25-1028's $6.00 distractor, explained as a value only an American holder may take;
  - q25-1029's explanation;
  - the c25-american-european card.
- **q25-050** keeps the textbook answer (the call).
- **The hedging annualisation questions.** These use the lecture's 0.40/44.66 ≈ 0.9%, about 32% a year, and are
  checked by script.

## Doubts for the course owner

1. **The task's ids versus the real ones.** The brief named q25-1031/1032 for the early-exercise rewrite. The items
   that actually did node-by-node exercise were q25-024 (lead numeric) and q25-1027 (MC). I rewrote those two and left
   1031/1032, which are correct time-value questions.
2. **The lead's inventory still teaches early exercise.** `kb/fin201f/inventory_ch25.md` still says "American options
   compare with exercise value at every node". I did not edit the lead's inventory.
3. **Black–Scholes answers depend on how d is rounded.** Seminar 8 rounds d to 2 dp before reading the table. For deep
   out-of-the-money options this moves the price by several percent. q25-076 and q25-079 now accept both methods. The
   other Black–Scholes items already did.
4. **q25-013 (copper at about $4–6 a pound).** A student who rounds the share-price tree to whole cents gets $9,517.50
   and is marked wrong. The nearest error-library value (EAR treated as continuous, $9,511.58) is too close to widen the
   ±6 tolerance any further. Working to 4 dp is accepted.
5. **q25-006 (Seminar 8 ex2) has a degenerate p.** p = (1.10 − 0.90)/(1.10 − 0.90) = 1, because the risk-free return
   equals the up return. It is kept because it reproduces the seminar's numbers and answer.
6. **ESOs are a weight-1 concept** and are kept conceptual. The facts come from the textbook, since the lecture barely
   covers ESOs.
7. **The "none/all of the above (max 4)" warning** (46 questions) is ignored as instructed.

## Counts

- 248 questions checked.
- 2 answers or keys changed: q25-024 went from $6.06 to $5.45, and q25-1027 was rewritten. Both changes come from
  scope, not arithmetic errors. No existing key was wrong on its own terms.
- 17 other question fixes: 11 tolerance widenings, 2 distractor replacements, 2 stem fixes and 2 explanation fixes.
- 3 meta fixes.
- 0 questions deleted, 0 added.

Final validator: `OK -> content\fin201f\ch25.json`.
