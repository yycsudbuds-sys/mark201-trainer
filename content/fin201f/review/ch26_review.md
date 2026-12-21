# Chapter 26 review: personal finance and behavioural finance (course fin201f)

I reviewed this chapter against kb/FIN201_REVIEW_SPEC.md and the fact-checker role in kb/FIN201F_SPEC.md. I checked:

- the 20 concept cards, 6 activities and 8 formulas in `ch26_meta.json`;
- all 232 questions in `ch26_q1.json` and `ch26_q2.json` (lead), `ch26_q10.json` and `ch26_q11.json` (writer 1), `ch26_q20.json` and `ch26_q21.json` (writer 2), and `ch26_q30.json` and `ch26_q31.json` (writer 3).

The ground truth was `kb/fin201f/inventory_ch26.md`. I checked keys against:

- the lecture text `FIN_201_KG_11_Personal_Finance.txt` (all 90 slides);
- the textbook chapter `textbook_chus22_behavioural.txt`;
- the solutions manual `RossFCF12ce_SM_Ch26_Behavioural_finance.txt` (CTQ 1–10 and Q&P 1–9);
- the OSC handout and Table 3 of the G20 OECD report (the Canada row and the 11-point gender gap);
- the practice final q10–12;
- the formula sheet picture (`formula_sheet_p1.png`), for the `given` flags.

## What was checked

- **Every answer key.**
  - I checked every MC, TF and fill key against the lecture first, then the textbook and the solutions manual.
  - The lecture's classifications were applied throughout:
    - anchoring is a framing effect;
    - gut instinct is a heuristic effect;
    - better-than-average drivers show high self-rating;
    - frequent trading shows overconfidence;
    - the correct cards are A and 7.
  - Every scenario question was checked for a rival trait among its options. No rival bias was offered next to these keys: anchoring vs loss aversion, availability vs ambiguity aversion, overconfidence vs high self-rating, and mental accounting vs anchoring.
  - Every keyed "None of the above" was verified: q26-023, q26-036, q26-1024, q26-1058, q26-2054, q26-2055, q26-3008, q26-3026.
  - **No keyed answer was wrong.** Four questions had a stem or option that made a second reading defensible. They are fixed below.
- **Every number.** My own script, `kb/fin201f/scratch/ch26_fc/recompute.py`, recomputes the following from first principles. It does not reuse the writers' checks.
  - Every numeric answer, step and error value: 12 numeric/multistep questions.
  - Every MC calc option.
  - The card examples (human capital $1,317,501.61; mortgage $2,395.14; renter consolidation $6,148.50 → $2,097.64, saving $4,050.86; the $78 bet with EV −$2).

  Everything matches. Canadian-mortgage stems all state "compounded semi-annually". Consolidation stems state that the rates are EARs, or give the APR with its compounding.
- **Scope.**
  - No question tests TFSA/RRSP rules, CMHC rules or consumer proposals.
  - No question uses the slide-65 misprints ($6,148.00, $4,320.36).
  - No question now relies on the car loan being unsecured.
- **Mechanics.** I scanned for positional references, length giveaways and stems that answer other questions.
  - The keyed option is strictly the longest in 18 of 202 MC/fill questions. None of these is a real giveaway: the large ratios are all a keyed "None of the above".

## Changes

