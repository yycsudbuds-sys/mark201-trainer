# Chapter 14 (Cost of capital) — fact-check review, fin201f

Reviewer role: fact-checker (kb/FIN201_REVIEW_SPEC.md, kb/FIN201F_SPEC.md). Date: 2026-12-21.
Scripts: `kb/fin201f/scratch/ch14_fc/` (`dump.py`, `recompute.py`, `apply_fixes.py`; pre-edit copies in `backup/`).

## What was checked
- **All 195 questions** in `ch14_q1, q2, q3, q10, q11, q20, q21` and every concept card, activity and formula in
  `ch14_meta.json`, against the lecture deck L08, the handwritten worked examples (HW 1105, HW 1117), the practice
  final and its official answers, the solutions manual with professor's comment, and the formula sheet (page 2).
- **Numbers:** `recompute.py` recomputes all 69 numeric/multistep answers with my own formulas (own bond-yield
  solver, not the writers' hard-coded I/Y values), evaluates every answer, step and error-library `check`, confirms
  no error value lies within tolerance of the answer, and recomputes the key of 30 MC calc questions and every
  numeric distractor. All match after the fixes below (largest gap: q14-071 5.98333 vs 5.98334, from the
  professor's rounded inputs).
- **Conventions in stems:** EAR vs APR stated for every quoted yield or loan rate; "just paid" / "next year" stated
  for every growth-model dividend; tax rate, pre-/after-tax debt cost, market values and lecture-vs-textbook
  flotation method labelled wherever the answer depends on them.
- **MC keys:** every key checked against the lecture first, then the textbook/SM; every "NOT" question's other
  options confirmed true; every keyed "None of the above" (8) confirmed with no listed option correct.
- **Other:** positional references (none), key-length giveaways (none: no key over 15% longer than every
  distractor), duplicate givens, scope (no company valuation, APV or EVA; APV appears only as a distractor name).

## Changes

| Id | Issue | Fix |
|---|---|---|
| q14-039 | Same givens as q14-038 (both parts of TB Q&P 4), and the arithmetic and geometric answers were 11.1639 vs 11.1614, inside each other's 0.02 tolerance, so using the arithmetic average in the geometric question was marked right. | New firm and dividend history with uneven growth ($1.50, $1.80, $1.70, $1.95, $2.10; P0 $46): geometric g 8.7757%, answer **13.74%**; added an `arith-for-geo` error (14.1964%); steps, solution, keystrokes, errors and explanation rewritten and recomputed. |
| q14-2024 | Key 9.225% displayed as "9.22%" (half-cent rounding boundary; "8.52%" distractor likewise 8.525). Explanation named a "9.90%" forget-the-tax distractor; the option was really 9.50%. | New inputs (debt 5.6%, preferred 7.2%): key **9.26%**, distractors 9.54% (no tax shield), 9.08% (taxed preferred), 8.54% (preferred dropped); explanation rewritten. |
| q14-2013 | Two defensible answers: the option "The time to maturity, which gives the yield but not the dollar value" is itself something NOT used for the bond market value. | Removed that option (now 4 options); key index 4 → 3, keyed text unchanged. |
| meta t14-2 summary, c14-pretax-cost-of-debt definition | Called the cost of debt "the current yield" / "current yield to maturity", the term the chapter teaches as wrong (coupon ÷ price). | Now "today's yield to maturity". |
| q14-014 | Same "current yield to maturity" wording in a distractor and the explanation. | "yield to maturity today" / "today's yield to maturity". |
| q14-042 | Same wording in a distractor. | "yield to maturity today". |
| q14-065 | "its cost of debt is 6.5%" could be read as after tax; the key applies (1 − T). | "its pre-tax cost of debt is 6.5%" (as in SM Q&P 10). |
| q14-051 | Key "use the weighted average cost at target weights" readable as the WACC. | "weighted average flotation cost at target weights". |
| q14-2026 | Stem said the firm will issue new preferred **and ordinary** shares but applied issue costs to the preferred only. | Stem now: a new issue of preferred shares at the current market price. Answer unchanged (8.33%). |
| q14-089 | The SM's printed answer to Q&P 17(c) swaps X and Z (contradicts its own part b); a student checking the SM would be confused. | Explanation adds a one-line note; key (X wrongly rejected, Z wrongly accepted) was already right. |
| q14-2037 | Explanation referred to "the firm's own WACC", which the stem never gives. | Sentence reworded. |
| q14-1003 | Explanation dismissed "risk-free comparisons", which is not an option. | Reworded to match the options. |
| q14-1030, q14-1031, q14-1044, q14-1045 | One distractor each left unexplained (6.00%, 9.50%, 7.23%, 7.00%). | Explanations now name the error behind each. |
| q14-1035 | Error ids mislabelled (`beta-sigma-m` for dividing by E[R_M]; `forgot-minus-rf` for not subtracting R_F from k_E). | Ids now `forgot-minus-rf` and `forgot-rf-term` (values unchanged). |
| q14-009 | First step (monthly rate 0.41667%) had tolerance 0.0001, rejecting 0.417. | Tolerance 0.001. |

## Checked and left alone (with reasons)
- **PRAC q4 (q14-001):** US Treasury notes keyed over Ontario bonds, as in the official solution; explanation says
  "lowest default risk" rather than calling Ontario risky.
- **Flotation and CAPM:** the lecture never applies issue costs to the CAPM estimate (slide 26 and HW 1117 p2 have
  no issue-cost data). q14-2005 keys "adjusting the CAPM estimate by dividing by (1 − F)" as NOT part of the
  lecture's method. That follows from the examples rather than an explicit statement by the professor (see doubts).
- **Textbook flotation (f_A) questions** q14-051, -052, -053, -2004 are all labelled "textbook's approach"; numbers
  follow SM Q&P 18–19. q14-2001 contrasts the two methods correctly.
- **Shared scenarios** (Thunder Bay q044–046, Saguenay q057/058/075, Kootenay q061/074, Tidewater q067/068,
  Kinnear q086–089, Westbank q096–098, Coastal Fibre q051/052, Bayfield q028/q072, the practice-final stem in
  q016/024/031/076) are parts of one textbook or official multi-part problem, each asking for a different unknown;
  no stem reveals another part's answer.
- **q14-020** asks the student, in a multistep question, for the book (face) value of debt, which the final answer
  does not use. Kept because SM Q&P 8 asks for it and the step label is explicit.
- **q14-036 / q14-050** keep the slide's wording "issue costs are 2% after tax", applied directly to the price as
  the professor did.
- **Validator warnings:** 31 "none of the above" (8 keyed) and the long official stem of q14-076, ignored as
  instructed.

## Final counts
- Questions checked: 195 (14 official, 69 numeric/multistep). None deleted, none added.
- Keys/answers changed: 3 (q14-039 and q14-2024 re-numbered with new answers; q14-2013 second correct option
  removed). No keyed answer was wrong in the original files.
- Other fixes: 15 (14 questions + the meta cost-of-debt wording).
- Validator: `python tools/validate_fin201.py 14 fin201f`: `OK -> content\fin201f\ch14.json`.
  `tools/verify_fin201f.py`: static numeric questions pass (527 across 64 files). Its one failure is the missing
  `verify_fin201f_part3.py` module, which has nothing to do with this chapter.

## Doubts for the course owner
1. **CAPM and flotation:** whether the professor would accept or expect a flotation adjustment to a CAPM cost of new equity
   is not stated in the sources. The pack follows the examples (no adjustment). q14-2005 depends on this.
2. **Ontario bonds vs US Treasury notes:** kept as officially keyed. A student could argue both are near risk-free.
3. **Textbook flotation method** (four questions) conflicts with the lecture method. They are clearly labelled, but
   the course owner may want them weighted low or removed before the exam.
