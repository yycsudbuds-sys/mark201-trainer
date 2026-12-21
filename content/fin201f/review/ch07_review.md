# Chapter 07 review: bonds (fin201f)

Fact-check pass under `kb/FIN201_REVIEW_SPEC.md` and the fact-checker role in `kb/FIN201F_SPEC.md`, against
`kb/fin201f/inventory_ch07.md`, the lecture deck `FIN_201_KG_03_Bonds_3.txt`, the handwritten lecture pages of
17 Sept (`FIN_201_handwritten_KG_20260917_bonds2_p1`–`p3`), the Midterm 1 practice paper and its handwritten key
(`mid_1_practice_handwritten_solutions_p2`, `p3`), the KG12 review lecture (s30), the first-midterm review sheet,
the week-4 revision seminar (duration, pages 39–50), the textbook chapter (CTQ list) and the formula sheet picture
(`formula_sheet_p1.png`, used to check every `given` flag).

## What was checked

- All 14 concept cards, 4 topics, 6 activities and 13 formulas in `ch07_meta.json` (every card example recomputed:
  $6,517.08 strip; YTM 5.11% APR / 5.18% EAR; 6.4% par bonds ±2 points; D* = 12.39 and the ±24.78% duration
  estimates; 3.0378% monthly-APR conversion; D* = 1.84). All `given` flags match the formula sheet.
- All 159 questions: `ch07_q1.json`, `ch07_q2.json` (lead), `ch07_q10.json`, `ch07_q11.json` (writer 1),
  `ch07_q20.json` (writer 2).
- Every answer, step and error-library value of the 40 numeric/multistep questions, and the key and every distractor
  of the 25 MC calc questions, recomputed with my own bond functions (`kb/fin201f/scratch/ch07_fc/recompute.py`,
  written from the stems, not from the `check` strings). No answer, step or error value was wrong. Error checks were
  also matched against the mistake each one names.
- Official answers against the handwritten key and the slides: q07-001 C, q07-002 D, q07-003 A ($500),
  $8,989,381.36, 107.019692, $30,000, 8%, $103, −$339,000, $300, 150 (and 120), the curves crossing at 5%/100,
  D = 1.5 vs 2, 1.891 years, 10 years.
- Every stem for coupon frequency, how the yield is quoted (APR vs effective), face value and time to maturity;
  every duration stem for which duration and the size of the yield change.
- MC keys against the lecture first, then the textbook. In every "None of the above" question (42; keyed 4 times:
  q07-018, q07-039, q07-1041, q07-2015) no listed option is correct when NOTA is keyed (coupon 9%/YTM 6.5%;
  $372,504.18; −7.44%), and a correct option is present when it is not.
- Current yield appears only as a wrong option or an error value (q07-017, q07-2001, q07-022), as the inventory requires.
- Positional references, keys that are the longest option, duplicated scenarios, and stems that give away another
  question's answer (script `audit.py` plus a number-overlap scan).

No keyed MC answer and no numeric answer was wrong.

## The two flagged items

- **q07-2036 (immunization, "choose assets more convex than liabilities").** Confirmed against the handwritten page
  `FIN_201_handwritten_KG_20260917_bonds2_p3.png` ("Why is convexity good?"): the red "choose assets" price-yield
  curve touches the blue "liabilities" curve at the same B and y and lies above it on both sides. The key stands.
  The stem now says the fund matched **value and** duration (the sketch has the same B, and the key needs it), the key
  now reads "it ends up ahead of the liabilities whichever way yields move", and the explanation describes the sketch.
- **q07-2038 (callable bond and convexity).** The old key's "cap the price" mechanism went beyond the lecture. The
  question was rewritten inside the lecture: same-duration government bond against callable bond, yields fall sharply,
  which is less likely to show positive convexity. Key: the callable bond, because the issuer calls it when yields fall
  (a fact from slide 26 and the bond-features card), which limits its price rise. The explanation quotes slide 68
  ("positive for most bonds, when there are no embedded options"). The convexity card's `contrast` now states the
  same, so the question can be answered from the card.

## Changes

