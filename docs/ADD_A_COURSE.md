# Adding a course pack

A course is a self-contained pack: its content, campaign geography, exam settings and copy. Nothing in the engine or
the views knows a course by name. Adding one touches four places and never changes an existing course.

The MARK 201 Final pack (`mark201f`) is the best model to copy: it was added last, reuses the shared province map,
and has no course-specific renderers.

## 1. Pick an id

Lower case, no spaces, no hyphen: `buan212`, `acct311`. The id becomes the prefix of every concept, topic, question
and activity id (`buan212-c03-sampling`), the key of the player's course state, and the `course_id` of their row in
`course_progress`. It can never be renamed afterwards, because player progress is stored under it.

## 2. Write the content

```
content/<id>/parts/chNN_meta.json     topics, concepts, activities for chapter NN
content/<id>/parts/chNN_q1.json ...   questions, at most 40 per file
```

The schema is in `kb/CONTENT_SPEC.md` and the checking procedure in `kb/REVIEW_SPEC.md`. In short:

- Concept: `{ id: "cNN-slug", topic: "tNN-k", term, definition, explain, example, contrast, trap, mnemonic, figure }`.
  `figure` is optional: `{ type: "table", title, head: [...], rows: [[...]] }` or `{ type: "list", title, items: [...] }`.
- Question: `{ id: "qNN-kkk", concept, also: [], type: "mc" | "tf" | "fill", angle, difficulty: 1-3, stem, options: [],
  answer: <index>, explanation, source: "official" | "generated" }`. Angles: `define, identify, apply, contrast, not,
  why, calc, order`. Typed answers (`numeric`, `multistep`) follow the FIN 201 format: see `tools/validate_fin201.py`.
- Every concept needs at least five questions over four angles, including `identify` and one of `contrast` / `not`.
- Ids inside the part files carry no course prefix. The build step adds it.

Register the course in the `COURSES` table at the top of `tools/validate.py` (its content folder and how many
official practice questions each chapter must carry), then validate and merge each chapter and fix what it reports:

```
python tools/validate.py NN <id>
```

This writes `content/<id>/chNN.json`. A course with typed numeric answers uses a copy of `tools/validate_fin201.py`.

## 3. Bundle it

Copy `tools/build_mark201f.py` to `tools/build_<id>.py` and change two things: `COURSE = "<id>"` and `CHAPTER_META`
(one entry per chapter: `color`, `short`, `tag`, `province`, `numeral`). Run it, then the main build, which stamps
the service worker:

```
python tools/build_<id>.py      # writes app/courses/<id>/data.js with every id prefixed
python tools/build.py           # re-stamps sw.js
```

## 4. Write the pack

Copy `app/courses/mark201f/pack.js` to `app/courses/<id>/pack.js` and edit the `PACK` object:

| Key | What it is |
|---|---|
| `id`, `title`, `name`, `sub` | The id from step 1, the short title on cards ("BUAN 212"), the campaign name, the one-line scope |
| `content` | The imported `CONTENT` from `./data.js` |
| `order` | Chapter numbers in campaign order |
| `chapterMeta(num)` | `{ icon, scene, roman }` per chapter. Icons are names from `app/icons.js`; scenes are province landscapes from `app/scenes.js` |
| `geo` | The campaign map. Reuse the eight Roman provinces by borrowing them, as `mark201f` does with its `BORROW` table, or define your own `prov`, `roads`, `seaLanes`, `ridges` |
| `exam` | `date` (ISO local time, e.g. `2027-02-27T09:00`), `title`, `sizes`, `defaultN`, `paces`, `defaultPer`, `tip`, and optionally `format: { minutes, mc, weights }` to mirror the real paper |
| `boss` | `{ n, pass }`: questions in a chapter boss and the share needed to win |
| `copy`, `plan` | The welcome line, the cohort wording and the study plan shown at camp |
| `math` | `true` only for a pack with formulas. Inline typesetting is opt-in, so prose such as "24/7" or "B2B" in a pack without it is never turned into a fraction |
| `learn` | `'cards'` for one card per concept; leave it out for the six-slide lesson |
| `legacy` | `{ exportType: null }` for every new pack |

## 5. Register it

Add one line to `COURSES` in `app/courses/index.js`:

```js
{ id: 'buan212', title: 'BUAN 212', name: 'Imperium Analytics', sub: 'Midterm 1 · Chapters 1–4', ready: true,
  color: '#6FA0B8', load: () => import('./buan212/pack.js') },
```

- `ready: false` shows the card as "Opens soon" while the content is still being written.
- `status: 'archived'` puts a course on the shelf by default. Leave it out for a live course.

Then add the new files to `CORE` in `sw.js` (`./app/courses/<id>/pack.js` and `./app/courses/<id>/data.js`) so the
course works offline, and add the validate and build lines to `tools/release.sh`.

## 6. Status and exam dates

A course is **active** until its exam is over. Six hours after the exam's start it becomes **Campaign complete**: the
countdown chip in the header disappears and the Forum card says so. Nothing is locked; a complete course stays open
for review. A player can then:

- set a new exam date (Forum card, "Exam date", or Settings inside the course), which makes it active again;
- **archive** it, which moves it to a compact row on the shelf, or reopen it later.

Both are stored per player in that course's own state (`settings.examDate`, `settings.status`), so they follow the
player across devices and never change the pack. The helpers are `examInfo()` and `courseStatus()` in
`app/courses/index.js`.

## 7. Check it

```
node tools/nobleed_test.mjs          # no id of the new course collides with another
bash tools/release.sh                # the whole gate, with the local server on :8791
python tools/contrast_audit.py --only <state>   # if the pack adds its own screens
```

Open the Forum: the new card should show 0% ready, the days to its exam, and "Begin". Answer a few questions, reload,
and confirm the XP is still there and the other courses did not move. A new course needs no database change: the
first save creates its `course_progress` row.

## A cumulative course

`fin201f` is the worked example (see ARCHITECTURE.md §10.8). Reuse an earlier course's chapter files by bundling them
again under the new prefix, give the pack `parts` (the paper's weighting by part), `fronts` (one chapter per part open
from the start) and, if students already hold records in the earlier course, `carry`. More than twelve provinces is
fine: the map switches to dense labels by itself. Keep `exam.format.weights` summing to 1 and to each part's share;
`tools/exam_format_test.mjs` checks both.
