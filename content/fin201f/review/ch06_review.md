# Chapter 06 review: loans, amortization, interest rates and inflation (fin201f)

Fact-check pass under `kb/FIN201_REVIEW_SPEC.md` and the fact-checker role in `kb/FIN201F_SPEC.md`. The ground truth
was `kb/fin201f/inventory_ch06.md`, checked against the 02C lecture text (yield-curve shapes and the three theories,
word for word) and the formula sheet picture (`formula_sheet_p1.png`, used for every `given` flag).

## What was checked

- All 12 concept cards, 6 activities and 17 formulas in `ch06_meta.json`. Every worked number on the cards was
  recomputed: the $10,000 three-pattern table, the 10% APR compounding table, 8.5% Canadian against monthly, the
  refinancing example, Fisher, the spot-rate PV ($1,114.10, single yield 3.954%) and the money-market forward rate.
- All 155 questions: `ch06_q1.json` (40) and `ch06_q2.json` (35) from the lead, `ch06_q10.json` (40) and
  `ch06_q11.json` (40) from the writer. The brief said 154; there are 155.
- Every numeric answer, step, solution line, keystroke line and error-library value of the 67 numeric/multistep
  questions. Every option of every MC calc question, and every figure quoted in MC explanations. I used my own
  formulas (`kb/fin201f/scratch/ch06_fc/recompute1.py`, `recompute2.py`, `tolerances.py`, `points.py`, `errtol.py`).
  After the fixes, every `check` matches its stored value, no error value falls within tolerance of its answer, and
  no error library has duplicate values.
- All 24 official answers match the sources: 70.89, 473.1904, 368.33, 7,121.89, 1,142.21, 13,057.22, 13.75,
  7.8431%, 3.6102%, 0.594597%/7.3732%, 6.7961%, 13.4225%/1.0551%, 396.02, 115.04/280.98 (contract payment carried
  forward), 16,538.04, 5.1267%, 1,505.36, 758.54, 0.7083%, 97,455.72, 11.3866%, 12.68%/12.55%,
  3.0225%/0.248452%, 0.662271%.
- Conventions in each stem: Canadian semi-annual against other loans, payment frequency, term against amortization,
  what is asked. For balances I also checked that the tolerance accepts both of the professor's methods (PV of the
  payments left, or FV of the loan minus FV of the payments made) when the stem gives a rounded payment.
- MC keys: the keyed option is right and every other option is wrong. "None of the above" is keyed in q06-069
  ($268,000), q06-1050 ($1,293.28) and q06-1067 ($1,799.88); in each, no listed option equals the true answer.
  Where it is not keyed, the true answer is listed.
- Positional references (none), keyed options that are clearly the longest, stems that give away another
  question's answer, and repeated givens.

No keyed MC answer and no final numeric answer was wrong.

## Changes

