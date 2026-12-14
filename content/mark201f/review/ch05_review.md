# Chapter 5 (B2B Marketing) review

Reviewer pass on 2026-12-14 against `kb/mark201f/inventory_ch05.md` and `kb/mark201f/Extra_Chapter_5_Questions.txt`.

## Official questions (q05-001 to q05-015)
All 15 `answer` indexes match the `(XX)` marks in the Extra questions file (1d, 2c, 3c, 4b, 5c, 6d, 7c, 8c, 9b, 10b, 11d, 12a, 13a, 14c, 15a). No changes.

## Changes

| Question | Issue | Change |
|---|---|---|
| q05-326 | Ambiguous: stem "Which feature separates a straight rebuy from a new buy?" let every new-buy feature count as "separating" the two | Stem now "Which feature is true of a straight rebuy but NOT of a new buy?"; options rebalanced for length; explanation no longer says "the other three options" |
| q05-345 | Location scenario said "Alberta's oil-patch region", an industry cue that points to type of customer | Changed to "Alberta's Calgary-Edmonton corridor" |
| q05-341 | Keyed option was the only sentence fragment among full sentences (format giveaway) | "A short decision time" changed to "The decision time is short." |
| q05-140 | Stem "identifies an:" ruled out "sector" and "subsector" by grammar | Changed to "a(n):" |
| q05-215 | Explanation said "the first option fails" (positional) + length giveaway | Explanation names the claim; keyed option trimmed, distractors lengthened |
| q05-225 | Explanation said "the last options" (positional) | Explanation names the role list and the segmentation list |
| q05-230 | Explanation said "The first option swaps..." (positional) + length giveaway (196 vs 114) | Explanation names the claim; keyed option trimmed, distractors lengthened |
| q05-256 | Explanation said "The first option reverses..." (positional) + length giveaway | Explanation names the claim; keyed option trimmed, distractors lengthened |
| q05-235 | Length giveaway | Keyed option trimmed (references + guarantee), distractors lengthened; explanation wording matched |
| q05-205, 206, 207, 209, 214, 216, 218, 221, 222, 242, 251, 258, 263, 265, 266, 305, 314, 322, 327, 335, 351, 368 | Length giveaways flagged by `tools/length_check.py` | Distractors lengthened plausibly and/or keyed option trimmed; meaning and key unchanged |
| a05-06 (activity) | "Oil and gas firms in Alberta" matched to customer location but also fits type of customer | Now "Concentrating the sales force on clients clustered in the Calgary-Edmonton corridor" |
| c05-reseller-markets (contrast) | "A retailer that packages and resells" suggests repackaging, which reads like reprocessing | Now "stocks and resells the same product unchanged" |

`length_check.py 05` after edits: 0 clear giveaways (was 27); correct option is the longest in 53% of generated MC questions.

## Borderline, left alone
- q05-005 / q05-223 (mutual buying = supply partnership): this matches the official key. No question offers both reciprocity and supply partnership for a mutual-buying scenario. q05-301 and q05-316 list both terms, but they ask about other definitions, so neither one is a second correct answer.
- q05-313 keys "initiators" as NOT one of the textbook's five roles, which matches the inventory. The concept card notes that Kotler and the slide quote use "initiate".
- q05-308 (line operators giving feedback = users): someone could argue "influencer", but the stem's cue is "who will actually run" the mixer, and that is the textbook definition of users.
- q05-262 (installed the same system at two other refineries = past performance): someone could argue technical capability, but a track record is the textbook cue for past performance.
- q05-159 (true/false: direct purchasing "typically" bypasses intermediaries): Kotler says "often". The statement is still true as written.
- c05-nonprofit-markets says a hospital or university "may be public (government) or private non-profit". The inventory lists both as non-profits. No question depends on this.
- c05-government-markets trap lists Crown corporations as government buyers. This is not in the inventory but is reasonable, and no question tests it.

## Final counts
- Questions read: 215 (15 official + 200 generated), plus 30 concept cards and 6 activities
- Wrong keys fixed: 0
- Ambiguity fixes: 4 questions (q05-326, q05-345, q05-341, q05-140) + 1 activity item (a05-06)
- Positional-reference fixes: 4 (q05-215, q05-225, q05-230, q05-256)
- Length-giveaway fixes: 27
- Concept-card fixes: 1 (c05-reseller-markets contrast wording)
- Questions deleted: 0. `python tools/validate.py 05 mark201f` -> OK.
