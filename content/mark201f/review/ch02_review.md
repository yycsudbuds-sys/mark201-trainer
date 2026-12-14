# Chapter 2 review (The Marketing Environment), final-exam pack `mark201f`

Reviewer pass on 2026-12-14. I read every question (231: 15 official and 216 generated), all 31 concept cards, the 6 topics and the 6 activities, and checked them against `kb/mark201f/inventory_ch02.md` and the raw slide text.

All 15 official answer indexes match the `(XX)` marks in `Extra_Chapter_2_Questions.txt`. I also recomputed all 6 income `calc` questions (q02-004, 252, 253, 254, 255, 256): every keyed value and every distractor rationale is correct.

## Changes

| Question / item | Issue | Change |
|---|---|---|
| q02-143 | Ambiguous stem. It said the target was "less materialistic than their parents, who were mostly born between 1946 and 1965". Being the boomers' children is the millennial cue (q02-149 teaches exactly that), and the explanation's "their parents are the boomers" contradicted q02-149. | Stem now compares the target with "the baby boomers (born 1946-1965)", which is the textbook's Gen X contrast. Explanation rewritten to match. |
| q02-230 (T/F) | Not clear-cut as written. The slide lists "Weight loss drugs" as its own Culture bullet, not as part of "Healthy living, food consumption". | Statement now reads "a cultural trend within social forces, listed alongside healthy living and food consumption" (still True). Explanation rewritten. |
| c02-healthy-living card | The definition folded weight-loss drugs into healthy living, but the slide lists them as a separate bullet. | Definition now says the slides list weight-loss drugs right beside healthy living, under culture. |
| q02-160 | The explanation said "the second option is impossible", which is a position reference, and it pointed at the wrong option: the impossible one is the 50,000 total with a 100,000 core. | Explanation now names that option by its content. |
| q02-110 | Position reference ("The second option") in the explanation. | Now names the content of that option. |
| q02-129 | Position reference ("the last option") in the explanation. | Now names the content of that option. |
| q02-231 | "...respectively" depends on option order, but the app shuffles options. | Each definition is now named together with its force. |
| q02-316 | Factual slip: VIA Rail has no Edmonton-Calgary service. | Changed to intercity buses, and updated the explanation to match. |
| q02-216 | Length giveaway (119 vs 86). | Trimmed the keyed Ipsos statement to its core claim. |
| q02-225 | Length giveaway. | Key changed to "Healthy living and food trends". |
| q02-235 | Length giveaway (42 vs 19). | Key changed to "The advertising standards code"; distractors lengthened. |
| q02-242 | Length giveaway. | Key trimmed; the three macro distractors lengthened. |
| q02-251 | Length giveaway. | Key trimmed; distractors lengthened. |
| q02-259 | Length giveaway. | Dropped the extra clause from the key. |
| q02-301 | Length giveaway. | Key trimmed; distractors lengthened. |
| q02-337 | Length giveaway. | Key changed to "Industry self-regulation". |
| q02-342 | Length giveaway. | Key trimmed; distractors lengthened. |
| q02-343 | Length giveaway. | Key trimmed; distractors lengthened. |
| q02-349 | Length giveaway. | Key trimmed (CMA code of ethics); distractors lengthened. |
| q02-363 | Length giveaway. | Key trimmed. |
| q02-365 | Length giveaway (30 vs 11). | Distractors made more specific ("Spam (unsolicited bulk messaging)", "Mobile showrooming", "Social TV advertising"). |
| q02-366 | Length giveaway. | Key changed to "The Privacy Commissioner". |
| q02-370 | Length giveaway. | Key trimmed; distractors lengthened. |

None of the meaning-preserving length edits changed which option is keyed.

## Borderline, left alone

- **q02-264.** An AI tool is a technological force, and a rival using it is a competitive force. This follows the c02-technological-forces card, but a student could argue that both are technological. I kept it because the stem separates the tool from the rival's action.
- **q02-226.** Weight-loss drugs are treated as illustrating healthy living. That is loose, given the separate slide bullet, but the key (men sharing household duties) comes from the official question and is clearly the outlier.
- **q02-315.** A pizza franchise in another province is called a "direct competitor" in the explanation. This is debatable because it serves a different market, but the question asks for the INDIRECT competitor, so the key is unaffected.
- **q02-157.** "Most ethnically diverse generation so far" is not in the inventory, but it is a widely stated true claim, and the key (preferring traditional ads) is unambiguous.
- **q02-127.** The "gathering more data in all areas" distractor is somewhat plausible. The key (skipping the clustering and impact steps) is clearly better.

## Final counts

- Questions read: 231 (15 official, 216 generated). Concept cards read: 31. Activities read: 6.
- Wrong answer keys fixed: 0. All official keys and all income calculations are correct.
- Ambiguity and factual fixes: 4 (q02-143, q02-230, q02-316 and the c02-healthy-living card).
- Positional-reference fixes in explanations: 4 (q02-110, q02-129, q02-160, q02-231).
- Length fixes: 15. `tools/length_check.py 02` now reports 0 clear giveaways.
- Questions deleted: 0. `python tools/validate.py 02 mark201f` passes: `OK -> content\mark201f\ch02.json`.