| id | issue | fix |
|---|---|---|
| q06-020 | The stem gives the rounded payment $758.54. PV of 324 × 758.54 = $97,455.82, outside the ±0.05 tolerance of $97,455.72, so a student who used the given payment was marked wrong | Tolerance (answer and balance step) ±0.15; a solution line now states both rounded-payment results |
| q06-015 | With the payment rounded to $396.02, the PV way gives $16,537.87 (outside ±0.10) and the FV way gives $16,538.09 | Tolerance (answer and step) ±0.20; solution line added |
| q06-1027 | The FV way with the given $504.65 gives $13,342.62, outside ±0.05 of $13,342.44 | Tolerance (answer and step) ±0.20; solution line added |
| q06-052 | The four method/rounding variants span $1,638,041.35 to $1,638,042.17; ±0.50 was borderline | Tolerance (answer and balloon step) ±1.00 |
| q06-017 | Multistep: the "balance today" step accepted only the PV way; the FV way with the given $1,759.69 gives $336,748.18 | Step tolerance ±1.00 (the final payment, $1,505.36 ± 0.02, already accepts both) |
| q06-048, q06-049 | Multistep: with the payment rounded to $2,005.39, the intermediate values move by $0.4–0.7, outside ±0.50 | Those step tolerances ±1.00 (the answers in points are unaffected) |
| q06-1076 | Flagged pair: the linear shortcut 3R3 − 2R2 = 6.1000% sat next to the key 6.1142%. A correct calculation with 1.047³ cut to 1.147 gives 6.047%, nearer the wrong option | Distractor replaced by 6.6131% (subtracting the growth factors instead of dividing); explanation updated |
| q06-1077 | Same problem but worse: linear shortcut 5.1000% against the key 5.1062% | Distractor replaced by 5.2365% (halving the two-year total instead of taking the square root); explanation updated |
| q06-1025 | "None of the above" next to the key $17,891.13 (PV way with the rounded $549.16). The FV way gives $17,891.40, so a careful student could defend "None of the above" | That option replaced by $19,769.76 (the remaining payments not discounted); explanation now says both methods agree up to rounding |
| q06-1074 | The keyed reason ("year-2 interest also accrues on year-1 growth") is only the compounding part. The main reason R2 − R1 fails is that R2 is earned in both years (F ≈ 2R2 − R1) | Keyed option reworded to "R2 is earned in both years, with compounding" (same position); explanation rewritten |
| q06-029 | Stem said the APR is "about 15.19%", which gives away q06-028's answer (15.1894%) | Stem now says only that the disclosed APR is lower than the 16.4% effective cost |
| q06-1013 | Solution, keystroke and explanation said 44.30 months (−ln 0.71875 written as 0.330993); the answer 44.20 was right | Text corrected to 0.330242/0.0074720 = 44.20 months |
| q06-1037 | Solution said EAR 8.0306% and weekly 0.1488% (keystroke 0.001488); the answer 0.1487 was right. Two error entries both had the value 0.15 (APR/52 and quarterly rate/13 are the same number) | Text corrected to 8.0311%, 0.1487%, 0.001487; duplicate error `quarterly-as-weekly` removed |
| q06-1045 | Solution, keystroke and explanation said 0.5181%; the correct value is 0.518239%, so the answer 0.5182 was right | Text corrected to 0.5182% |
| q06-1064 | Solution said $1,224.87 and $1,127.22 (1.021⁴ written as 1.086631); the answer $1,127.09 was right. The stem did not state the deposit's compounding | Solution and keystrokes corrected ($1,224.79, 1.086683, $1,127.09); stem now says "compounded annually" |
| q06-1065 | Solution said 374.14 + 4,814.38 = $5,577.63; the answer $5,577.69 was right | Solution and keystrokes corrected to 374.13 + 4,814.45 = $5,577.69 |
| q06-1066 | Solution said 3.4750%; the answer 3.4716% was right | Solution corrected |
| q06-1078 | Solution said 1.063/1.022 − 1 = 4.0212% (keystroke 1.040118); the answer 4.0079% was right | Solution and keystroke corrected to 1.062961/1.022 − 1 = 4.0079% |
| q06-1079 | Solution said 1.0214384 and 3.3306%; the answer 3.3336% was right | Solution corrected to 1.0214521, 0.0164395, 3.3336% |
| q06-1032 | Explanation gave 0.6044% (truncated); 1.075^(1/12) − 1 = 0.60449% | Corrected to 0.6045% |
| q06-1050 | Keyed "None of the above" with an APR/12 distractor ($1,295.65) only $2.37 from the true answer, and the stem did not say the refinanced loan is still a Canadian mortgage | Stem now says "refinances the balance as a new Canadian mortgage at 3.6% per annum" |
| q06-1067 | Spot rates given without "per annum" | Added |
| q06-1080 | Keyed option (59 characters) much longer than the others (28–37) | Trimmed to "It is cash paid out by the borrower" |
| meta c06-refinancing | The definition said the most worth paying for points is the PV of the payment savings over the holding period. That is true only for the full amortization; if you sell early, the lower balance repaid at sale also counts (q06-049 is built that way, and its `forgot-balance` error is exactly the old card's rule) | Definition now includes the lower balance repaid at sale |
| meta c06-loan-payment | `given: true` while the formula shown first was the rearranged PMT form, which is not printed | Formula now leads with the printed annuity form, then "so PMT = …" |

Totals: 155 questions checked; 0 keys or final answers changed; 24 questions edited (7 lead, 17 writer) plus 2 meta
cards; no questions deleted or added. Validator: `OK -> content\fin201f\ch06.json` (the "none/all of the above"
warning, 13 uses, is ignored as instructed).

## Left alone, with reasons

- Continuous compounding (q06-026, q06-041, formula `f06-continuous`) is textbook-only, not in the lectures. The
  inventory keeps it as a minor part of `c06-apr-ear`, and both questions say it is the textbook's extension.
- Several official multi-part questions repeat an earlier part's answer in a later stem: q06-005/006 give q06-004's
  $7,121.89, q06-014 gives q06-013's $396.02, q06-020 gives q06-018's $758.54. The professor's papers do the same,
  so I kept them.
- q06-1069 explains an inverted curve by expected falling short rates (expectations theory). The lecture slide gives
  "high demand for short-term funds", which is the key in q06-064. Both readings are standard and neither question
  offers the other's reason as a distractor.
- q06-1060's distractor "The nominal rate would be applied twice to the real flows" is worded close to the
  explanation's "removes inflation twice". As written it is false (the rate is applied once), so I kept it.
- q06-043/044, q06-048/049 and q06-050/051 share a scenario on purpose (textbook problem pairs). No stem gives
  another question's answer.
