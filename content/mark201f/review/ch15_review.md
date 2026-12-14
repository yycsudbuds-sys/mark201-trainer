# Chapter 15 (Strategic Marketing Planning) review

Reviewer pass, 2026-12-14. Ground truth: `kb/mark201f/inventory_ch15.md` plus `Extra_Chapter_15_Questions.txt`.

## Official questions (q15-001 to q15-015)
I checked all 15 `answer` indices against the `(XX)` marks: 1c, 2b, 3d, 4d, 5b, 6d, 7c, 8b, 9b, 10c, 11b, 12c, 13c, 14a, 15c. **All match, so no index changes were needed.** The writer had already fixed the source typos ("BGC" to "BCG", "calculate" to "calculated", "pools tables" to "pool tables", "mid-1990's" to "mid-1990s", "complaints ... pouring in" to "came pouring in"). The rewording of q15-011 and q15-015 (needed to keep both duplicates) was left as it is.

## Changes

### Keys, ambiguity and content
| id | issue | change |
|---|---|---|
| q15-228 | Second defensible option in a NOT question. "Invest to hold its share in the growing market" is not one of the inventory's plans for a question mark (invest to make it a star, or phase it out), so it could also be picked as "NOT a typical plan". | Replaced with "Weigh whether its growing market justifies more investment". Explanation aligned. |
| q15-265 | Second defensible option in a NOT question. "A new loyalty-app service to current customers" reads as a penetration tactic (a15-03 classes a loyalty card as penetration), so it is also arguably NOT product development. | Replaced with "Introducing a new line of bottled smoothies for current customers". |
| q15-271 | Second defensible option in a NOT question. "A Canadian café chain for coffee drinkers" targets Canadian adults, the firm's current market, so it could be read as product development rather than diversification. | Changed to "Opening a chain of cafés in Australia for coffee drinkers", which is clearly a new product in a new market. |
| q15-256, 306, 313, 315, 343, 354 | Explanations referred to "the first option", "the second option", "the third pair" or "the last pair", but the app shuffles options. | Each one now names the content of the option it means. |
| q15-236, q15-272 | True/false explanations began "Corrected:". | Now begin "False." |
| q15-139 | The explanation named "a quarterly dollar figure" after the option text changed (see length fixes). | Explanation now says "next quarter's sales target". |

No keyed answer was wrong. All three market-share `calc` questions were recomputed and are correct: q15-156 6/(6+18) = 25%; q15-157 4.5/0.15 = $30M; q15-158 8/50 = 16% then 9/75 = 12%. q15-159 (flat $5M sales, share 10% to 14%, so the industry shrank to about $35.7M) is also right. No question uses the dashboard's 5.15% conversion rate.

### Length giveaways (34 flagged by `tools/length_check.py 15`, all fixed)
Distractors were lengthened, the keyed option was trimmed, or both. The meaning of every option is unchanged.
q15-120, 139, 144, 145, 155, 201, 205, 213, 216, 220, 223, 234, 245, 249, 311, 313, 321, 323, 325, 327, 328, 329, 332, 333, 343, 345, 351, 354, 356, 360, 361, 365, 369, 370.
For q15-325 and q15-333 the key is the step name "Market-product focus and goal setting", which can't be shortened. The distractors became "Situation analysis and SWOT", "Marketing program and budget" and "Evaluation and corrective action".
After the fixes: 0 clear giveaways (it was 34). The correct option is the longest in 74 of 200 generated MC questions (37%, down from 44%).

### Concept cards (`ch15_meta.json`)
No factual errors found. I checked them against the inventory:
- the BCG quadrants, axes (high share on the left), cash roles and plans;
- the Ansoff cells and the Ben & Jerry's examples;
- the three levels and the seven goal types;
- the Figure 15-5 steps and phases (evaluation, not control), the implementation components and the Figure 15-7 mix elements;
- the dashboard figures (CPC 1,853/1,531 = $1.21; cost per conversion about $17.31/17.32; the conversion rate is only labelled "as reported").

No edits were made.

## Borderline, left alone
- **q15-320**: "its best installers keep quitting for higher pay at competitors" is keyed as a weakness. The competitor pay is an outside element, but the item describes the firm's own retention problem, and no option offers threat/threat. Only one option fits.
- **q15-102**: a five-year statement about a one-of-a-kind experience that reaches membership and revenue targets is keyed as strategy. It matches the strategy definition word for word. A mission states scope (customers, markets, products, technology, values), which the statement doesn't.
- **q15-347**: the explanation discusses "evaluation" although evaluation isn't an option there. This is harmless and doesn't contradict the key.
- **q15-355**: "rerouting delivery trucks" as a marketing tactic is a bit loose (place/logistics), but it is clearly day-to-day and not strategy. The key is unaffected.
- **q15-226**: the stem says stars and question marks both "need a lot of cash". This is consistent with the inventory: a star "needs extra cash to finance its own rapid growth".

## Final counts
- Questions read: 224 (15 official + 209 generated). 30 concept cards and 6 activities were also checked.
- Wrong keys fixed: 0 (official keys verified 15/15).
- Ambiguity fixes: 3 (q15-228, q15-265, q15-271).
- Positional/explanation fixes: 9 (6 positional, 2 "Corrected:", 1 explanation sync).
- Length fixes: 34.
- Validator: `python tools/validate.py 15 mark201f` gives `OK -> content\mark201f\ch15.json` (224 questions, 30 concepts, 6 activities).
