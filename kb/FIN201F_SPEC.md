# Imperium — FIN 201 FINAL content spec (course id `fin201f`)

This is a delta over `kb/FIN201_CONTENT_SPEC.md`. **Read that file first**: the JSON schema (meta, questions,
numeric questions with `check`, `steps`, `solution`, `keystrokes`, `errors`), the angle list, the quality rules
and the shared error ids all apply unchanged. Everything below overrides it where they differ.

## The exam (from the professor's "Final Practice Examples", the outline and the review lecture)

- University of Alberta FIN 201, Fall 2026. Final exam: on paper, closed book, **2 hours, 100 marks**,
  formula sheet and table sheet provided (`kb/fin201/img/formula_sheet_p1.png`, `_p2.png`, `table_sheet_p1.png`,
  `_p2.png`; text in `kb/fin201/common_formula_sheet_2025_1.txt` is garbled, so look at the pictures).
  Calculator allowed (TI BA II Plus recommended).
- **Cumulative: about 20% first part (Midterm 1 topics), 20% second part (Midterm 2 topics), 60% final part**
  (derivatives, cost of capital, capital structure, raising capital, personal finance).
- Question styles, exactly as on the practice paper:
  - Multiple choice, **2 marks each**, five options A to E, very often with "None of the above" as E. Conceptual,
    worded in the professor's lecture language, sometimes a one-line calculation (pre-money valuation, option profit).
  - Multi-part numeric questions, **4 marks per part**, each part one answer box with a unit ("%", "$ … million").
    Parts build on one scenario (cost of preferred, cost of ordinary shares, after-tax cost of debt; interest tax
    shield, stock value after a recapitalisation, return on equity afterwards).
  - One long numeric question worth **10 marks** (two-step binomial option price).
  - Partial marks for working, so worked solutions matter.
- The professor's wording to imitate: "per cent per annum", "per annum effective", "EAR", "APR", "ordinary shares"
  (common stock), "preferred shares", "cost of capital", "interest tax shield", "unlevered", "pre-money valuation".

### Official answers to the Final Practice Examples (transcribed from the handwritten solutions, `kb/fin201/img/finalsol_p1.png` … `_p6.png`)
1 A (short forward) · 2 D (profit $4) · 3 D (both more valuable) · 4 E (US Treasury notes: "this is about risk; cost
of capital is % not $") · 5 A (reduces tax) · 6 D ($3M pre-money) · 7 D (maintaining working capital) · 8 A (adverse
selection / information asymmetry) · 9 C (uniform price) · 10 A (consolidation of unsecured debts) · 11 C
(readvanceable mortgage with HELOC) · 12 C (overconfidence) · 13 (a) 10.3306% = 25/242, (b) 14.9% = 5 + 1.1 × (14 − 5),
(c) 8.75% = 12.5 × (1 − 0.30) · 14 (a) $6 million = 20 × 30%, (b) $36 million = 50 − 20 + 6, (c) 8.1667% =
(5 − 0.04 × 20) × (1 − 0.30) / 36 · 15 $6701.25 (T/N = 1/3 year, u = e^(0.3√(1/3)) = 1.1891099, d = 1/u = 0.8409651,
a = 1.04^(1/3) = 1.0131594, p = (a − d)/(u − d) = 0.494605, C_uu = 28.1186, C_u = 13.72697, C = 6.701247 per barrel × 1000).
Note the professor's binomial convention: growth factor per step a = (1 + EAR)^(T/N) (equivalently e^(r_c × T/N)),
p = (a − d)/(u − d), discount each step by a.

## Chapters of the final course

Chapters 8–13 (stocks, decision rules, cash flows, project analysis, risk and return, CAPM) already exist in
`content/fin201/` and are reused as they are. **You write one of the ten NEW chapters.** Chapter numbers follow the
course outline (Ross Canadian edition); the textbook text we hold is the US 12th edition, whose chapter numbers
differ for the last three (file names below say which).

