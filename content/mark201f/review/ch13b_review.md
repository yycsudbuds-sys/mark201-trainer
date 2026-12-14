# Chapter 13 review, reviewer B (topics t13-4, t13-5, t13-6)

Scope: `ch13_q3.json` (q13-301 to 340), `ch13_q30.json` (q13-341 to 369), `ch13_q4.json` (q13-401 to 440), `ch13_q40.json` (q13-441 to 472), plus the concept cards and activities of t13-4/5/6 in `ch13_meta.json` (15 concepts; activities a13-01, a13-04, a13-06). Ground truth: `kb/mark201f/inventory_ch13.md`, raw slides for part 2 (mobile wording), official keys in `ch13_q0.json`.

## Changes

| Item | Issue | Change |
|---|---|---|
| q13-445 | Explanation said which option was "second", "third" and "fourth", but the app shuffles options (and "second" was wrong even before shuffling) | Rewrote it to name each description: monitoring, engagement metrics, optimization metrics |
| q13-416 | Length giveaway: the key had 58 characters and the longest distractor had 42 | Lengthened the three distractors ("...copywriters for the brand", "...respond to it in any way", "...placements the brand buys"); the key is unchanged |
| q13-459 | Ambiguous: "browses several brand sites" could be read as the slide's "connecting" stage | Stem now reads "skims the review articles that come up", which is clearly search and discovery |
| q13-459, q13-460, q13-461 | Path-to-purchase stage names were embellished ("Connecting with the brand", "Purchasing the product"); the slide says "search and discovery as well as connecting and purchasing" | Options now use the slide wording: "Connecting" and "Purchasing" |
| q13-464 | The distractor "It adds a stage that is missing from Chapter 3" was arguably defensible, because "connecting" has no Ch 3 equivalent | Changed it to "It adds a post-purchase stage missing from Chapter 3". That is clearly false, because Ch 3 already has post-purchase behaviour |
| q13-466 | Wrong body name in the key: "Canadian Telecom Association" | Changed to "Canadian Telecommunications Association (CTA)" as on the slide. Lengthened two distractors to keep the key from standing out ("The CRTC, the federal telecom regulator", "The Competition Bureau of Canada") |
| q13-423 | Grammatical-form cue: the key was a noun phrase and the three distractors were imperatives | Key is now "Secure senior management commitment and training" (same meaning) |
| q13-443 | Article cue: the stem ended "classed as an:", which rules out "pretest measure" on grammar alone | Stem now ends "classed as a(n):" |
| q13-310 | The stem said the approach goal was to "move toward the demo" after the rep had already demonstrated a chair, so "demo" and "presentation" could be confused | Changed to "move into the full sales presentation" (the slide's "transition to the presentation") |
| c13-mobile-marketing figure | The best-practice item split the stages as "(search, discovery, connecting, purchasing)", which is not the slide wording | Now reads "(mobile is used for search and discovery, connecting and purchasing)" |

No wrong answer keys were found. Every "NOT/EXCEPT" item was checked: the other options are all true per the inventory (q13-303, 316, 320, 328, 337, 342, 352, 359, 366, 404, 411, 422, 428, 436, 442, 447, 461, 469). Every metric item matches Fig 13-12: retention rate, CTR, CPM, CPA and conversion rate are optimization metrics; clicks, views, reach, share of voice and brand awareness are engagement metrics. Selling-stage order, stage objectives and the trial/assumptive close definitions all match the slide table.

## Borderline, left alone
- q13-338 (why a quick crisis response matters): the distractor "Speed lets the firm control the message the media runs" might tempt a student. It conflicts with PR's listed weakness (no control over media messaging), so the key stands.
- q13-334: "salvage its image" in the stem could pull a student towards image management. The wording comes from the official Q13 definition of crisis management, so it stays.
- q13-363: "Product placement" as a distractor for a paid influencer video. Product placement is defined as inclusion in a movie or TV program, so it is not a second correct answer.
- q13-464 and the c13-path-to-purchase contrast: "path-to-purchase stresses touch points, especially mobile" is an interpretation, not slide text. It is the only defensible option once the distractor fix above is in.
- c13-selling-process explanation: it mentions presentation formats (stimulus-response, formula, need-satisfaction), which the inventory tags as US-edition textbook material. They appear only as background, and no question in this share depends on them.
- q13-436: "The other three options appear in its definition" does not point to a position, so it was left.

## Final counts
- Questions read: 141 (q3: 40, q30: 29, q4: 40, q40: 32). Concept cards read: 15. Activities read: 3.
- Wrong keys fixed: 0. Ambiguity or cue fixes: 6 (q13-459, 464, 310, 423, 443, and the stage wording in 459/460/461). Factual fixes: 2 (q13-466 CTA name, mobile best-practice figure). Positional-reference fixes: 1 (q13-445). Length fixes: 1 (q13-416). No questions deleted, no ids changed.
- `python tools/length_check.py 13`: 0 clear giveaways. `python tools/validate.py 13 mark201f`: `OK -> content\mark201f\ch13.json` (the existing warnings about 36 concepts and 5 all/none-of-the-above items come from the official questions).
