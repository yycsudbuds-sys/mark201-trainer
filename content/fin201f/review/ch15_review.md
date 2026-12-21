# Chapter 15 (Raising capital) — fact-check review, fin201f

Reviewer role: fact-checker (kb/FIN201_REVIEW_SPEC.md, kb/FIN201F_SPEC.md). Date: 2026-12-21.
Scripts: `kb/fin201f/scratch/ch15_fc/` (`dump.py`, `recompute.py`, `giveaway.py`, `apply_fixes.py`,
`apply_meta_fixes.py`; page renders of the seminar Hertz table and lecture slides 17-18, 51-52 in `img/`).

## What was checked
- **All 258 questions** in `ch15_q1, q2, q3, q10, q11, q20, q21, q30, q31` and every concept card, activity and
  formula in `ch15_meta.json`, against the lecture deck L10 (slides 17-18 and 52 checked in the PDF render), the
  handwritten rights example (HW 1126 p3), Seminar 10 (Hertz table p21 checked in the PDF), the practice final and its
  official answers, the 12ce solutions manual and the textbook chapter.
- **Numbers:** `recompute.py` recomputes all 73 numeric/multistep answers with my own formulas (own ex-rights and
  right-value functions, own solution of the back-out-the-shares and back-out-the-price problems), re-evaluates every
  answer, step and error-library `check`, confirms that no error value lies within tolerance of the answer, and
  recomputes the key and every numeric option of the 25 MC calc questions. All match after the fixes below.
- **Rights consistency:** for every rights question N, ex-rights price, value of a right and the exercise / sell /
  lapse wealth figures agree with each other (P_cum − P_ex = (P_ex − S)/N = (P_cum − S)/(N + 1); exercised holding −
  cash paid = original holding).
- **Dutch auctions:** the three allocation questions (q15-008, q15-081, q15-1049) state their rule in the stem and the
  answer follows it; the others ask only for the price, the valuation or the money raised, which do not depend on the
  rule. The card no longer presents one rule as the only one (see changes).
- **Pre-/post-money:** every ownership fraction uses the shares after the round; pre-money excludes the new cash.
- **MC keys:** every key checked against the lecture first, then the seminar and textbook/SM; every "NOT" question's
  other options confirmed true; every keyed "None of the above" (7: q15-025, -054, -1011, -2030, -3025, -3035, -3049)
  confirmed with no listed option correct. Official keys q15-001…004 match the handwritten solutions (D, D, A, C).
- **Scope:** no book-value or EPS dilution; no question depends on classifying commercial paper or on telling
  retractable from extendible bonds (they appear only together as holder options); SEO drop uses the lecture's 1% to
  4%; the seminar's "$1 million" slip is corrected to $10M (q15-026). Hybrid questions checked against the card, the
  seminar (p27-29) and the textbook.
- **Other:** positional references (none); key-length giveaways (after the fixes no key is longer than every
  distractor); answers reproduced in another stem or in a concept card (`giveaway.py`); shared givens between
  numeric questions of the same archetype.

## Changes

| Id | Issue | Fix |
|---|---|---|
| q15-2056 | "NOT one of the lecture's reasons for under-pricing": the distractor "to protect the underwriter from lawsuits" is the seminar's reason, not the lecture's, so it was a second defensible answer. | Replaced with the lecture's third reason (the traded price reflects the marginal trader, above most IPO buyers); explanation lists the lecture's three reasons and notes the seminar's extra one. Key unchanged. |
| q15-1017 | "sells 20% of it to an investor" can be read as the founder selling her own shares, in which case the cash goes to her and the keyed "smaller share of a larger firm" is wrong. | Stem now says the firm issues new shares and the investor ends up with 20% of the enlarged firm. |
| q15-1030 | Its per-share estimates ($19.04 P/E, $18.04 price/revenue) averaged to q15-1020's answer ($18.54). | New estimates $23.80 and $21.30, range $20 to $25; distractor "$21" → "$25". |
| q15-2017 | Same $12M raise at a $40 subscription price as q15-058 (same archetype, TB Q&P 3). | New givens: $15M at $30, cum $50, ex $47.50 → **3,500,000 shares** (was 900,000); steps, solution, keystrokes, errors (9,500,000; 437,500) and explanation rewritten. |
| q15-2059 | Answer 2,688,172 shares was identical to q15-061's (45/18 = 60/24). | Offer price $24 → $25: key **2,580,645** (same position); distractors 2,568,000 (× 1.07), 2,400,000 (no spread), 2,232,000 (× 0.93). |
| q15-1048 | Same Pine Hill scenario as q15-1046, whose answer ($27 clearing price) is the only step q15-1048 needs. | New scenario (Coldwater Mills, 750,000 shares, clearing $37): **$27.75M** (was $16.2M); four steps and four error values rewritten. |
| q15-2032 | Answer $666.67 identical to q15-2029's key in a near-identical set-up. | Holding 1,000 → 1,250 shares: **$833.33**; errors 1,000 / 5,000 / 166.67. |
| q15-3041 | $97 vs $100 callable/straight pair is the embedded-options card's own worked example. | $95.50 vs $100, gap $4.50. |
| q15-1049 | Step tolerance abs 1 on the 0.4 ratio (anything from −0.6 to 1.4 passed) and on the $34 price; final allocation step missing. | Tolerances 0.01; added "Reid's allocation = 84,000" step. |
| q15-3037 | Step "new interest expense ($ million)" had unit "x". | Unit "$". |
| q15-3063, q15-3064 | Conversion-ratio step had unit "$" and tolerance 0.5. | Unit "shares", tolerance 0.01. |
| q15-3065 | Price-relative step (1.25) had unit "%". | Plain ratio, tolerance 0.01. |
| q15-3020 | Writer flag: key "negative covenant" tied for longest. | Distractor "call provision" → "sinking fund provision". |
| q15-3026 | Writer flag: key "BBB- or higher" the longest. | Distractors now "BB+ or higher", "BBB+ or higher", "BB- or higher" (explanation says why BBB+ is wrong). |
| q15-3034 | Writer flag: key "BB+ to BBB-" tied for longest. | Distractors now "BB- to BB+", "BBB- to BBB+", "CCC+ to BB+" (all within one class). |
| q15-3059 | Stem "trade at about:" + option "about its…"; distractor $1,250 had no derivation. | Stem fixed; distractor → $1,316 (face ÷ share price × conversion price), explained. |
| q15-074 | Options describe the Dutch auction's costs, but the stem did not say which IPO they refer to. | Stem: "Compared with the traditional IPO, how do the Dutch auction's costs differ?" |
| q15-061 | Solution said "sell 2,688,173 shares" while the answer is 2,688,172. | Solution: about 2,688,172 (2,688,173 if rounding up; both within tolerance). |
| q15-1014 | Explanation did not derive the $5.6M distractor. | Now: wrong price $0.75 (cash ÷ old shares) × 7.5M shares. |
| meta c15-dutch-auction | Explain stated "bids at the clearing price are rationed pro rata" as the rule; the lecture gives no rule and the textbook scales every winning bid. | Explain, trap and the Fiona figure row now give both rules and say questions state which one applies (no allocation numbers in the card, so q15-008 is not given away). |
| meta c15-rights-value, c15-ipo-underpricing, c15-issue-costs, c15-hybrids | Worked examples reproduced generated questions verbatim with their answers (q15-068 arbitrage $2.50; q15-059 winner's curse $500; q15-061 2,688,172 shares and q15-063 31.04%; q15-3060's $40 conversion price). | New example numbers, recomputed: arbitrage N = 4, S = $25, cum $40 → P_ex $37, profit $2.80; winner's curse $1,500 vs $5,000; gross-up $28M at $16 → 1,881,720 shares; flotation 24.13%; convertible at $80 → 12.5 shares, $1,200. |