| NN | Title | Part | Lecture deck | Textbook text | Other sources |
|----|-------|------|--------------|---------------|---------------|
| 01 | Corporate finance, markets and statements | 1 | `FIN_201_KG_01_Introduction_to_Corporate_Finance.txt` | `textbook_ch01.txt`, `textbook_ch02.txt`, `textbook_ch03.txt` (section 3.3 only) | review, practice |
| 05 | Time value of money: single sums, streams, annuities, perpetuities, growth | 1 | `FIN_201_KG_02A_Financial_Mathematics.txt` | `textbook_ch05.txt`, `textbook_ch06.txt` (6.1, 6.2) | review, practice |
| 06 | Loans, amortization, interest rates and inflation | 1 | `FIN_201_KG_02B_Loan_Amortization.txt`, `FIN_201_KG_02C_Interest_Rates.txt` | `textbook_ch06.txt` (6.3, 6.4), `textbook_ch07.txt` (inflation, Fisher, term structure) | handwritten `img/FIN_201_handwritten_KG_20260908_0800_car_loans_and_amortization_table_p*.png`, `..._20260910_0800_balance_after_3_years_p*.png`, `Canadian_mortgage_refinancing_Golnoush_20260925.txt` |
| 07 | Bonds | 1 | `FIN_201_KG_03_Bonds_3.txt` | `textbook_ch07.txt` | handwritten `img/FIN_201_handwritten_KG_20260915_0800_p*.png`, `..._20260917_bonds2_p*.png` |
| 24 | Forwards, futures and hedging | 3 | `FIN_201_KG_07_Derivatives_and_Risk_Management.txt` (first half) | `textbook_chus23_risk_management.txt` | `RossFCF12ce_SM_Ch24_Risk_management.txt`, `Open_Interest_and_Trading_Volume.txt` |
| 25 | Options | 3 | `FIN_201_KG_07_Derivatives_and_Risk_Management.txt` (second half) | `textbook_chus24_options.txt`, `textbook_chus25_option_valuation.txt` | `RossFCF12ce_SM_Ch25_Options.txt`, `Seminar_8_Options.txt`, `img/FIN_201_handwritten_KG_20261020_*_p1.png` |
| 14 | Cost of capital | 3 | `FIN_201_KG_08_Cost_of_capital.txt` | `textbook_ch14.txt` | `RossFCF12ce_SM_Ch14_Cost_of_capital_with_professors_comments.txt`, `in_class_WACC_calculation.txt`, `img/FIN_201_handwritten_KG_20261105_0800_WACC_p*.png`, `..._20261117_0800_ordinary_shares_then_WACC_overall_p*.png` |
| 16 | Capital structure and leverage | 3 | `FIN_201_KG_09_Capital_Structure.txt` | `textbook_ch16.txt` | `RossFCF12ce_SM_Ch16_Leverage_and_capital_structure.txt`, `Seminar_9_Capital_Struture.txt`, `img/FIN_201_handwritten_KG_20261119_0800_changing_capital_structure_p*.png`, `img/FIN201_handwritten_KG_20261124_0800_p*.png` |
| 15 | Raising capital | 3 | `FIN_201_KG_10_Raising_Capital_updated_20261119.txt` | `textbook_ch15.txt` | `RossFCF12ce_SM_Ch15_Raising_capital.txt`, `Seminar_10_Raising_Capital.txt`, `img/FIN_201_handwritten_KG_20261126_0800_rights_example_p*.png` |
| 26 | Personal finance and behavioural finance | 3 | `FIN_201_KG_11_Personal_Finance.txt` | `textbook_chus22_behavioural.txt` | `RossFCF12ce_SM_Ch26_Behavioural_finance.txt`, `handout_Risk_by_asset_class_in_Canada.txt` |

All source files are in `kb/fin201/` (text) and `kb/fin201/img/` (pictures of handwritten or scanned pages: open
them with the Read tool). Shared sources for every chapter: `FIN_201_KG_12_Review.txt` (the final review lecture),
`FIN_201_KG_Review_for_First_Midterm_Exam_1.txt`, `Final_Practice_Examples.txt`, `mid_1_practice_examples.txt` with
its handwritten answers in `img/mid_1_practice_handwritten_solutions_p1.png` … `_p5.png`,
`revision_seminar_week_4_Xiaowen_20260924.txt` (Midterm 1 revision), `img/extra_help_session_handwritten_KG_*.png`,
and the outline `FIN_201_Outline_Fall_2026_updated_20260904_1.txt` (its last table lists the
recommended end-of-chapter problems per chapter).

