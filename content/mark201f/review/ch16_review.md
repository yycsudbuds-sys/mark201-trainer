# Chapter 16 (Ethics and CSR lecture) review

Reviewer pass, 2026-12-14. Ground truth: `kb/mark201f/inventory_ch16.md` (the slides). This lecture has no official practice questions.
I read all 186 questions (164 mc, 16 tf, 6 fill), all 27 concept cards, 5 topic summaries and 6 activities.

**Wrong answer keys found: 0.** Every key matches the slides. I rechecked all 27 "NOT" items (the other three options are true in each), all tf items, the 2x2 grid cells, the regulator, channel and law items (Competition Bureau / Ad Standards / CRTC / CMA; CASL / PIPEDA / DNCL / OBA) and social vs societal marketing. No question depends on which factor is "the third factor".

## Changes

### Ambiguity and content
| id | issue | change |
|---|---|---|
| q16-115 | Lavish gifts to a purchasing agent that "would breach the buying rules of its Canadian clients" could be read as business culture (Kerin covers bribery under business culture's ethics of competition) or as the clients' corporate culture. | Stem now contrasts a social courtesy in one export country with something "widely seen as improper in Canadian society", so only societal culture and norms fits. The matching concept-card example (c16-societal-culture-norms) was aligned. |
| q16-137 | The stem held corporate culture and industry norms constant but not society, so "different societal cultures" was arguable. | Added "grew up in the same community". Explanation now names all three environments as held constant. |

### Explanations that referred to option positions (the app shuffles options)
| id | change |
|---|---|
| q16-105, 106, 110, 111, 112, 117, 126, 128, 129, 131, 136, 144, 145, 150, 253 | Replaced "the first/second/third/last option", "in turn" and "respectively" with the option content. |
| q16-151 | Explanation now also covers the new overselling-private-goods distractor. |

### Length giveaways (`tools/length_check.py 16`: 20 flagged, now 0)
| id | change |
|---|---|
| q16-106, 109, 119, 126, 128, 133, 135, 143, 145, 157, 204, 225, 228, 315 | Made the distractors longer. Meaning and key are unchanged. |
| q16-150, 151, 223, 226, 254 | Shortened the keyed option a little and made the distractors longer. q16-151's nonsense distractor ("competition is reduced by public goods") is now "oversells private goods at the expense of public goods". |
| q16-261 | The swapped-definition distractor now has the same full wording as the key, and the other two are longer. |

## Borderline, left alone
- **q16-245 to q16-249 (c16-csr-in-practice: triple bottom line, cause marketing, greenwashing, social audit).** Every one of these items is a [beyond slides] textbook term, so each question depends on non-slide content. The keys are correct per Kerin. I kept them because the validator needs at least 5 questions per concept, and deleting them would also mean deleting the concept card. The card already labels them as textbook context. Lowest study priority.
- **q16-323, 326, 327 (DNCL five-year registration).** These are keyed to the slide's "five years, then re-register". Current CRTC rules no longer expire registrations. Each stem says "according to the (course) slides", so the keys are right for this course.
- **q16-239 (marketplace = fair dealings with suppliers and partners).** The slide only lists "Marketplace". Reading it as suppliers, partners and competitors follows Grewal and is the only option that fits, so I kept it.
- **q16-149.** The stem mentions a price "six times production cost", which hints at markups, but excessive markups is not among the options. Only advertising and promotion costs fits.
- **q16-310, q16-317.** Enforcement and complaint handling are textbook detail. Each stem carries the deciding cue ("government law-enforcement agency" or "industry-run body"), so the key does not depend on that detail.
- **q16-130 and q16-124.** A student who knows only the slides might link "a company's code of ethics" to business culture's "codes of conduct in business dealings". In both questions the keyed answer can be reached without settling that, and q16-124 says "internal code".

## Final counts
- Questions: 186 (0 official). Concepts 27, topics 5, activities 6. All ids unchanged and nothing deleted.
- Wrong keys fixed: 0. Ambiguity fixes: 2. Positional-reference fixes: 15. Length-giveaway fixes: 20. Concept-card edits: 1 (an example aligned with q16-115).
- `python tools/length_check.py 16`: 0 clear giveaways. The correct option is the longest in 71/164 mc (43%).
- `python tools/validate.py 16 mark201f`: `OK -> content\mark201f\ch16.json`.