## Checked and left alone (with reasons)
- **q15-3043 (yield to worst):** writer-flagged, but its four numeric options are all the same length ("4.1%", "4.9%",
  "4.5%", "0.8%"), so length gives nothing away. No change.
- **Official multi-part sets** (HW 1126 q15-010…015, S10 Ex 1 q15-016…020, S10 Ex 14.4 q15-023…025, XYZ q15-007…009,
  Wagner q15-021/022, Tesla q15-005/006): later parts restate results of earlier parts ($9.60, N = 4) as the professor's
  example does. Kept by design.
- **Textbook multi-part mirrors** (Aurora Pines q15-054…057 = TB Q&P 2; Glenmore q15-061/062 = TB Q&P 5 and 6): each
  part asks a different unknown and no stem reveals another part's answer.
- **q15-3017** ("most likely" reason a bond trades at 103 vs 97: tighter covenants): follows lecture s46; the other
  options are wrong and "None of the above" is not defensible.
- **q15-3059** keys "about its straight-bond value" for a convertible whose conversion value is below that value,
  as the card says; the option adds a little, which the explanation states.
- **q15-031** (Hertz): option "all three have the same S&P rating of B" checked against the table (S&P B, B, B;
  Moody's B1, B1, B3), so its premise is true and its conclusion (equal rank) is what makes it wrong.
- **q15-052** gives the same right value ($0.89, N = 8, P − S = $8) as the textbook's Q&P 1, with different firm data.
  Not a copy of the problem's numbers.
- **Validator warning** "56 questions use none/all of the above (max 4)": ignored as instructed.

## Final counts
- Questions checked: 258 (30 official, 73 numeric/multistep, 25 MC calc). None deleted, none added.
- Keys/answers changed: 4 answers changed because their givens were changed (q15-2017, q15-2059, q15-1048, q15-2032).
  No keyed answer in the original files was wrong. One question (q15-2056) had a second defensible answer, now removed
  (key unchanged).
- Other fixes: 16 questions (q15-2056, -1017, -1030, -3041, -1049, -3037, -3063, -3064, -3065, -3020, -3026, -3034,
  -3059, -074, -061, -1014; the last two are solution/explanation-only) and 5 concept cards in the meta.
- Validator: `python tools/validate_fin201.py 15 fin201f` → `OK -> content\fin201f\ch15.json`.
  `tools/verify_fin201f.py 3`: static numeric questions pass (527 across 64 files); its failures are the missing
  `verify_fin201f_part3.py` module and part-3 generators without solvers, unrelated to this chapter.

## Doubts for the course owner
1. **Dutch auction allocation:** the lecture asks "who gets allocated what?" but gives no rule. The pack teaches both
   rules and every allocation question states the one it uses; if the professor answered this in class, q15-008 (Daisy
   180,000 under higher-bids-first; 250,000 under the textbook's scaling) should follow his rule.
2. **Textbook-only underwriting terms:** green shoe, lock-up and the red-herring prospectus are not in the lecture
   deck. They appear in q15-078, q15-1033 (green shoe calculation), q15-1045, q15-083 and activities a15-02 and a15-05.
   They are correct but have low exam value; the owner may want to drop q15-1033 at least.
3. **Hybrids:** the lecture covers convertibles only on the review slide; the straight-bond floor (q15-3059, q15-3064)
   and the required share-price rise (q15-3065) come from the seminar and textbook. Simple, but beyond the lecture.
4. **Rights resemble warrants (q15-085)** and the textbook's three SEO-drop reasons (q15-084) are textbook material.
   q15-084 says so in its stem; q15-085 does not (its key follows the textbook's own sentence that a right is a call
   option that most resembles a warrant).