**The professor's lectures decide scope and conventions.** The textbook fills in detail. Where they differ, follow the
lecture and say so in the card's `trap` or `contrast`. Material a textbook chapter covers that the lectures never
touch is out of scope (the outline says so). Canadian context throughout (TFSA, RRSP, CMHC, Canadian mortgages
compound semi-annually, CCA rather than MACRS).

### Where the official questions go (each becomes a `source: "official"` question in exactly one chapter)
- Final Practice Examples: q1 → 24 · q2, q3, q15 → 25 · q4, q13 → 14 · q5, q14 → 16 · q6, q7, q8, q9 → 15 · q10, q11, q12 → 26.
  Multi-part questions become one `numeric` question per part (repeat the scenario in each stem) with full steps,
  solution, keystrokes and error library; q15 is one `multistep` question.
- Midterm 1 practice: q3, q7, q8 → 07 · q4, q5, q6 → 01 · q9, q11 → 05 · q10, q12 → 06. Answers are in the handwritten
  solution pictures; recompute every one.
- The review lecture's "Maths calculations" prompts and its two exam-style examples: part 1 prompts → 05 / 06 / 07
  as fits; "$30M debt and $70M equity … WACC, then issue $10M debt" → 16 (and 14 for the WACC itself).
- Seminar questions with worked answers (Seminars 8, 9, 10) and the professor's handwritten worked examples are
  `source: "official"` too when you reproduce the question as set; `ref` says where from (`S9 q2`, `HW 1119`).

### Textbook questions
Austin asked for **all the textbook questions**. For **every recommended end-of-chapter problem in the outline's
table for your chapter** (Critical Thinking Questions and Questions & Problems), and for as many of the remaining
in-scope end-of-chapter problems as the volume allows, write a question that tests exactly the same thing at the same
difficulty: same structure and method, your own wording, your own firm names and your own numbers (the book is
copyrighted and this repository is public, so never copy a problem's text or its exact numbers). `ref` names the
problem it mirrors (`TB 14 Q&P 9`, `TB 15 CTQ 2`). Check your method against the solutions manual's worked answer for
the original. Concept questions (CTQs) become `mc` questions whose correct option is the manual's answer in short.

## Output files (write these, nothing else in the repository)

- Lead: `content/fin201f/parts/chNN_meta.json`, `content/fin201f/parts/chNN_q1.json` … `chNN_q9.json`, and
  `kb/fin201f/inventory_chNN.md`.
- Writers: `content/fin201f/parts/chNN_qK0.json` … `chNN_qK9.json` where K is your writer number (writer 1 →
  `q10`–`q19`, writer 2 → `q20`–`q29`, writer 3 → `q30`–`q39`).
- Each `q` file is a JSON array of at most 40 questions.
- Question ids: lead `qNN-001` … `qNN-399`; writer K `qNN-K001` … (for example `q14-2001`). Never reuse an id.
- Concept ids `cNN-kebab-name`, topic ids `tNN-1`, `tNN-2`, …, formula ids `fNN-name`. NN is the two-digit chapter.
- Validate from the project root: `python tools/validate_fin201.py NN fin201f --partial` while writing (schema and
  every `check` expression), and the lead and the last writer run it without `--partial` at the end. Fix every ERROR.
  The validator rewrites `content/fin201f/chNN.json`; never edit that file yourself.
- Use a private scratch folder for any helper script: `kb/fin201f/scratch/chNN_<your role>/`. Never delete or
  overwrite another agent's files. Write JSON with a script or the Write tool, valid UTF-8, straight quotes.

## Volume and coverage for `fin201f` (the validator enforces the per-concept rules)

- Every concept: at least **12** questions with it as the primary `concept` (10 in chapters 01, 05, 06, 07), across
  at least 5 angles including `identify`, one of `contrast`/`not`, and one of `why`/`interpret`. Every concept with a
  non-empty `archetypes` list also needs at least 3 `numeric`/`multistep` questions and at least 2 MC `calc`
  questions whose distractors are error-library numbers.
- Weight-3 concepts (what the practice final actually asks) get about 18 questions.
- **Exam realism:** at least half of each chapter's `mc` questions have **five options**, and about a third of those
  end with "None of the above" (correct in roughly one case out of five, as on the practice paper). The validator
  only warns about the count of "None of the above"; ignore that warning.
- Numeric questions state the unit to answer in and use the professor's boxes: "%" for rates (answer in percent,
  `check` multiplied by 100), "$" for money. For answers in millions, say "Answer in $ million" in the stem and use
  unit "$" with the number in millions.
