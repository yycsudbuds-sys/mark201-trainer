# Chapter 01 review: corporate finance, markets and statements (course fin201f)

Reviewed against kb/FIN201_REVIEW_SPEC.md and the fact-checker role in kb/FIN201F_SPEC.md. I checked all 12 concept cards,
6 activities and 15 formulas in `ch01_meta.json`, and all 154 questions in `ch01_q1.json`, `ch01_q2.json` (lead),
`ch01_q10.json`, `ch01_q11.json` (writer 1) and `ch01_q20.json` (writer 2). Ground truth was `kb/fin201f/inventory_ch01.md`.
I checked keys against the lecture text `FIN_201_KG_01_Introduction_to_Corporate_Finance.txt` (s4–5 decisions, s13–24
structures, s25–30 agency, s33 decision types, s35–45 markets and banks, s49–54 ratios) and `FIN_201_KG_02A_Financial_Mathematics.txt`
(s6 arbitrage and the law of one price, s11–12 additive versus subtractive discounting, s16 the four names for one rate).
I checked the textbook chapter 2 critical thinking questions where a key relied on them. I compared the `given` flags with
`img/formula_sheet_p1.png` and `_p2.png`.

## What was checked

- **Every MC and true/false key**, with ambiguity as the main risk. I read every option of the conceptual questions
  (primary versus secondary, direct versus indirect finance, investing versus financing versus treasury, agency and its
  remedies, liability by structure, the rate vocabulary). I checked every "NOT"/"EXCEPT" question to make sure the
  other options really are true. I checked all seven keyed "None of the above" questions (q01-037, q01-060, q01-071,
  q01-1013, q01-1020, q01-2013, q01-2024). For each one I recomputed the number or tested each statement: none of the
  listed options is correct. All 8 true/false answers are right (0 = True). The three official keys (q01-001 D,
  q01-002 D, q01-003 A) match the handwritten solutions and the lecture.
- **The flagged "buy shares in a supplier" question (q01-1013).** The lecture puts "Should we invest in this
  company?" among its examples (s5) and lists "Projects, Acquisitions" under investment decisions (s4). So buying
  another firm's shares is an investing decision, and the "None of the above" key is right. However, the old stem
  ("uses its spare cash to buy shares") could be read as parking surplus cash. The chapter's own activity files that
  as treasury management ("Park surplus cash overnight in treasury bills"), which made the "treasury decision" option
  defensible. I fixed the stem (see the table below).
- **Every number.** My own script (`kb/fin201f/scratch/ch01_fc/recompute.py`) recomputes from the stems the answers of
  all 26 numeric/multistep questions and the keys of all 17 MC calc questions. It does not reuse the writers' `check`
  expressions. Everything matches. I checked by hand every step value, solution line, keystroke line, error-library
  value and MC distractor against its label.
- **Ratio definitions.** Every inventory-turnover stem says which inventory it uses: average inventory in q01-058
  (which also says "as in the lecture"), q01-059 and q01-2051; q01-065 defines the turnover explicitly as COGS/inventory.
  Every interest-cover stem says EBIT (q01-048, q01-067) or EBITDA (q01-063). Every days question says 365 days. The
  debt ratio and D/E are defined in the stem (q01-060, q01-061).
- **q01-2029** (one-year bond in the rate-vocabulary concept): it needs only one period of discounting,
  1,040/1.06 = $981.13. The distractors are the coupon rate used as discount rate ($1,000.00), the coupon left out
  ($943.40) and compounding instead of discounting ($1,102.40). No change.
- **Give-aways and duplicates.** I scanned for positional references (none) and keys that are the longest option (only
  "None of the above" keys). I searched for numbers shared between stems, answers and card examples. Two real
  give-aways turned up: a stem that quoted another question's answer (q01-034), and two stems that stated the answers
  to official q01-001 and q01-002 (q01-1029, q01-1043).
- **Meta.** I checked the numbers in the card examples (goal: 5/1.1² = 4.13; statements: NI = 292,500; liquidity:
  CCC = 47.7 days; profit: TIE 5.0, EBITDA cover 6.25, DFL 1.25, D/E 0.67). The given flags match the sheet: TVM and
  WC are printed, the ratios are not.

## Changes

