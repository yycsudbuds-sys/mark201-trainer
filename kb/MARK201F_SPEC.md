# MARK 201 FINAL EXAM pack (course id `mark201f`) — deltas to kb/CONTENT_SPEC.md

The final is TODAY (2026-12-14): 70 multiple-choice questions, 2 hours, NON-cumulative. It covers only:
Ch 2 Marketing Environment, Ch 3 Consumer Behaviour, Ch 4 Market Research, Ch 5 B2B Marketing,
Ch 13 IMC tools (lecture parts 1 and 2), Ch 14 CRM, Ch 15 Strategic Marketing, and the Ethics & CSR lecture.
Textbook: Kerin, Hartley, Bonifacio, Dumont, Koufman (2024), *Marketing: The Core*, 7th Canadian Edition (McGraw Hill).
The instructor's practice questions come from that book's test bank ("TB 02-32 ... Learning Objective 02-01"), and the
syllabus says exams assess lectures AND the textbook. The slides are thin and leave out textbook material, so the
TEXTBOOK chapter (every learning objective, every bolded key term, every figure) must be covered, not just the slides.
The learner has not attended class and has not started studying: content must teach from zero, and questions must be
as hard as a real test bank (scenario-heavy, close distractors).

## Everything in kb/CONTENT_SPEC.md applies, with these changes
- Files live under the course folder:
  - ground truth: `kb/mark201f/inventory_chNN.md`
  - raw slides text: `kb/mark201f/MARK_201_*.txt` (also the PDFs in `C:\Users\austi\OneDrive\Desktop\Marketing F\`)
  - official practice questions: `kb/mark201f/Extra_Chapter_N_Questions.txt` (15 per chapter, answer marked `(XX)`; none for Ethics)
  - output: `content/mark201f/parts/chNN_meta.json`, `content/mark201f/parts/chNN_qK.json`
- Chapter numbers / NN: 02, 03, 04, 05, 13, 14, 15, and **16 = the Ethics & CSR lecture** (`"chapter": 16`).
- IDs are exactly as in the spec (`cNN-slug`, `tNN-k`, `aNN-kk`, `qNN-kkk`), e.g. `c02-environmental-scan`, `q13-104`.
- Validate with: `python tools/validate.py NN mark201f` (meta only: `python tools/validate.py NN mark201f --meta-only`).
  Run from `C:\Users\austi\mark201-trainer`. Set `PYTHONIOENCODING=utf-8` if printing fails.
- ALL 15 official practice questions must be included with `source: "official"` (chapter 16 has none).
- Concepts: 22-32 per chapter (Ch 13 may go to 36: it spans two lectures). Every textbook key term gets a concept or is
  explicitly folded into a parent concept's definition/figure. Every slide bullet must be findable in some concept.
- Each concept's `explain`/`example`/`contrast`/`trap` must be good enough to learn the idea from scratch in 30 seconds.
- Windows gotcha: write JSON files with the Write tool (not shell heredocs). UTF-8, straight quotes.
- In explanations never refer to option letters or positions (the app shuffles options).