- 3 to 6 activities per chapter (order / sort / match), 6+ formulas in `formulas` where the chapter has them, each
  marked `given: true` only if it is printed on the formula sheet picture.

## Lessons from earlier packs (follow these)

1. The keyed option must not be the longest or the most detailed option. Keep options parallel in length and form.
2. Explanations never refer to option positions ("option A", "the third choice"); they name the idea.
3. One defensible answer. If the lecture and the textbook disagree, the lecture wins and the explanation says so.
4. Vary which position holds the right answer.
5. No duplicate stems. No question that can be answered from another question's stem.
6. Recompute every number with a script, unrounded, before writing it down. Carry at least six significant figures
   through intermediate steps (the professor shows u = 1.1891099, p = 0.494605).
7. Canadian spelling. Invented Canadian firm names. No real student or instructor names in stems.

## Role: chapter lead (Opus)

1. Read this spec, `kb/FIN201_CONTENT_SPEC.md`, then every source for your chapter.
2. Write `kb/fin201f/inventory_chNN.md`: the ground truth in your own words. Scope taught, the professor's notation
   and conventions, each formula and whether the sheet gives it, the traps, every official question with its answer
   and your recomputation, and the list of recommended textbook problems with one line each on what they test.
3. Write `chNN_meta.json`: topics (3 to 7), concepts (target counts: 01 → 10–12 · 05 → 10–12 · 06 → 10–12 · 07 →
   12–14 · 24 → 10–12 · 25 → 14–16 · 14 → 12–14 · 16 → 12–14 · 15 → 14–16 · 26 → 16–20), activities, formulas.
   Concept cards are what the student reads to learn the topic from nothing: precise definition, plain explanation,
   a worked mini-example with numbers, the confusable neighbour, the exam trap. Give `archetypes` a short tag list
   (your own tags such as "WACC", "BINOMIAL2", "RIGHTS") for every concept that can be asked numerically, else `[]`.
4. Write the official questions and the textbook look-alikes into `chNN_q1.json` onward (ids `qNN-001` …).
5. Run the validator with `--partial` until it prints OK. Report: concept count, topic list, how many official and
   textbook questions you wrote, anything in the sources you could not resolve.

## Role: question writer (Sonnet)

You get a chapter number, a writer number K and a list of concept ids. Read this spec, `kb/FIN201_CONTENT_SPEC.md`,
`kb/fin201f/inventory_chNN.md`, `content/fin201f/parts/chNN_meta.json` and the lead's `chNN_q1.json`… (so you do not
duplicate them), then the lecture deck for your concepts. Write questions for **your concepts only** until each meets
the coverage rule above counting the lead's questions, mixing difficulty about 25/50/25 and all the angles. Validate
with `--partial`; fix every ERROR in your files. Report how many questions per concept you wrote.

## Role: fact-checker (Opus)

You get one chapter. Follow `kb/FIN201_REVIEW_SPEC.md`: recompute every numeric answer, step and error value
independently; check every key against the lecture, then the textbook; fix wrong keys, ambiguous stems, length
giveaways, positional references and duplicates **in the parts files**; run the full validator until OK; write a
change log to `content/fin201f/review/chNN_review.md`.
