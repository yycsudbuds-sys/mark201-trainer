# Chapter 4 (Market Research) review

Reviewer pass on 2026-12-14. Checked against `kb/mark201f/inventory_ch04.md` and `kb/mark201f/Extra_Chapter_4_Questions.txt`.

## Changes

| Question id | Issue | What I changed |
|---|---|---|
| q04-001 to q04-015 (official) | Checked every answer index against the `(XX)` marks | No change. All 15 keys match the instructor's marks. |
| q04-134 | Ambiguous. The stem "must determine **by September 30** which of three account features..." had a deadline in it, so the distractor "constraint" could also be defended, since a deadline is a constraint. | Removed "by September 30" from the stem. The explanation now also says why the statement is not a constraint. |
| q04-273 | Ambiguous NOT question. A TRUE option had been padded to "Respondents voluntarily participate in routine surveys in most research projects **and without exception**". The absolute wording made a true statement look false, so a student could pick it as the NOT answer. | Removed the padding and rewrote it as a clean true statement: "...routine surveys shared by many marketers". |
| q04-216 | A "distinguishing feature" question whose shared-feature option was padded with "under normal conditions and without exception", which made that option sound off. | Removed the padding and rewrote all four options so that only group discussion under a moderator tells a focus group apart from an in-depth interview. |
| 28 padded options in q04-203, 204, 205, 206, 208, 209, 213, 216, 217, 218, 219, 222, 223, 224, 225, 229, 230, 235, 237, 239, 244, 250, 260, 264, 265, 271, 272, 273 | An earlier automatic length fix had added filler phrases ("in most research projects", "under normal conditions", "as the chapter describes it", "in the usual case", "and without exception"), nearly always to distractors. This gave the answer away in reverse: padded meant wrong. It also put absolute qualifiers on true statements in NOT questions. | Removed all the filler. Where that brought back a length giveaway (19 questions), I lengthened the distractors with real content instead (see the next row). |
| q04-321 | The explanation referred to an option's position ("The first option reverses the two"), but the app shuffles options. | The explanation now names the reversed statement by its content. |
| Length giveaways (63 questions): q04-101, 102, 105, 107, 108, 122, 129, 130, 135, 140, 142, 144, 148, 149, 161, 163, 172, 179, 180, 209, 216, 219, 222, 223, 224, 225, 229, 230, 235, 237, 239, 241, 244, 250, 260, 264, 265, 272, 273, 303, 304, 308, 309, 311, 314, 316, 317, 318, 320, 323, 324, 328, 329, 330, 333, 334, 335, 336, 346, 347, 349, 359, 360 | The keyed option was at least 1.35x longer than every distractor. 44 were flagged at the start and 19 more after the filler was removed. | Lengthened the distractors with plausible, still clearly wrong content. In a few cases I trimmed the key without changing its meaning (q04-140 "Size of the salesforce", q04-148, q04-179, q04-180, q04-209 "Mechanical observation", q04-216, q04-241 "In-person interview", q04-335, q04-360). In NOT questions the true options stay true. `length_check` now reports 0 giveaways. |

Concept cards (`ch04_meta.json`, 32 concepts) and the 6 activities: no factual errors found. Specifically checked: five steps and their sub-tasks, secondary data pros and cons plus the five evaluation criteria (PACCR), Figure 4-2 and Figure 4-5 sources, qualitative vs quantitative lists, survey panel vs omnibus vs syndicated, test-market rule, the NPS formula and the worked example (55 - 20 = +35), the three forecasting approaches, and the privacy bodies. No changes.

## Checked, no change needed
- NPS calculations recomputed: q04-338 (60 - 15 = +45), q04-339 (30 - 50 = -20), q04-340 (45% - 25% = +20). All correct.
- Question-wording samples each show exactly one problem: q04-253 leading, q04-254 ambiguous, q04-255 two questions in one, q04-256 overlap only at $4,000 (the ranges are otherwise exhaustive), q04-257 non-exhaustive, q04-258 unanswerable.
- Every NOT/EXCEPT question was rechecked: the three non-keyed options are true.
- All four true/false items (q04-106, 114, 151, 245) are unambiguous.

## Borderline items left alone
- q04-013 (official): a watching-children scenario is keyed "observational research", but this course also counts observation as quantitative. The instructor's key prefers the more specific label. It is kept as official, and the explanation and concept trap teach the rule.
- q04-133: "judged by whether it lifts repeat visits by 15%" could look like an objective, but "judged by" is the measure-of-success cue (criteria for evaluating solutions). Left as is.
- q04-208: the keyed option "Personal observation (mystery shoppers)" names the example. It is a mild cue but correct, so left as is.
- q04-227 / c04-digital-tools: social listening is called qualitative, following the inventory (textbook). Figure 4-2 lists social media as an "other" primary source. Both are consistent.
- q04-350: "Predictive analytics" is a distractor even though it belongs to the statistical-methods approach. The scenario (gut instinct) is clearly judgment of the decision maker, so the key is not ambiguous.

## Final counts
- Questions read: 228 (15 official + 213 generated); concept cards read: 32; activities: 6.
- Wrong keys fixed: 0.
- Ambiguity fixes: 3 (q04-134, q04-273, q04-216), plus filler removed from 28 options across 28 questions.
- Positional-reference fixes: 1 (q04-321).
- Length fixes: 63 questions. `tools/length_check.py 04` now shows 0 clear giveaways; the key is the longest option in 97 of 208 generated MC questions (46%).
- `python tools/validate.py 04 mark201f`: `OK -> content\mark201f\ch04.json`.