| id | issue | fix |
|---|---|---|
| q01-034 | Stem gave Cedar Coast's net income as $291,750, which is the answer to q01-032 (Larkspur Dairy's net income) | Net income changed to $318,600: EPS = $4.25 (4.248). Steps, solution, keystrokes, error values (DPS 1.28, retained per share 2.968) and explanation updated |
| q01-074 | "the company's discount rate" was also defensible: a firm's discount rate is commonly its cost of capital, and the lecture says all four names are the same rate | Stem now asks for the lecture's name for the 6.5% seen from the issuing company's viewpoint. Discount rate is a name for a direction, not a viewpoint, so only cost of capital fits. Explanation says so |
| q01-1003 | "Which is NOT the same thing as maximizing shareholders' wealth?" also made "Accepting all projects with a positive NPV" arguable, since that is a decision rule rather than the goal itself | Stem now says "NOT consistent with". The NPV option is consistent (s32), so the annual-profit key is the only answer. Explanation updated |
| q01-1013 | Writer's flag. The key is right by the lecture, but "spare cash to buy shares" could read as a short-term cash placement, which would make the "treasury decision" option defensible | Stem now describes a 30% long-term stake bought with cash on hand. Explanation cites the lecture's "Should we invest in this company?" and contrasts parking surplus cash in T-bills (treasury). Key unchanged (None of the above) |
| q01-1029 | Stem ("Why is the work of an investment bank described as setting up direct finance?") stated the answer to official q01-001 | Stem now describes an arranging bank that structures, places and steps away, without naming it. Same options and key. The explanation names the investment bank |
| q01-1043 | Stem ("Why is a management buyout classed as a secondary market transaction…") stated the answer to official q01-002 | Rewritten as "which market and why". Options pair a market with a reason (Primary ×2, Secondary, Neither); key: secondary, because existing shares change hands. The "private deal" distractor is refuted by s39 (secondary trades also happen OTC and privately) |
| q01-2017 | Stem banned short selling on the *cheaper* exchange. That ban is irrelevant, because the arbitrageur buys there | Ban moved to the dearer exchange, where the short sale would be needed. Explanation updated; the costs ($0.20 > $0.12 gap) still rule out arbitrage on their own |
| q01-2023 | "Investors' required return = the firm's cost of debt" conflicts with the after-tax cost of debt taught in chapter 14 (official 13(c): 12.5 × (1 − 0.30)) | Stem now says "before-tax cost". Explanation adds that chapter 14 reduces the cost of debt by (1 − T) |
| q01-2028 | Distractor "Cost of capital to the bank" literally described a deposit rate from the bank's (borrower's) viewpoint | Stem now asks which of the four names goes with moving a sum forward in time; distractor changed to "Cost of capital". Explanation updated |
| q01-2016 | Two distractors were ungrammatical ("…sell them short at all") | Reworded; still clearly wrong |
| q01-043 | Angle was `not`, but the stem is not a negative question | Angle changed to `apply`. The concept keeps its `contrast` question (q01-046) |
| q01-2051 | Step 1 value 45.62 disagreed with the solution line 45.63 (exact 45.625). The tolerance on a days answer was 0.01, tighter than the other days questions | Step value changed to 45.63; answer tolerance changed to 0.05 days |
| meta c01-rate-vocabulary (explain) | Said the required return and the cost of capital are one number, with no caveat; chapter 14 makes the cost of debt after tax | Added "(before tax: the cost of capital chapter later reduces the cost of debt for the interest tax deduction, R_D × (1 − T))" |
| meta c01-financial-decisions (contrast) | Did not separate a stake in another company (investing) from parking surplus cash (treasury, as in activity a01-01) | Now: buying a stake is investing ("Should we invest in this company?"); parking surplus cash short term in T-bills is treasury; issuing own shares is financing |

No answer key had to change to a different option. q01-1029 and q01-1043 kept their key positions after the rewording.
No question was deleted or added.

## Left alone (borderline, with reasons)

- **q01-1036** ("Why is 'intermediate … in direct finance' self-contradicting?") rules out one distractor of official
  q01-001. It does not reveal the key: the student must still choose between connecting in direct finance and the
  indirect-finance options. Kept, because it teaches the trap the practice paper sets.
- **q01-1018 / the business-structures card**: "creditors can collect the full shortfall from one general partner".
  This follows the lecture and textbook ("unlimited liability… liable for a partner's wrongdoing"). Provincial
  partnership acts make partners jointly liable with a right of contribution, which still lets the creditor recover
  the whole debt from a partner who has assets. Kept.
- **q01-036**: the market value of NWC ($1.21 million) is much larger than its book value ($0.26 million). That is
  unusual but internally consistent, and the stem states the liquidation value plainly. Kept.
- **q01-028** (depreciation and interest are in net income but not in OCF) relies on textbook US 2 CTQ 4. It is
  conceptual only; no OCF calculation is asked, which the inventory puts out of scope. Kept.
- **"None of the above" count**: 37 MC questions offer it and 7 key it (about one in five, as the spec asks). The
  validator's "max 4" warning is ignored as instructed.

## Final counts

- Questions checked: 154 (3 official, 26 numeric/multistep, 17 MC calc, 8 true/false).
- Keys or numeric answers changed: 1 (q01-034's answer changed because its givens changed; no key was wrong).
- Other fixes: 11 question edits (q01-074, q01-1003, q01-1013, q01-1029, q01-1043, q01-2016, q01-2017, q01-2023,
  q01-2028, q01-043, q01-2051) and 2 concept-card edits.
- Deleted: 0. Added: 0 (no coverage shortfall; `ch01_q90.json` not needed).
- Validator: `python tools/validate_fin201.py 01 fin201f` → `OK -> content\fin201f\ch01.json` (only the ignored
  none-of-the-above warning).
