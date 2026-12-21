# Chapter 16 fact-check: Capital structure and leverage (fin201f)

Reviewer: fact-checker (Opus), 2026-12-21. Files edited: `content/fin201f/parts/ch16_meta.json`, `ch16_q1.json`,
`ch16_q2.json`, `ch16_q3.json`, `ch16_q10.json`, `ch16_q20.json`, `ch16_q21.json` (`ch16_q11.json` unchanged).
Scripts: `kb/fin201f/scratch/ch16_fc/` (`recompute.py`, `scan.py`, `apply_fixes.py`, `dump.py`).

## What was checked

- All 211 questions (16 official, 74 numeric/multistep, 137 MC) and the 14 concept cards, 6 activities and 17 formulas.
- **Numbers**: `recompute.py` recomputes every numeric answer and every error-library value from the stem's givens
  with my own formulas (unlever / MM II / WACC / recap functions written from the formula sheet, not the writers'
  `check` strings), and checks that no error value falls inside the answer's tolerance. Result: 74 of 74 answers and
  all error values agree; 0 mismatches. Cross-checks built in: WACC = k_U (1 − T D/V) for every recap and WACC
  question, ROE = MM II k_E for the practice-final and look-alike recap questions, break-even EBIT = k_D × V, both
  Seminar 9 routes to PSP's V_U. MC calc keys and every distractor were recomputed too (29 questions).
- **Official answers** reproduced: PRAC q14 $6M, $36M, 8.1667%; REV s31 k_E 10.6667%, WACC 7.6117% (before 7.84%,
  k_U 8.615385%); L09 s37-38 / HW 1119 $103.5M, 9.692737%, 11.61417%, 8.381643%; S9 Ex 1-3 (16.67%, 14%, $2M,
  $2.4M, 18%, 12.5%, 11.12%, $110,500). Wording of PRAC q5/q14 and REV s31 checked against the source files.
- **Keys** checked against L09 (read slides 31-55 again for bankruptcy, agency examples 1-4, asymmetric information,
  pecking order, debt focuses managers, optimal D/E factors, summary of theorems), then the textbook.
- **Scope**: no question on the bankruptcy process (TB 16.10), the 2017 US tax act, personal taxes or Miller.
  q16-1030 is self-contained (R_F 3%, market premium 6%, no tax, risk-free debt are all in the stem).
- **Given flags** checked against `img/formula_sheet_p2.png`: WACC, MM II with tax, the k_U unlevering formula and the
  three beta formulas are printed; everything else is memorise. Flags were right.
- Positional references, "the other N" counts, key-length giveaways, duplicate scenarios and stems that leak the answer
  (`scan.py` plus reading every question).

## Changes

