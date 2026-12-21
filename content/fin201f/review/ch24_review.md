# Chapter 24 review: forwards, futures and hedging (course fin201f)

Reviewed against kb/FIN201_REVIEW_SPEC.md and the fact-checker role in kb/FIN201F_SPEC.md. I checked all 12 concept cards,
6 activities and 11 formulas in `ch24_meta.json`, and all 165 questions in `ch24_q1.json`, `ch24_q2.json` (lead),
`ch24_q10.json`, `ch24_q11.json` (writer 1) and `ch24_q20.json`, `ch24_q21.json` (writer 2). Ground truth was
`kb/fin201f/inventory_ch24.md`, and I checked keys against the lecture text `FIN_201_KG_07_Derivatives_and_Risk_Management.txt`
(s3–s19 and s72–s73 for hedge direction, the forwards/futures table, open interest, hedging vs speculating and speculator
compensation).

## What was checked

- **Every answer key.** I worked out every hedge direction from first principles, including producer vs user, exporter
  vs importer, the CAD-per-USD and USD-per-CAD quotes, the bond-futures inversion for rising rates, net exposure, and
  put vs call hedges. I also checked every keyed "None of the above" (q24-006, q24-036, q24-1014, q24-1048, q24-2015):
  in each case no other option is correct. **No keyed answer was wrong.**
- **Every number.** My own script (`kb/fin201f/scratch/ch24_fc/recompute.py`) works the answer and every step of all
  36 numeric/multistep questions from the formulas, and the keyed value of all 26 MC calc questions. I did not reuse the
  writers' checks. Everything matches. I also re-derived every error-library value and every MC distractor against its
  label.
- **Inputs in the stems.** Every stem gives the contract size, number of contracts, side, compounding convention (EAR,
  F0 = S0(1 + R_f)^T, storage added at T, income compounded to T) and unit.
- **Scope.** No question needs maintenance-margin arithmetic: q24-1058 is about margin calls in concept only. Basis
  questions use only S1 + (F0 − F1) = F0 + b1.
- **Mechanics.** I scanned for positional references (none) and for keys that are the longest option (only q24-1048's
  "None of the above", which is fine). The MC set has 77 of 126 questions with five options, and "None of the above" is
  keyed in 5 of the 23 questions that offer it.

## Changes

