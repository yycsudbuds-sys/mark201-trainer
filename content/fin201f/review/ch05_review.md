# Chapter 05 review: time value of money (fin201f)

Fact-check pass under `kb/FIN201_REVIEW_SPEC.md` and the fact-checker role in `kb/FIN201F_SPEC.md`, against
`kb/fin201f/inventory_ch05.md`, lecture decks 02A and 02B, the Midterm 1 review, the KG12 review lecture (s30), the
Midterm 1 practice paper, the week-4 revision seminar, the handwritten extra-help page 0917 p2 and the formula sheet
picture (`formula_sheet_p1.png`, used to check every `given` flag).

## What was checked

- All 12 concept cards, 6 activities and 18 formulas in `ch05_meta.json`.
- All 158 questions in `ch05_q1.json`, `ch05_q2.json`, `ch05_q3.json` (lead) and `ch05_q10.json`, `ch05_q11.json`
  (writer).
- Every numeric answer, step value and error-library value of the 66 numeric/multistep questions, and every option
  of the 24 MC calc questions, recomputed with my own formulas (`kb/fin201f/scratch/ch05_fc/recompute.py`, final run:
  0 mismatches). The figures quoted in the other MC questions (doubling times, implied rates, the $1M against $600k
  growing comparison, the deferred-annuity values) were recomputed too.
- Timing in every stem: when the first cash flow arrives, ordinary against due, the number of periods a deferred
  stream is discounted (K = first payment date − 1), CF1 against a cash flow just paid, and rate per period against
  N. All stems state enough for one answer, apart from the one fixed below (q05-102).
- MC keys: the keyed option is right and every other option is wrong. In every "None of the above" question
  (40 in all, keyed 4 times: q05-031, q05-087, q05-101, q05-1029), no listed number matches the true answer when
  NOTA is keyed (9.18%, $40,487.86, $6,339.08, $7,493.90), and a real correct option is present when it is not keyed.
  No distractor lies within tolerance of its key, and no error-library value lies within the answer tolerance.
- Official answers match the sources: $1157.63, $1159.27, $924,556.21, DF 0.888996 / $8,889.96, 4.1093%,
  14.4714%, 3.802 years, $2.477906M, $2,561,983.47, $481,592.79, $2.50 per quarter, $4492.54, $368.33, $6,464.67,
  $6,111.23, $454,513.04, $110,000, $853.77, $1,056,987.91, $333.33, $26.47, $777,492.62.
- Positional references, keys that are the longest option, duplicated stems, and stems that give away another
  question's answer.

No keyed MC answer and no final numeric answer was wrong.

## Changes