| id | issue | fix |
|---|---|---|
| q26-023 | "Expected value of taking the bet" could be read as the bet's total expected outcome (−$67.50, which is an option) rather than the incremental −$3.50 | Stem now asks for "the expected gain or loss from taking the bet, measured from where you stand now" |
| q26-3038 | Same ambiguity (−$93.50 offered) | Same rewording |
| q26-2050 | The distractor "The rule says nothing about even numbers being safe" could be read as the correct reason (the rule makes no claim about even cards) | Replaced with the converse error "The rule says its other side must show a vowel"; explanation extended |
| q26-1067 | The NOT question listed "Student loans" as inside the OPD. Government student loans are often not eligible in practice, so a student could defend it as "outside" | Option is now "An unsecured personal loan"; explanation updated |
| q26-1061 | Stem said moving "credit-card and car-loan debts" to a mortgage makes "unsecured debts secured": this implies the car loan is unsecured, but s56 says a car loan is "maybe" secured | Stem now says "credit-card and personal-loan debts"; explanation names the unsecured debts |
| meta c26-debt-consolidation (explain) | Said refinancing everything "turns unsecured debt into debt secured on the home" (the set includes the car loan) | Now "turns the unsecured credit-card and personal-loan debt into debt secured on the home" |
| q26-3047 | Duplicate of q26-013: both mirror TB Q&P 5 (an employee buys her employer's shares on instinct; overconfidence + affect) | Rewritten as a new identify question on gut instinct in its negative form: a positive-NPV project is rejected because the owners "feel wrong". Key: gut instinct / affection; no rival trait offered; ref L11 s87 |
| q26-3055 | Duplicate of q26-018 (fair-coin run, probability on the next two tosses) | Rewritten as an interpret question on the textbook's free-throw evidence (75% on the second shot after a make or a miss). Key: the first shot does not change the second's chance |
| q26-3057 | The TF stated the answer to q26-018 and q26-3055 (P = 0.5 after eight heads) | Now a TF on the lecture's unfair-wheel point (True) |
| q26-3022 | The TF stem ("the $2,000 holiday target can act as an anchor … as a purchase price can") answered q26-3012 and q26-3013 | Now "the reference point … is always the price paid" (False; the $2,000 target is the counter-example) |
| q26-3032 | The TF stem ("casino winnings … house money effect") answered q26-3024 | Now a TF on the lecture's grouping (mental accounting is a framing effect, not a heuristic; False) |
| q26-3030 | Stem called the scenario "the amount a house-money investor might shrug off", which answers q26-028 | Label removed ("the amount she might shrug off as 'just giving back some profit'") |
| q26-2033 | Stem gave "45%", the blank in q26-049 | Now "considerably more often" |
| q26-2014, q26-2015 | Stems put the Smith Manoeuvre and "HELOC" together, which answers the official q26-002 | Stems now say "re-borrowed and invested" |
| q26-042, q26-1068, q26-1070 | Stems named Money Mentors as the OPD manager, which answers q26-041 | Money Mentors removed from these stems |
| q26-2048 | Used "Ravi" for a self-attribution case, while q26-005's Ravi (same behaviour) is keyed confirmation bias, following the solutions manual | Renamed to Tomasz |
| q26-3043 | Stem said "Why does the textbook say …", but the keyed reason is the lecture's wording | Stem now asks the question without attributing it |
| q26-3009 | Angle was `not`, but the stem asks "Which statement is correct?" | Angle set to `contrast` (herd mentality keeps a `not` question, q26-3005) |
| q26-013 | Stem mentioned an RRSP, which deck 11 does not teach | "retirement savings" |
| q26-2013 | Keyed option was the only gerund among imperative steps (a form giveaway) | "Spend the HELOC advances …" |
| q26-3025, q26-3033, q26-3042, q26-3046 | Explanations used positional references ("first alternative", "first distractor", "last option") | Rewritten to name the ideas |
| q26-3005, q26-3034, q26-3053, q26-3037, q26-2047 | Explanations miscounted the other options ("the other three" where there are four), named a trait not offered, or left one out | Counts and lists corrected |
| q26-2018, q26-2036, q26-2052 | Explanations discussed options that do not exist (payday loan, familiar names, loss aversion) | Removed |
| q26-3018 | Explanation said "as the card puts it" | Reworded |
| q26-2001, q26-2003 | Solution lines and keystrokes had no numbers ("r = 1.026^(1/6) − 1 per month", blank keystroke results) | Full numbers added: r = 0.00428712, 1.026^−40 = 0.358183, PMT $2,337.88; r = 0.00363350, PMT $1,643.78, 1.022^−44 = 0.383849, balance $278,744.31 |
| q26-1013, q26-1056, q26-1066 | Keystrokes had no intermediate values | Values added |

## Counts

- 232 questions checked. Number of questions unchanged at 232: none deleted, none added. Ids are stable.
- Wrong keys corrected: **0**.
- Answer indices changed: 4, only because the questions were rewritten (q26-3022, q26-3032, q26-3047, q26-3055).
- Other fixes:
  - 40 questions edited, 5 of them fully rewritten (q26-3022, q26-3032, q26-3047, q26-3055, q26-3057);
  - 1 concept card (c26-debt-consolidation).
- Coverage after the changes: every concept has 11 to 13 questions (minimum 10), at least 5 angles, identify, contrast/not and why/interpret. The 3 numeric-archetype concepts keep at least 3 numeric and at least 2 MC calc questions each.
- `python tools/validate_fin201.py 26 fin201f`: `OK -> content\fin201f\ch26.json`. Its only warning is the known "none/all of the above (max 4)" count.

## Left alone, with reasoning

- **q26-005.** The solutions manual (Q&P 6) calls crediting a lucky ore discovery to skill *confirmation bias*. The textbook's own definition of *self-attribution* (credit for good outcomes beyond your control) fits too. I kept the manual's label because self-attribution is not an option in q26-005, so the key is unique. A student may still wonder about it.
- **q26-2009.** This question links a 5% down payment to mortgage insurance. Deck 11 only lists "down payments and mortgage insurance" as one checklist item, and the link itself is the CMHC rule. The professor's practice-final option "insured high-ratio mortgage" assumes the same knowledge, and every distractor is clearly wrong, so I kept it.
- **Recall facts in other stems.** Calculation stems necessarily state "5% APR" (which answers the recall question q26-042), and q26-1069 still names Money Mentors as on the slide. This repeats facts rather than giving away reasoning.
- **Textbook-only terms are tested:** ambiguity aversion, myopic loss aversion, self-attribution, frame dependence, hot hand and anchoring-and-adjustment. They are in scope through the recommended Q&P 6–8 and the CTQs. Availability is never offered next to ambiguity aversion.
- **Slide images.** The bracket classification on s76, the Dunning–Kruger stages on s79 and the 54% / 43% gender figures on s16 come from image-only slides. I relied on the lead's inventory for them. The 11-point gap and Canada's knowledge row match the OECD handout.
- **Volume on weight-3 concepts is thin:** overconfidence (practice-final q12) has 11 questions, the Smith Manoeuvre 12 and the OPD 13, against the spec's "about 18". The validator's minimum is met. I did not add questions.