| id | issue | fix |
|---|---|---|
| meta c24-basis-imperfect-hedge (trap) | Said "a widening basis hurts a long hedger and helps a short hedger". For a negative basis (the card's own WCS example and q24-2028), "widening" usually means more negative, which hurts the short hedger, so the card contradicted itself | Now uses "a rise in the basis (S − F increases, called strengthening) helps a short hedger and hurts a long hedger", and warns that "widening" is ambiguous |
| meta f24-basis (trap) | Same "widening (more positive)" wording | Now says "a rise in the basis (S − F increases)" |
| q24-017 | Stem said "An exchange offers … forward contracts". The lecture's s6 table says forwards are OTC, so the stem taught the wrong thing | "Dealers offer call options and forward contracts …" |
| q24-1007 | Explanation said the crop is worth $18,000 more "than at the March price". The March spot is not given; the $18,000 is measured against the $640 forward price | "the crop sells for $18,000 more than it would at $640" |
| q24-1015 | Writer's flag: the explanation did not account for the "loss of $1,750" option | Explanation now covers every option (a loss of $1,750 forgets the contracts and also takes the long side) |
| q24-1048 | Writer's flag | Checked: every value the explanation names ($45,500, $40,250, $28,750, $38,900) has its own option, and the right $34,500 is not listed. No change needed |
| q24-1016 | Stem gave the answer away: "locks in a gain at no risk, without any view on where prices are heading" is the definition of arbitrage | Stem now describes only the trade (borrow, buy the metal, sell the overpriced futures, deliver; no other business in the metal). Explanation gives the reasoning |
| q24-1031 | One distractor read "Spot was $18,000 above the forward price per barrel". Its rationale in the explanation ("quantity times the total payoff") was wrong arithmetic: 2,000 × 9,000 = 18,000,000 | Distractor replaced with the short's-view error ("$4.50 below, and the short gained $9,000"); explanation rewritten |
| q24-1038 | The distractor "The exchange guarantees each trade out of its own capital" was not addressed and could look partly true | Explanation now says the guarantee rests on daily settlement and margin, not the clearing house's own capital |
| q24-1051 | Two error-library entries shared the value $11,100 ("measured from opening price" and "last day only"), so the feedback could not tell them apart | "last-day-only" replaced with "one-contract": 9,000 + (4.52 − 4.41) × 5,000 = $9,550 |
| q24-1064 | Explanation said "OI 512 treats every buy to open as a new contract". That gives 508; 512 counts every trade as creating 4 new contracts | Corrected |
| q24-2002 | Keystroke showed the carry factor as 1.033 (using it gives $2,465.55, outside the ±0.05 tolerance) | Keystroke now shows 1.033062 |
| q24-2008 | Solution lines rounded to 1,073.54 and 18.46, then wrote "18.46 × 50 = $923.13" (it is $923.00), and $923.00 fails the ±0.05 tolerance. Keystroke showed 1.022 | Solution now carries 1.022417, 1,073.5375 and 18.4625. Tolerance ±0.50, so a fair price rounded to the cent is accepted. Answer $923.13 unchanged |
| q24-2019 | "nearest to the exact hedge ratio" suggests the out-of-scope minimum-variance hedge ratio | "nearest to the exact number needed" |
| q24-2028 | Explanation said "the basis widened by $2.15" (ambiguous for a negative basis) | "The basis fell by $2.15 (from −11.70 to −13.85)" |
| q24-2029 | Explanation did not account for the $2.61 option | Added: $2.61 is just the closing futures price |
| q24-2032 | Explanation said "a narrowing negative basis helps … a widening one hurts" | "A rise in the basis (here from −11 to −9) helps a short hedger and a fall hurts it" |
| q24-2033 | Keyed option read "a maturity mismatch between a long exposure and short contracts". "Long/short" here means time, but a student reads it as positions, and the firm is actually short fuel and long futures | "A maturity mismatch: long-dated exposure, short-dated contracts" |
| q24-2036 | Tolerance ±0.05 on $813,008.13: inverting the rate to 6 decimals (1.355014 × 600,000 = 813,008.40) was marked wrong. One error entry ("units", 813.008) was not a real misconception | Tolerance ±1. Error replaced with "not-converted" ($600,000 left in US dollars) |
| q24-2042 | "net cost per bushel after the option" was ambiguous about the premium, and $4.50 (payoff without the premium) is an option | "counting both the option payoff and the premium" |

## Checked and left alone

- **q24-001** (official PRACF q1, key A short forward) and **q24-002** (official HW 1020 coffee margins 500 → 400 → 200):
  both confirmed.
- **q24-019** (SM Q&P 7) keys hedging both gross euro flows (sell euros forward for the earnings, buy euros forward for the
  pensions), while the card trap, q24-2037 and q24-2040 teach hedging the net amount. These are consistent: no net option
  is offered, the earnings are converted on arrival, opposite-direction gross hedges equal buying the net €0.7 million,
  and the explanation says so. Left as the SM answer.
- **q24-009 / q24-010** share the Peace Country setup and both come to $480,000. This is deliberate: it mirrors the
  textbook self-test, where the hedge nets the same at every price.
- **The other shared-scenario pairs** (q24-005/006, q24-007/008, q24-011/012, q24-013/014, q24-015/016) use different
  expiry prices. No question can be answered from another question's stem.
- **Option-on-futures questions** (q24-011–014, q24-2042) take the futures price at expiry to equal spot (convergence), as
  the textbook self-test does.
- **q24-1058** (margin call, then closed out) is a concept question only. No maintenance-margin arithmetic anywhere.
- **q24-043**: buying at the last price (66.66) and selling later at 67.33 is a hypothetical later trade. Fine.

## Doubts for the course owner

1. **Cost of carry** appears in no lecture worked example. The questions use F0 = S0(1 + R_f)^T with an EAR, consistent
   with the professor's binomial factor a = (1 + EAR)^(T/N). q24-2002 (storage paid at delivery) and q24-2010 (coupon
   income compounded to delivery, $1,009.41) go a step beyond anything the lecture shows.
2. **Basis** is textbook-only, yet the chapter has 13 questions on c24-basis-imperfect-hedge. The two-basis comparisons
   (q24-2028 multistep, q24-2032) are the hardest; consider pruning them if the course owner wants basis kept lighter.
3. **Swaps** are only named in the lecture. q24-031 (fixed-for-floating) and q24-040 (currency plus interest-rate swap,
   difficulty 3) follow the SM CTQs the inventory allows, but go beyond the slide.
4. **"Contango"** (q24-2006) is not a lecture word; the WTI table only shows backwardation.
5. The validator's "none/all of the above (max 4)" warning (23 questions) is ignored as instructed.

## Counts

165 questions checked · 0 keys changed · 17 question fixes plus 2 meta (card/formula) fixes · 0 deleted · 0 added.
Final validator: `OK -> content\fin201f\ch24.json`.