| id | issue | fix |
|---|---|---|
| q05-093 | Two steps were wrong: the "ordinary annuity factor" was 0.292261 (check `(1-v^48)/0.066/12`, which divides by 12 a second time) and the "annuity-due factor" was 0.293868. The solution line said `46,000 = PMT × 0.293868`. The final payment $1,087.03 was right | Steps now show the real factors, 42.085590 and 42.317061, with corrected checks; the solution reads `PMT = 46,000/42.317061 = $1,087.03` |
| q05-070 | The stem printed all four present values from q05-069, including the answer it asks for (B at 14% = $19,225) | The stem now says only that A is worth more at 4% and B is worth more at 14%. One distractor was reworded to match ("the 4% ranking must be wrong") |
| q05-1008 | The keyed "NOT correct" statement, "its future value after N years is PMT/R × (1 + R)^N", can be defended: by V_B = V_A(1 + R)^(B − A), the value at N of the whole stream (payments received and reinvested, plus the payments still to come) is exactly PV × (1 + R)^N | Keyed statement replaced by one that is plainly false: "With the first payment one period away, it is worth (1 + R) × PMT/R". Explanation rewritten |
| q05-1024 | Distractor "Interest is added once to the ordinary perpetuity value" is also a true reason: (1 + R)PMT/R = PMT/R + PMT | Replaced with "One extra payment is added at the far end of the stream" |
| q05-102 | "You are 40 today" could mean any day in your 40th year, which makes K = 24 uncertain | Stem now reads "Today is your 40th birthday" |
| q05-011 | Two options said the same thing ("R = 18% and N = 36" and "R = 18% and N = 3 × 12") | The second one is now "R = 19.56% and N = 36" (the effective annual rate paired with months). Explanation says 19.56% would need N = 3 |
| q05-1005 | The explanation said $2,721.66 comes from "discounting the time-0 amount as if it were at time 1". That number actually pushes every cash flow one year later | Explanation corrected |
| q05-048, q05-055 | Answers in $ million had a tolerance of ±0.0005, so "$2.48 million" or "$15.93 million" (correct work, rounded to 2 dp) was marked wrong | Tolerance ±0.005 on the answer and on the steps. The nearest error values are 0.03 and 0.8 away, so none is accepted by mistake |
| meta c05-solve-periods | The example ("at 5.7%, doubles in 12.504 years and quadruples in 25.008") was word for word the answer to q05-043 | Example changed to 9%: 8.043 and 16.086 years (no question uses 9%) |
| meta c05-annuity-pv | The figure ($3,900 at 6.5% for 15/40/75 payments and forever) printed all four step values of q05-071 | Figure changed to $2,500 at 8%: N = 10 → $16,775.20, 30 → $28,144.46, 60 → $30,941.38, forever → $31,250.00 |

Scripts: `kb/fin201f/scratch/ch05_fc/apply_fixes.py` (the edits; running it again gives the same result),
`recompute.py` (independent recomputation), `dump.py` (readable listing).

## Left alone (borderline), with reasons

- **Rate of keyed "None of the above".** 40 MC questions end with "None of the above" and 4 of them key it (1 in 10).
  The spec suggests about 1 in 5. Every one was verified correct, so nothing was changed. The course owner may want
  a few more keyed NOTA questions so students do not learn to dismiss it.
- **q05-097 (retirement plan, official).** The seminar text extraction for "Step 3: add up the three components at
  t = 0" appears to add the growing perpetuity's year-15 value ($3,096,672.47) without discounting it. That total is
  $3,209,849.52. The key, $1,056,987.91, discounts PV_15 by 180 months, which is the correct finance. The undiscounted
  total is in the error library. A student who copied the seminar slide may expect the other number.
- **q05-064.** Keeps the textbook answer: the future value of a perpetuity is not defined. None of the distractors
  gives the "value at date N = PV × (1 + R)^N" reading as a correct statement, so the key stands.
- **q05-015 and q05-026** both use the lecture's $100 at 10% example, and $90.91 appears in q05-026's options. This
  is the canonical slide-12 example, and the concept card shows it as well.
- **q05-023/024 and q05-062/063** share a scenario on purpose (textbook CTQ 6/8/9 and Q&P 10/11). Neither question
  gives the other's answer.
- **q05-095, q05-1019, q05-1023.** At monthly rates, the due and ordinary option values are only 0.4% to 1% apart.
  They are genuine misconception values and differ to the cent, so they were kept.
- **q05-068** opens "Suppose instead …". This is the lecture's own wording and was kept.
- **c05-deferred example** uses the setup of q05-098 ($5,200 from year 7 to year 22 at 7.6%) but not the answer.
  Kept.
- There is no solutions manual for textbook chapters 5 and 6 in kb, so the textbook look-alikes were checked by
  recomputation only.

## Final counts

158 questions checked (unchanged; none added or deleted). Keys or final answers changed: 0. Step values corrected:
2 (both in q05-093). Other question fixes: 8 questions (q05-070, q05-1008, q05-1024, q05-102, q05-011, q05-1005,
q05-048, q05-055). Meta fixes: 2. Validator: `OK -> content\fin201f\ch05.json` (only the NOTA-count warning, which
can be ignored).