| Id | Issue | Fix |
|---|---|---|
| q16-019 | Tolerance ±$5 rejected Seminar 9's own route (S9 divides by k_U rounded to 10.59%, which gives $110,482) | Tolerance → ±$20; explanation says the rounded route is accepted |
| q16-024 | Distractor "Break-even EBIT never depends on the amount of debt" is arguably true under MM pricing (EBIT* = k_D V) | Replaced with "Each plan's interest bill equals its EBIT at break-even" |
| q16-065 | Explanation said Heron's stock "should fall to $1,300,000", which assumes Osprey's price stays put (q16-064 says both prices move) | Made the assumption explicit |
| q16-079 | Distractor "It lets the firm buy more assets than it could otherwise" is a defensible lay meaning of leverage | Replaced with "It raises the firm's EBIT in good and bad years"; explanation updated |
| q16-086 | Stem said the issue is "making its debt safer", which gives away the answer (bondholders gain) | Clue removed |
| q16-1011 | Explanation mislabelled the distractors ($12,000 and $13,333 described wrongly) | Rewritten: $12,000 uses the levered share count, $13,333 divides by the remaining shares |
| q16-1015 | Stem said shares are repurchased "at $40", which hands over the answer (price after = $40) | "at $40" removed |
| q16-1023 | Distractor "P 17.5%, Q 16.0%" claimed to use D/E = 1, but D/E = 1 gives P 19.0% | Option → "P 19.0%, Q 16.0%" |
| q16-1027 | Key said equity absorbs "all" the asset risk; true only if β_D = 0, which the stem does not state | "(nearly) fixed … bears the asset risk" |
| q16-1044 | Positional reference ("The first option swaps them") | Names the swapped statement |
| q16-2002 | Key "The risk premium for debt is multiplied by (1 − T_C)" reads as the bondholders' premium | "The premium for financial risk …" |
| q16-2010 | Firm "Tamarack Timber" easily confused with Tamarack Outfitters (q16-056 to 059, different numbers) | Renamed Spruce Hollow Timber |
| q16-2013 | **Duplicate**: same Hartley Dairy numbers and same question (k_E afterwards) as q16-2011 | New scenario (Cobble Creek Creamery: D 25, E 75, k_D 5%, k_E 12%, T 28%, +$15M debt; k_E 13.18%, not listed). Distractors 13.35% (no shield), 15.14% (relevered old k_E), 14.16% (no 1 − T), 12.00% (old); key stays "None of the above" |
| q16-2014 | Distractor 6.03% matched no misconception | Replaced with 8.14% (old 20/80 weights with new k_E 9.48%); explanation lists it |
| q16-2017 | Option "The WACC falls because debt is cheaper" gives the wrong reason (cheaper debt alone does not lower the WACC, MM no tax), so a careful student could call it NOT true too; explanation said "the other four" (there are three) | Option → "The WACC falls because of the interest tax shield"; count fixed |
| q16-2020 | Asked for "the professor's order of steps" but the key leaves out step 1 (WACC before), so "None of the above" was defensible | Stem now starts "After working out the WACC before the change…"; one distractor replaced by a wrong order (relever before the new D and E) |
| q16-2032 | Stem began "Using the same facts as before" (questions are served independently) | Stem restates the facts fully |
| q16-2032 | Explanation said the bet "moves $6.8M from bondholders to shareholders"; shareholders gain only $4.4M, $2.4M is destroyed (negative NPV) | Explanation corrected |
| q16-2033 | Explanation positional and wrong ("Bait and switch is the second item"; it is the first) | Rewritten to name each distractor's idea |
| q16-2035, q16-2053 | "The other four" with three other statements | Count fixed |
| q16-2041 | Solution said the firm "is already past its optimal leverage"; one $40M step only shows it overshoots | "this extra debt takes the firm beyond its optimal leverage" |
| q16-2042 | Explanation did not cover the $286M distractor | Added (leaves the shield out) |
| q16-2043 | Option "Plenty of taxable profit to shield" (keyed as pointing to more debt) clashes with L09 s53 "past profitability → lower D/E" | Replaced with "Predictable, regulated demand" |
| q16-2046 | Near-duplicate of q16-092 (optimum where marginal shield = marginal distress cost) | Rewritten as the lecture's definition of the trade-off theory (L09 s52), still `define` |
| q16-2048 | Near-duplicate of q16-089 (order of financing) | Rewritten: the motive behind the pecking order ("maintaining information asymmetry", L09 s46-47), still `define` |
| meta c16-wacc-leverage | Definition said the WACC falls "towards k_D (1 − T_C)", but the card's own formula k_U (1 − T_C D/V) bottoms out at k_U (1 − T_C) | Kept the lecture's words, marked as the lecture's wording; trap explains they describe direction and must not be used as a value |
| meta c16-eps-ebit, c16-mm1-no-tax, c16-mm1-tax | Card examples used the same firms and numbers as generated questions (Larchmont q16-020/022, Maplecrest q16-038/039, Tamarack q16-056/057/058), so they gave the answers away | New example numbers (Quarry Hill, Wapiti Tools, Larch Point), recomputed |
| meta c16-beta-leverage | Said β_E ≈ β_A (1 + D/E) is printed on the sheet; the sheet prints the general form | Wording corrected |

No keyed answer was wrong. No question was deleted or added (q90 not needed); every concept still meets coverage.

## Left alone (with reasons)

- **"WACC falls towards the after-tax debt rate"** (q16-2005, q16-2006, activity a16-02, the meta's comparison table):
  the lecture states it (L09 s31 graph and s55 summary), so the questions follow it. Mathematically, with debt fixed,
  the MM-with-tax WACC tends to k_U (1 − T_C), not k_D (1 − T_C). The card now says this. No numeric question depends on it.
- **"Return on equity"** = NPAT / market value of equity (PRAC q14c, look-alike q16-2010), which equals the MM II k_E.
  The textbook ROE questions (q16-033/034) state market-to-book 1, so book and market equity agree there.
- **Past profitability**: L09 s53 lists "past profitability → lower D/E" under the optimal-D/E factors, while the
  textbook's trade-off theory says taxable profits favour debt. q16-2050 keys the pecking order and its distractor
  describes the textbook trade-off view, which is defensible under both sources. Activity a16-04 keeps both items
  ("large taxable profits to shield" → higher, "strong past profitability, so debt is not needed" → lower). The wording
  separates them, but a student could hesitate.
- Similar concept checks at different angles kept: q16-086 / q16-2037 (equity issue in distress), q16-082 / q16-2030
  (who bears distress costs), q16-091 / q16-2054 (equity issue as an overvaluation signal). Neither answers the other
  any more, now that q16-086's clue is gone.
- "None of the above" is keyed in 7 of 59 questions that offer it (about 12%, below the paper's roughly 1 in 5). Not rebalanced.
- Writer 1's files use ASCII "x", "-" and "beta_E" instead of ×, − and β. Cosmetic, left.
- Validator warning "59 questions use none/all of the above (max 4)": ignored as instructed.

## Counts

211 questions checked · 0 wrong keys found · 1 tolerance changed (q16-019) · 24 other question fixes (2 rewritten
near-duplicates, 1 duplicate scenario replaced, the rest stems, options and explanations) · 6 meta fields corrected in
5 concepts · 0 deleted · 0 added.
Validator (`python tools/validate_fin201.py 16 fin201f`, full mode): `OK -> content\fin201f\ch16.json`.
