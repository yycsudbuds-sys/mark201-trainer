# Chapter 14 (CRM) review

Reviewer pass, 2026-12-14. Ground truth: `kb/mark201f/inventory_ch14.md` plus `Extra_Chapter_14_Questions.txt`.

## Official questions (q14-001 to q14-015)
I checked all 15 `answer` indices against the `(XX)` marks: 1b, 2b, 3b, 4c, 5c, 6b, 7b, 8b, 9d, 10a, 11b, 12a, 13c, 14c, 15c. **All match, so no index changes were needed.** The writer had already fixed two typos ("a outstanding" to "an outstanding" in 002, "in risk" to "at risk" in 008). Wording and options are otherwise verbatim.

## Changes

### Keys, ambiguity and content
| id | issue | change |
|---|---|---|
| q14-112 | Ambiguous. The shop "advertises" speed and low price and also "promises" quality, so any one of the three could be the one that gives. | Stem now has speed and price locked by guarantees (late jobs free, price match), which leaves quality as the trade-off. Explanation aligned. |
| q14-340 | Second defensible option. "Customer reacquisition" fits a customer who asks to cancel (inventory: reacquisition starts with customers "in jeopardy of being lost"), and the explanation wrongly said reacquisition applies only after customers lapse. | Distractor replaced with "Focusing on high-profit customers" (one of the five ways). Explanation rewritten. |
| q14-110 | Giveaway: the keyed option restated the quote in the stem almost word for word. | Keyed option reworded to "Customers judge more than price, so a bargain cannot hold them if quality disappoints". Meaning unchanged. |
| q14-335 | Explanation said "Only the first option is a market-wide figure". That is a positional reference, and it pointed at the wrong option. | Now names the city-wide 25% of grocery sales. |
| q14-104, 113, 114, 119, 120, 130, 145 | Explanations referred to "the first option", "the second", "the third" or "the last", but the app shuffles options. | Each now names the content of the option it means. |
| q14-257 | Explanation said dropping non-top customers leaves "the firm" open to poaching. The textbook says it leaves the HIGH-VALUE customers open to poaching. | Wording corrected. |
| meta c14-customer-acquisition | The contrast claimed acquisition is "the most expensive of the three per customer". The inventory does not support that claim about reacquisition. | Changed to "Selling to a new customer costs more than selling to a current one." |

### Length giveaways (`tools/length_check.py 14`: 41 flagged, now 0)
For each flagged question I either trimmed the keyed option, lengthened the distractors, or did both. No meanings or keys changed.

- **q1 file:** 109, 114, 116, 118, 129, 132, 136
- **q10 file:** 143, 145, 146, 163, 164, 165, 166
- **q2 file:** 216, 227, 229, 230, 233, 234, 237, 240
- **q20 file:** 245, 247, 250, 262, 265
- **q3 file:** 305, 310, 311, 319, 325, 333, 339
- **q30 file:** 341, 348, 349, 350, 352, 353, 357

Example: in q14-319 the data-mining keyed option keeps the textbook definition word for word, and the three distractors were lengthened instead.

## Borderline, left alone
- **q14-113** (customer value vs CPV). The keyed option calls customer value "the firm's orientation of delivering worthwhile offerings". That is the slide's framing (marketing starts with good products, plus a value marketing orientation), not a textbook definition. The other three options are clearly wrong, so only one answer is defensible.
- **q14-139 and q14-133** (a brand's reply on X counts as an interactive touch point, even though a person writes it). This follows the inventory, which lists social media under interactive.
- **q14-148** ("Strategic CRM" as a distractor). Some other textbooks list strategic CRM as a fourth type, but it can never be the answer to "which type streamlines processes".
- **q14-342** (increasing longevity vs reducing defection). The distinction is fine-grained, but only one option is defensible.
- **q14-353** is a near-copy of official q14-008. I kept it as reinforcement.
- **Pre-existing length skew.** The keyed option is still the longest in 96 of 178 generated MC questions (53%), but none are clear giveaways now.

## Final counts
- **Read:** 208 questions (15 official, 193 generated), 29 concept cards, 6 activities.
- **Wrong keys fixed:** 0 (official 0/15, generated 0/193).
- **Ambiguity fixes:** 2 (q14-112, q14-340).
- **Other content fixes:** 1 echo giveaway (q14-110), 8 positional explanations, 1 explanation precision fix (q14-257), 1 concept-card fix.
- **Length giveaway fixes:** 41.
- **Deletions or additions:** none. `python tools/validate.py 14 mark201f` gives `OK -> content\mark201f\ch14.json`.