| id | issue | fix |
|---|---|---|
| q07-014 | Stem printed "A's Macaulay duration is 1.5 years", the answer to q07-013 | Durations removed from the stem ("Compare their Macaulay durations: what does this tell you?"); options and key unchanged |
| q07-029 | Same bond, quote, face and answer ($9,791.20) as the c07-bond-markets card example, which the inventory reserves for the card | New quote: 3.5% GoC, bid 98.3720 / ask 98.4410, $25,000 face → $24,610.25; steps, errors (bid $24,593.00, per-$1,000 $2,461.03), solution and keystrokes redone |
| q07-031 | Same quote as q07-030 | New quote: 4.25% GoC, bid 106.4180 / ask 106.4870, $20,000 face → $13.80; errors 1.38 and 1,380 |
| q07-035 | Answer (−20.77%) printed in the interest-rate-risk and convexity cards and in q07-037's stem | New bonds: 7.2% par bonds, 3 and 22 years, +2 points → −18.73% (Long at $812.66; Short −5.14%); errors −0.22 (2 bp), −18.60 (annual), +18.73 (sign) |
| q07-036 | Answer (+3.79%) printed in the card and in q07-037's stem | New bond: 3-year 5.8% at par, −2 points → +5.62% ($1,056.20); errors −5.62, +2.89 (N = 3) |
| q07-039 | Stem printed J's −17.61%, the answer to q07-038 | New pair: P 3% and Q 9%, 15 years, 6% APR: P −19.59%/+25.78%, Q −16.04%/+20.55%. Key (NOTA) unchanged |
| q07-019 | Same bond and jump as q07-020 | Now a 7% 20-year bond and a jump to 13% (options and explanation updated) |
| q07-034 | Same bonds as q07-032/033 | Now Bonds M (7.4% coupon, 6.2% YTM) and N (6.2%, 7.4%), 15 years, $1,000 face |
| q07-024, 026, 028, 032, 033 | Yield given as a bare "4.9%", "5.6%"… on a semi-annual bond: an EAR reading gives a different price | "(APR)" added |
| q07-035, 036, q07-2015 | "Rates rise/fall by 2 (1) points" on par bonds without saying how yields are quoted | "(APRs)" added |
| q07-042, 043 | Face value not stated (the coupon in $ depends on it) | "$1,000-face bond" added |
| q07-049 | Key rests on the government bond having the lower coupon, which the stem did not give | Stem adds "both issued at par this week", so coupon = yield and the government coupon is lower |
| q07-066 | "What is the fund's duration?" with modified durations given | "What is the fund's modified duration? Answer to two decimals." |
| q07-1037 | Distractor "Its coupon rate is lower than the market yield on similar bonds" is also correct by the lecture's own rule (coupon 0% < yield → discount) | Replaced with "Zeros are only ever issued by riskier, lower-rated borrowers" |
| q07-1019 | Key "Holders need compensation for early repayment" was vague (early repayment sounds good for holders) | Key now "Holders lose out when the issuer repays early after rates fall" |
| q07-1005 | Explanation cited a statement ("quotes are clean prices per 100 of face") that is not among the options | Explanation now names the three true options |
| q07-1003, q07-1034, q07-2008, q07-2024, q07-2037 | Explanations referred to option positions ("the last figure", "the first two statements", "the second pair", "the third") | Rewritten to name the figure or idea |
| q07-015 | Solution line gave Σ(years × PV) = 199,767.82 (from rounded PVs); step value is 199,767.81 | Solution says 199,767.81 |
| q10, q11 (writer 1) | Key in position A in 14 of 48 MC (all five-option) | Key swapped with another option in 11 questions (q07-1006, 1009, 1011, 1022, 1027, 1028, 1032, 1038, 1044, 1050, 1051); "None of the above" kept last. Keys by position A–E now 10/9/10/10/9. No explanation depended on order (checked) |
| meta c07-credit-ratings | Example called the firm "BB-rated" and then had its rating "cut from BBB− to BB+" | Downgrade now applies to "another issuer" |
| meta c07-convexity | `contrast` said only that callable bonds "can lose" convexity | States the lecture's condition ("when there are no embedded options") and why a call limits the price rise |
| meta f07-rate-convert | Trap said halving an EAR "understates the price discount": it overstates R and so understates the price | "Halving an EAR gives too high a six-month rate and so too low a price" |

Scripts: `kb/fin201f/scratch/ch07_fc/fix.py`, `fix2.py`, `fix3.py`, `fix4.py` (the edits; running them again gives
the same result), `reorder.py` (the one-off option swap; it records its moves in `reorder.done` and refuses to run
twice), `recompute.py` (independent recomputation), `audit.py`, `dump.py`. The untouched originals are in
`kb/fin201f/scratch/ch07_fc/orig/`.

## Left alone (borderline), with reasons

- **Card examples reuse official worked examples.** The cards teach with the professor's own examples (XYZ bond =
  q07-005, $10M review bond = q07-004, accrued interest = q07-008, $20M/6.78 = q07-009, two tenors = q07-011,
  Cartman = q07-015). These are the slides the student studied, so this is deliberate and was kept. Only generated
  questions that duplicated card examples were changed.
- **q07-037** keeps the 6.4% ±2-point numbers that the interest-rate-risk and convexity cards also use. It asks only
  for the interpretation, and no other question now asks for those numbers.
- **q07-032/033 share Bond X and Bond Y** (textbook Q&P 18 parts a and b). Neither stem gives the other's answer.
- **Close MC calc distractors:** q07-1040 ($93.60 against $93.68 for annual periods) and q07-1048 ($94.58 against
  $94.65). They differ by 7–8 cents, more than a $0.05 tolerance, and are genuine annual-vs-semi-annual mistakes.
- **q07-009 and q07-010** (official) say only "duration". Per slide 64 this means modified duration; official wording
  kept.
- **Keyed "None of the above" rate:** 4 of 42 (about 1 in 10, against the spec's 1 in 5). All verified; not changed.
- **Writer 2 key positions (q20):** in its 22 five-option MC the key sits in position E only once, and position B
  holds 7 of the 16 four-option keys. This was outside the reorder brief and was not changed.
- **Inventory now stale** in `kb/fin201f/inventory_ch07.md` §6 for q07-029 (9,791.20), q07-031 ($7.80), q07-035
  (−20.77%) and q07-036 (+3.79%). The fact-checker writes only parts files and this review, so the inventory was not
  edited. The new values are in the table above.
- No chapter 7 solutions manual is in kb. Textbook look-alikes and CTQ keys were checked against the textbook's
  section text and by recomputation.

## Final counts

159 questions checked (none added or deleted). Keys or numeric answers found wrong: 0. Questions edited for
content: 29. Four of them (q07-029, 031, 035, 036) got new numbers and so new answers. The other 25 had stems,
distractors, key wording or explanations fixed (table above). Option-order-only changes: 11. Meta fixes: 3.
Validator: `OK -> content\fin201f\ch07.json` (only the NOTA-count warning, which can be ignored).
