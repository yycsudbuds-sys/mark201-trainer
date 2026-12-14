# Chapter 3 (Consumer Behaviour) — fact-check review

Reviewed 2026-12-14 against `kb/mark201f/inventory_ch03.md` and `kb/mark201f/Extra_Chapter_3_Questions.txt`.

## Official questions (q03-001 to q03-015)
All 15 `answer` indexes match the `(XX)` marks in the source file, and the option order matches too. No changes. q03-014's stem stays lightly reworded because the source repeats question 8.

## Changes

| Question | Issue | Change |
|---|---|---|
| q03-208 | Ambiguous: "wants to fit in with the team" could be read as a social-need motive (psychological) rather than a reference group (socio-cultural) | Stem now says the club members' choices are "the standard for her own" (the reference-group definition) |
| q03-209 | Ambiguous: "feeling hungry" reads as a drive or motivation (psychological), competing with the keyed situational answer | "hungry" replaced with "tired ... after a long shift", so the cues are mood (antecedent state) and time (temporal effect) |
| q03-212 | Ambiguous: moving tires "to the front window" could be read as physical surroundings (situational) | Stem now has a price cut plus a flyer promotion; explanation rewritten to match |
| q03-271 | Ambiguous: "repeatedly pair ... until shoppers automatically link" echoes the behavioural-learning definition ("automatic responses through repeated exposure") | "automatically link" replaced with "connect the brand with the idea of" (cognitive learning per the official cake-mix key) |
| q03-352 | Ambiguous: the stem said children "often decide which brand", which describes the decision maker, but the key is influencer | "decide" replaced with "sway which brand their parents choose" |
| q03-265 | Generalization vs cognitive learning (sensitive spot) | Explanation now says why cognitive learning does not fit: no message links two ideas; shoppers carry their response over to a similar stimulus |
| q03-247 | Explanation referred to option positions ("respectively") | Each distractor is now named by its content |
| q03-273 | Explanation referred to positions ("first two options", "the last one") | Distractors are now named by their content |
| q03-274 | Explanation referred to a position ("the last option") | Distractors are now named by their content |
| q03-326 | Explanation referred to a position ("The last option") | Now refers to the "way people see themselves" option |
| c03-routine-problem-solving (trap) | Wording could be read as saying "routine response behaviour" itself is stimulus discrimination | Reworded: tasting a difference between similar products is stimulus discrimination, not a problem-solving variation |
| q03-101, 119, 126, 133, 142, 150, 152, 162, 166, 171, 211, 232, 235, 240, 250, 316, 338, 356 | Length giveaway (correct option at least 1.35x the longest distractor) | Distractors lengthened plausibly and/or the keyed option trimmed, with meaning unchanged. In q03-232 the weak "Safety needs" distractor was swapped for "Physiological needs". In q03-133 the explanation was adjusted to the new wording |

## Borderline, left alone
- q03-322 (Lakeshore soup, reformulated last year): "add a new attribute" might look plausible, but the reformulation already happened and the stem asks what to do now about consumers' outdated belief, so changing beliefs is the only fit. The explanation covers this.
- Meta card c03-attitude-change: example (2), "stamps freshness dates ... freshness is what matters most", could look like adding an attribute. It is the textbook's own example (Pepsi freshness dating) of changing perceived importance, so it was kept.
- q03-302: the explanation says an evoked set is "several" brands. Strictly, an evoked set can be small, but the reasoning still points to brand loyalty, and the key is correct.
- q03-145: the explanation maps "larger in-store displays" to the purchase decision stage. That is debatable, but it does not affect the key (follow-up service is post-purchase).
- q03-168 (empty shelf, compares two other peanut-butter brands = limited): fits the inventory's "familiar product class, unfamiliar brand" cue for limited problem solving.

## Final counts
- Questions read: 228 (15 official + 213 generated), plus all 31 concept cards and 6 activities
- Wrong keys fixed: 0 (all 15 official keys verified)
- Ambiguity fixes: 5 (q03-208, 209, 212, 271, 352) plus 1 clarifying explanation (q03-265)
- Positional-reference fixes: 4 (q03-247, 273, 274, 326)
- Concept-card fixes: 1 (routine problem solving trap)
- Length fixes: 18. `tools/length_check.py 03` now reports 0 clear giveaways (correct option is the longest in 35% of generated MC)
- Validator: `python tools/validate.py 03 mark201f` -> `OK -> content\mark201f\ch03.json`
