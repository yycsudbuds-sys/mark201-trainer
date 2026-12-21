# MARK 201 Imperium — architecture notes (as found, 2026-10-29)

Written before the FIN 201 expansion. Everything below describes the app as it existed at commit
`67ef1da` ("Plain-English names first, chapters instead of Latin provinces"). The second half lists every
bug found while reading and playing it, with root causes.

## 1. Shape of the site

Static GitHub Pages site, plain ES modules, no build step for the JavaScript. The only generated file is
`app/data.js` (the content bundle). `index.html` loads five stylesheets and `app/main.js`; `sw.js` is a
network-first service worker whose cache name is stamped by `tools/build.py` with a hash of every app file.

```
index.html, sw.js, publish.ps1        shell, service worker, one-command publish
app/main.js                           bootstrap: content index, Store, hash router, header, settings
app/engine.js                         pure learning engine (mastery, spacing, pursuit, picker, exam builder, XP, readiness)
app/store.js                          localStorage profiles + sessions + export/import
app/achievements.js                   honours (each pays 50 XP when unlocked)
app/ui.js                             h() DOM helper, toasts, coin flight, confetti, modal, ring/bar
app/cosmetic.js  app/shop.js  app/legion.js   denarii, shop, avatar, parade ground, rank ladder, daily orders, brazier, clepsydra
app/views/*.js                        home (Castra), campaign, drill, exam, arcade, learn, lesson, progress, settings, runner, concept, common
app/map.js app/geo.js app/geo/med.json app/maplabels.js app/wartable.js   2.5D parchment map and 3D Three.js war table (same geography)
app/scenes.js app/scene-director.js app/battle.js app/commanders.js app/cutscene.js app/vignettes.js app/visuals.js app/icons.js app/audio.js
content/parts/chNN_*.json -> tools/validate.py -> content/chNN.json -> tools/build.py -> app/data.js
```

Routes are hash based (`#/home`, `#/campaign/7/t07-2/drill`, `#/drill/go`, `#/exam/go`, `#/arcade/blitz/go`,
`#/learn/8/c08-plc-stages`, `#/progress`, `#/settings`). `main.js` keeps one `app` object (`window.__app`)
with `content`, `store`, `index` (Maps by concept/question/topic/chapter), `answer()`, `grantXp()`,
`navigate()`, `toast`, `sound`, `director`.

## 2. Content pipeline

- Source of truth: `content/parts/chNN_meta.json` (topics, concepts, activities) and `chNN_q*.json`
  (arrays of questions, max 40 each). Schema in `kb/CONTENT_SPEC.md`; verification procedure in
  `kb/REVIEW_SPEC.md`; per-chapter ground truth in `kb/inventory_chNN.md` (the raw slide extracts are
  gitignored).
- `tools/validate.py NN` enforces the schema (ids `cNN-slug`, `tNN-k`, `aNN-kk`, `qNN-kkk`; angles; 5+
  questions per concept over 4+ angles including `identify` and one of `contrast`/`not`; 110+ questions
  per chapter; 10 official questions) and merges the parts into `content/chNN.json`.
- `tools/build.py` adds chapter meta (colour, short name, Latin province, numeral), bundles every chapter
  into `app/data.js` as `export const CONTENT = {chapters:[...], stats:{questions, concepts, activities}, version}`
  and rewrites `const VERSION` in `sw.js`.
- Question object: `{id, concept, also[], type: mc|tf|fill, angle, difficulty 1-3, stem, options[], answer (index),
  explanation, source: official|generated}`. Concept: `{id, topic, term, definition, explain, example, contrast,
  trap, mnemonic, figure}`. Activities: `order | sort | match`.
- Lessons are not separate content: `views/lesson.js` turns each concept's fields into six slides (hook,
  recall, explain line-by-line, visual, tell-apart, quick check). The "Learn slides cover too much" complaint is
  therefore a renderer issue, not a data issue: every slide dumps the full definition/explain/example/contrast/
  trap text plus a bespoke diagram, so one concept is a long scroll of prose.

Counts at this commit: 8 chapters, 230 concepts, 1,308 questions, 47 activities.

## 3. Engine and data flow

`app.answer(q, correct, ctx)` is the single write path for an answer. It calls `recordAttempt` in
`engine.js`, which:

- appends an attempt tuple `[t, qid, angle, correct, sessionId, self]` to `state.concepts[cid].a` (kept to
  the last 40), marks the concept seen, and moves the spacing box: correct → box+1 (box+2 for flashcard "easy",
  unchanged for "hard"), wrong → box 0. Due time comes from `BOX_INTERVALS_MIN = [0,10,60,240,720,2160]` minutes.
- opens or resets a pursuit on a miss (`{need:3, done, angles, since, lastQid}`), advances it on a hit, clears it
  at 3 and pays +25 XP.
- updates `state.questions[qid]` seen/correct/wrong/last timestamps and `state.stats` (answered, correct,
  byAngle).
- recomputes mastery before and after and pays 15/30/60 XP for reaching Learning/Solid/Mastered.

Mastery (`masteryLevel`): 0 New, 1 Seen, 2 Learning (any correct), 3 Solid (3 correct from 2+ angles, last 2
right), 4 Mastered (4 non-self correct from 3+ angles, last 3 right, no pursuit, correct answers in 2+
sessions). Sessions roll after 45 minutes of inactivity (`store.touchSession`).

XP per answer: `10 × difficulty`, +5 for contrast/apply/calc, +2 per combo step up to 10. Flashcard
self-grades pay half. Bonuses: standard planted 100, boss cleared 300 (100 on repeat), exam 100 + 200 × score,
blitz score/20, duel 8 per correct, each achievement 50.

Picker (`pickNext`): pursuit queue first (items become ready after a gap of 3-6 questions), then scores every
allowed concept: + (4 − level), +1.6 unseen, +2.5 pursuit, +1.5..3 overdue, −2.5 resting-and-solid, recency
penalties, −0.7 same chapter as last (interleave), jitter. Within a concept `pickQuestionForConcept` prefers
unseen questions, new angles, target difficulty, official source, and avoids the last 30 qids.

Readiness = 60% mean mastery (levels weighted 0/.15/.4/.75/1) + 15% coverage + 25% last-two-exam average
(or mastery again when no exam). Chapter mastery uses the same weights.

Exam builder allocates `n` questions across chapters in proportion to concept counts, favouring unseen,
difficulty 2-3, identify/apply angles, at most 2 per concept, then shuffles.

## 4. Game layer

- Level: `LEVELS` in `engine.js`, 11 fixed rungs from 0 to 20,000 XP (Tiro → Imperator). `levelForXp` is used
  by the header, Castra, progress page and the promotion ceremony.
- Denarii (coins): cosmetic currency in `localStorage` key `mark201.cosmetic.v1` (not in the profile state!).
  +1 per correct answer, wagers ±1..3, +5 pursuit, +20 standard, +50 conquest, Imperator's Favor doubles after
  8 in a row, daily orders 10-20, deferred-mode exams pay 1 per correct at the end.
- Shop (`shop.js`): five categories (crest, emblem, cloak, banner, table) with 3-4 items each plus a paid
  legion name. Owned items and `equipped` live in the cosmetic key.
- Avatar: `legion.js legionaryAvatar(size, eq)` draws the bust (crest colour, cloak colour, shield emblem).
  Used on Castra, the top-bar profile button and the shop preview only.
- Battlefield: `battle.js` canvas sprites. Legionaries are drawn by `legionary(ctx, o)` with optional crest
  and cloak colours; the "hero" unit is one soldier in the ranks drawn at 1.12× scale.
- War table: `wartable.js` (Three.js from jsDelivr, lazy) and `map.js` (2.5D SVG fallback). Both read
  `geo.js` PROV polygons (lon/lat) clipped to the Natural Earth coastline in `app/geo/med.json`
  (bbox lon −11..43, lat 24..59). Scenes per province in `scenes.js` (`PROVINCE_SCENE`), enemy commanders in
  `commanders.js`, enemy lines in `battle.js ENEMY`.
- Achievements: 22 honours, rendered as phalerae on a cuirass.

## 5. Saved state (localStorage) and profiles

Profiles are local only. There is no server. Keys:

| key | content |
|---|---|
| `mark201.profiles.v1` | `[{id, name, createdAt}]` list for this browser |
| `mark201.active.v1` | id of the active profile |
| `mark201.state.v1.<id>` | the full state object below |
| `mark201.cosmetic.v1` | denarii, owned, equipped, orders, wagers flag, warTable3d flag, audio volume/mute, seenAch, lastStreak, lastBlitzDay |

State shape (`store.freshState`): `v, name, createdAt, xp, concepts{cid: {a, seen, box, due, pursuit, lastAsk}},
questions{qid: {seen,c,w,last,lastCorrect}}, activities, exams[], achievements{id: t}, campaign{topics, bosses,
unlocked}, plan, stats{answered, correct, byAngle, blitzBest, duelBest, bestCombo, pursuitsCleared}, session,
sessions[], days{YYYY-MM-DD: {answered, correct, xp, minutes}}, settings{theme, sound, motion, briefings, examDate,
dailyGoal}`.

Consequences:
- Every browser (and every device) has its own, independent list of profiles, so "two saves named Austin" are
  two different browsers or two entries in one browser's list (names are not unique; `createProfile` never
  checks). The cosmetic key is shared by every profile on a device, so denarii and gear are per device, not
  per player.
- Export/Import (`settings`) moves one profile's state as JSON; import always creates a new "(imported)"
  profile. It does not carry denarii or gear.

## 6. Tests and tooling

`tools/engine_test.mjs` (node) exercises mastery/pursuit/picker/exam; `tools/smoke_test.py` (Playwright) visits
every route and plays every mode; `tools/checklist.py` runs the PLAN.md pre-commit checklist (state shape,
keyboard-only battle, export round trip, sound/motion off, fps); `tools/prod_check.py` checks the live site;
`tools/qa.py` cross-checks content. On 2026-10-29 the smoke test passes with no console errors and the engine
test prints the expected transitions. New in this pass: `tools/contrast_audit.py` (see bug 4).

## 7. Bugs found, with root causes

1. **Equipped gear never shows on the soldier in battles** (reported). Three causes in `battle.js`:
   - `createBattle` copies only `crest` and `cloak` from the cosmetic store into a module-level `HERO`
     object; the shield emblem is never drawn on the hero at all, and the default red cloak maps to `null`
     (no cloak drawn), so a player who owns the default crest and cloak sees nothing different.
   - The sprite cache (`sprite()` → `cache` Map, module scope) keys sprites by `name|pixelRatio|flip` only.
     The hero sprite is cached under `hero` the first time any battle renders, so gear bought later in the
     same page life never repaints until a full reload; and after a reload a stale cached sprite is impossible,
     but the cache still ignores the colours, so switching gear between battles without reloading shows the
     old gear.
   - The hero is a single soldier in the middle rank at 1.12× scale with no highlight, so even when the
     colours are right nothing marks it as "you". There is no shared avatar renderer: Castra and the top bar
     use `legionaryAvatar`, battles use the canvas `legionary()`, sieges use the same ranks, the Arena and the
     progress page show no avatar.
2. **Buying the marble war table changes nothing** (reported). `wartable.js` builds the table top from a
   hard-coded oak gradient canvas (`woodCanvas`, `#5A3F22 → #6B4B2A → #4A3418`) and `map.js`/`scenes.js`
   never read `equipped().table`. The shop sells `table:walnut` and `table:marble` and stores them under
   `equipped.table`, but no renderer consumes that value. Root cause: the shop was written against a
   cosmetic key that the scene and table code were never wired to.
3. **Max level after half the course** (reported). `LEVELS` tops out at 20,000 XP. A typical correct answer
   pays 10-25 XP, each concept pays 15+30+60 on the way to Mastered, each standard 100, each boss 300, each
   exam 100-300, each honour 50. Mastering half of 230 concepts with normal play is roughly 115 × 105 +
   ~700 answers × 15 + 20 standards × 100 + 4 bosses × 300 + a few exams ≈ 26,000 XP, so the cap lands at about
   half the course. The curve is also fixed, so a second course would hit the cap even sooner.
4. **Unreadable text in the answer insight panel and elsewhere** (reported). `tools/contrast_audit.py`
   screenshots key routes in both themes and estimates each text element's contrast from the rendered pixels.
   Result: 384 of 1,766 text elements fail WCAG AA 4.5:1. The worst, all in the feedback/insight area under an
   answered question:
   - dimmed non-chosen answer tablets (`.option.dim .opt-text`, 2.9:1 in Night camp): parchment ink at reduced
     opacity on an iron tablet;
   - seal labels (`.seal-label`, 2.4-2.6:1): `--vellum-ink-soft` (#6E5A3E) on the dark wax seal;
   - the wager balance and "Wager" label (1.5-2.2:1): muted parchment ink over the parchment card;
   - "Stronghold: … now Learning" and the trap/example eyebrows (3.4-4.1:1): `--vellum-ink-soft` and
     `--pompeian` on parchment;
   - the +XP seal (3.3:1): `--gold-leaf-dark` on parchment.
   Across the app the systematic causes are: (a) `--muted` (#B4A58A dark / #6E5A3E light) used for body copy
   at 12-17 px on surfaces it was never checked against; (b) the compact rank ladder's "ahead" rungs at 7 px in
   `#8C8070` (1.0-2.6:1); (c) 2.5D map labels for locked provinces (`#6E5A3E` on parchment, 1.9-2.4:1);
   (d) Day march (light) mode: the `.cart-meta` chips (1.4:1), the castra stats keys, all `.eyebrow` labels and
   every `.small.muted` line sit on light parchment with the dark theme's muted colour, and the page `h1`s only
   reach 1.6-2.7:1 because the light theme keeps the dark-mode text shadow/engraving; (e) the question stem and
   "True/False" thumb labels in Day march (1.1-1.2:1) because the stem keeps parchment-coloured text while the
   light-theme card background is also parchment. Full report: `tools/shots/contrast/report.json`.
5. **Profile names are not unique and cosmetics are per device** (found). See §5. Two profiles named Austin
   can coexist in one browser; denarii/gear belong to whichever profile is active on that device.
6. **Learn slides are walls of text** (reported). Root cause in §2: each concept yields six slides, each
   rendering the full field text (definition, 2-4 sentence explain, example, contrast, trap) plus a diagram or
   concept map, and the "explain" slide adds a line-by-line reveal. For 230 concepts that is ~1,400 slides.
7. **Siege retry repeats the whole set** (reported). `campaign.js boss()` always rebuilds a fresh 24-question
   exam with `buildExam` regardless of the previous attempt; the result card links "Drill my misses" to a
   separate drill, but the boss itself has no partial retry.
8. **Drill filters are coarse** (reported). `views/drill.js` offers chapters, a question count and
   Full field / Weak flank only. There is no Unknown filter, no topic filter, and no count of matching
   questions. The Weak definition (`level < 3 || pursuit`) ignores recent misses on Solid concepts.
9. **Content is single-course by construction** (found). `engine.chapterOfConcept` parses the chapter number
   out of the concept id with `/^c(\d\d)-/`; `geo.js ORDER = [1,6,7,8,9,10,11,12]`, `PROVINCE_SCENE`,
   `CHAPTER_ICON`, `COMMANDERS`, `ENEMY`, `build.py CHAPTER_META` and the nav copy ("Eight chapters") all
   hard-code the marketing chapters. `content.stats.concepts` drives the "master every concept" honour and the
   readiness denominator, so adding a second course to the same bundle would dilute marketing readiness.
10. **Legacy denarii leak across profiles** (found). Because `mark201.cosmetic.v1` is not keyed by profile,
    creating a second profile on the same device starts it with the first profile's coins and gear.
11. **Index fonts** (minor). `index.html` still points the favicon and theme colour at the pre-Roman palette.

## 8. What the FIN 201 expansion must preserve

Marketing content (`content/parts`), question ids and the engine semantics are frozen. State migration must be
additive: every existing `mark201.state.v1.*` key must load unchanged into the per-course state, and denarii,
owned items and equipped gear must carry into the profile. The keyboard flow (1-5 answer, Enter advances), the
settings toggles (sound, motion, briefings, night/day) and the art bible (`app/css/tokens.css`) stay.

## 9. What changed in the expansion (Phase 1 and Phase 2, 2026-10-29)

Sections 1–7 describe the site as it was before the expansion; this section records how it is now.

### Course packs
- `app/courses/index.js` registers courses (`mark201`, `fin201`); `loadPack(id)` imports `app/courses/<id>/pack.js` on demand.
- A pack carries `content` (bundled questions), `order` (campaign chapter order), `chapterMeta(num)` (icon, scene, numeral),
  `geo` (provinces, roads, sea lanes, labels), `exam` defaults, `boss` settings, `copy`, `plan`, and optional
  `learn: 'cards'`, `vault`, `generators`/`generate`. Packs register their own scenes, commanders and enemy lines
  (`registerScenes`, `registerCommanders`, `registerEnemies`).
- Every concept/topic/question/activity id is prefixed with the course id at bundle time (`tools/build.py`,
  `tools/build_fin201.py`); the engine uses a content index (`contentIndex`) instead of parsing ids.
- Shared modules (map, war table, scene director, cutscenes, views) read the active pack through `app.pack`,
  `app.chapterIcon()`, `app.chapterScene()`; the data map encodes province *slots* (position in `pack.order`), so any
  chapter numbers work.

### Profiles and sync
- `app/store.js`: one profile (username, coins, cosmetics, shared settings, course XP totals) plus one state object
  per course, cached under `imperium.*` localStorage keys. Legacy `mark201.*` keys are untouched and claimable at the gate.
- `app/sync.js`: PostgREST fetch to the Supabase project `imperium-study` (`app/config.js` holds the public anon key);
  debounced push, merge-before-write (newer cloud rows are absorbed first), offline queue, status chip.
- Merge rules (`mergeCourseState`, `mergeProfile`): higher XP and coins, union of owned items, newer per-concept mastery.
- `app/account.js` + `app/views/login.js`: the gate (Enter / Create profile, 3–20 chars, case and spacing ignored,
  "That name is taken"); `app/views/dash.js`: the Forum (course cards, leaderboard tabs, public profiles `#/legion/<id>`).

### FIN 201 content and the numeric engine
- Spec: `kb/FIN201_CONTENT_SPEC.md`; review: `kb/FIN201_REVIEW_SPEC.md`; validator: `tools/validate_fin201.py`
  (`--partial` for writers); bundle: `tools/build_fin201.py`; parts in `content/fin201/parts/`, reviews in `content/fin201/review/`.
- Question types `numeric` and `multistep` carry `answer`, `unit`, `tolerance`, `steps`, `solution`, `keystrokes`
  and an `errors` library (classic mistakes with the number each produces). `tools/verify_fin201.py` recomputes every
  `check` expression independently, recomputes every generator with Python solvers, and scans for out-of-scope topics.
- `app/courses/fin201/generators.js`: 71 seeded number generators (one or more per archetype); three synthetic `gen`
  entries per generator join the chapter pools and are materialised with a fresh seed when picked.
- `app/views/runner.js` `renderNumeric`: typed answers with unit and tolerance, forgiving parsing, error diagnosis,
  "break it into steps", step-by-step mode with the first wrong step highlighted, worked solution and keystrokes;
  diagnosed errors are logged per profile (`stats.calcErrors`, shown as "Weak skills" on Progress).
- Learn for finance: one card per concept (`lesson.js` card mode) and the Formula Vault (`#/learn/vault`).

### Both courses
- Drill filters: Unknown / Weak / All plus chapter and topic filters, remembered per course, with the match count.
- Siege retry: after a failed boss, "Retake the breach" sieges only the missed or weak concepts (≥ 3 questions);
  passing it takes the city.
- Contrast: `app/css/contrast.css` overrides the sub-AA text in both themes (muted/faint tokens, eyebrows, ladder
  rungs, map labels, light-mode question stems, seals, wager balance).

### Tests
`node tools/engine_test.mjs`, `node tools/nobleed_test.mjs`, `python tools/username_test.py`, `python tools/sync_test.py`,
`python tools/smoke_test.py`, `python tools/checklist.py`, `python tools/verify_fin201.py`, `python tools/probe_fin201.py`,
`python tools/contrast_audit.py`; after deploy `python tools/prod_check.py`.

## 10. V3

The V3 brief is saved verbatim in `docs/IMPERIUM_V3_BRIEF.md` (a local, gitignored file for now, because it names
players). It ships in phases (0 to 8), each tested, tagged
(`v3-phase-N`) and deployed before the next starts. This section describes the app as it is now and is updated in
every phase. Sections 1 to 9 above are history; where they disagree with this section, this section is right.

| Phase | What | Status |
|---|---|---|
| 0 | Safety net: backups, version history, migration test, version gate, publishable key, test cleanup | shipped 2026-12-19, `APP_VERSION` 3 |
| 1 | Fix what is broken (contrast, diagrams, maths, drill card switch, exam dates, favicon) | shipped 2026-12-19, `APP_VERSION` 4 (§10.6) |
| 2 | Look, feel and structure | shipped 2026-12-21, `APP_VERSION` 5, tag `v3-phase-2` (§10.7). The art in `app/art/` is still placeholder |
| 3 to 8 | Progression and economy, question formats, rankings, duels, empire, handover | not started |

### 10.1 Rules that hold in every phase

- **Additive only.** No existing column, table, profile key, course-state key or `localStorage` key is dropped,
  renamed, retyped or repurposed. New features get new tables, new nullable columns or new keys, and
  `migrate()` / `migrateProfile()` fill defaults for old saves.
- **The only destructive SQL** is `delete from profiles where username_key like 'zztest%'` (test rows).
- **Old cached clients keep working.** New game data lives where an old client never writes.
- **Player data never enters git.** `backups/` is gitignored; this repository is public.
- **Risky features ship dark** behind `app/flags.js` and are switched on only after their phase passes.
- **Study integrity.** Content, ids and the engine semantics in `engine.js` are frozen. Every graded interaction goes
  through `app.answer()` once per concept tested.

### 10.2 Database (Supabase project `imperium-study`, ref `znzfmpuzmqfcbngmtcch`)

| Object | Purpose | Public key can |
|---|---|---|
| `profiles`, `course_progress` | player rows, unchanged in shape | read, insert, update; delete only `zztest%` rows |
| `profiles_history`, `course_progress_history` | previous versions of each row (see below) | nothing (RLS on, no policies, no grants) |
| `profiles_backup_20261219`, `course_progress_backup_20261219` | point-in-time copy taken before any V3 change (11 profiles, 21 course rows) | nothing |
| `app_meta (key, value jsonb, updated_at)` | public settings; row `min_client` | read only |
| `imperium_profiles_history()`, `imperium_course_history()` | `security definer` trigger functions (`search_path = ''`) behind the two `before update` triggers | not callable |

**Version history.** Every update of a real player's row first copies the old row (`to_jsonb(old)`) into the history
table. To make 20 versions span real time instead of 30 seconds of play (the client saves about every 1.5 s while
answering), a version is written when the last one for that row is older than 10 minutes, and always when the update
looks like a loss (`reason` = `xp-drop`, `owned-drop`, `concepts-drop`, `answers-drop`). Retention per row: the newest
20 versions, plus the first version of each UTC day for 30 days. Test rows (`zztest%`) keep no history. A failure
inside the history code is swallowed: history can never block a save.

**Identity guard.** The same profile trigger refuses any update that changes a real profile's `username_key` or `id`
(error `42501`). Without it the public key could rename a real profile to `zztest…` and then delete it. No client
ever changes a name key, so nothing legitimate is affected. A future rename feature must go through a server function.

**Hardening.** `truncate`, `references` and `trigger` were revoked from `anon` and `authenticated` on the two player
tables (the API never exposed them).

Restoring a row from history is a deliberate manual act in the Supabase SQL editor:

```sql
-- list the versions of one player
select hid, saved_at, reason, data->>'total_xp' as xp, data->>'coins' as coins
  from profiles_history where id = '<profile id>' order by hid desc;
-- put one version back (same pattern for course_progress / course_progress_history, keyed by profile_id + course_id)
update profiles p set total_xp = r.total_xp, level = r.level, coins = r.coins, cosmetics = r.cosmetics,
       settings = r.settings, xp_week = r.xp_week, week_key = r.week_key, streak = r.streak, updated_at = now()
  from (select (jsonb_populate_record(null::profiles, data)).* from profiles_history where hid = <hid>) r
 where p.id = r.id;
```

The player's devices then merge the restored row with their local copy by the usual rules (§9), so a device that
still holds the bad state must be cleared (log out, clear site data) or it will push it again.

### 10.3 Backups and the baseline

- `node tools/backup.mjs` exports both tables to `backups/export-<stamp>/` and writes `backups/baseline-<stamp>.json`:
  per player total XP, coins, owned, equipped, and per course XP, answers, concepts tracked, the count at each mastery
  level, questions seen, achievements, cleared topics and bosses, exams, study days. `--compare <older baseline>`
  fails on any loss and lists values that moved through normal play.
- `tools/lib/baseline.mjs` holds the shared, pure baseline code (uses the frozen `masteryLevel`).
- `node tools/migration_test.mjs` loads the newest export into the current client code with the REST API replaced by
  an in-memory stand-in and asserts the baseline is unchanged through five paths: fresh-device login, the rows the
  client writes back, reload from `localStorage`, a stale device merging with the cloud, and export then import.
  It runs in `tools/release.sh` and must pass at the end of every phase. Phases that add a migration add assertions here.
- The first baseline is `backups/baseline-2026-12-19-1707.json` (11 profiles, 21 course rows, before the seven test
  profiles were deleted). Player figures stay in `backups/`, never in this document.

### 10.4 Client

- **Key.** `app/config.js` exports `SUPABASE_KEY`, a publishable key (`sb_publishable_…`), sent in the `apikey` header
  only (`app/sync.js`). Supabase retires legacy JWT anon keys at the end of 2026.
- **Version gate.** `APP_VERSION` (now 5) in `app/config.js` is bumped every phase. `app/version.js` reads
  `app_meta.min_client` at boot, when the tab becomes visible and every 15 minutes; a lower client shows
  "A new version is ready", flushes its save, updates the service worker and reloads. After two automatic tries in a
  tab it stops and offers a manual "Reload now" button, so a deploy that has not landed yet cannot cause a reload loop.
  Offline or a service error skips the check. `min_client` is 2 today; raise it only after the matching deploy is live.
- **Service worker.** Still network-first with a cache fallback. New in V3: install fetches the core files with
  `cache: 'reload'`, and same-origin requests are revalidated on every load (`cache: 'no-cache'`), so a page never
  mixes modules from two deploys while GitHub Pages' ten-minute HTTP cache is warm.
- **Flags.** `app/flags.js`: `FLAGS` (shipped defaults; `v3look: true` since Phase 2), `flag(name)`, and a device-only override in
  `localStorage['imperium.flags.v1']` for testing. `window.__app.flag`, `.flags()`, `.version`, `.keyKind()`.
- **Leaderboards** exclude `zztest%` rows in every query (`NO_TESTS` in `app/sync.js`).

### 10.5 Tests

Run `bash tools/release.sh` with `python -m http.server 8791` serving the repo. New in V3:

| Tool | Checks |
|---|---|
| `tools/migration_test.mjs` | baseline unchanged for every real player (§10.3) |
| `tools/version_test.py` | the version gate: banner, two reloads at most, manual button, no banner when current or offline |
| `tools/sweep_tests.py` | deletes every `zztest%` profile and fails if one survives; `--check` only verifies |
| `tools/prod_check.py` | now asserts the live `APP_VERSION`, the publishable key, a real cloud save and a clean leaderboard |

Test profiles are cleaned in three layers: each test's `finally` block, an `atexit` hook in `tools/testlib.py` for every
name it handed out, and the sweep that `release.sh` runs on exit. The contrast audit is described in §10.6.

### 10.6 Phase 1: fix what is broken

**Surfaces and ink tokens (`app/css/surfaces.css`, loaded last; `contrast.css` is gone).** Text never carries its own
colour. A surface sets nine variables and everything on it reads them:

| Token | Use |
|---|---|
| `--ink`, `--ink-soft`, `--ink-faint` | body text, secondary text, captions (all three pass AA on the surface) |
| `--accent-ink` | eyebrows, emphasis, links styled as accents |
| `--ink-good`, `--ink-bad`, `--ink-warn`, `--ink-gold`, `--ink-link` | verdicts, warnings, coin and XP figures, links |

There are two palettes, `--on-dark*` and `--on-light*`, and four lists of surfaces in the file:

1. **theme surfaces** (cards, chips, buttons, inputs, the runner head): dark ink set by night, light by day;
2. **always dark** (nav, the castra, bronze and stone plates, primary buttons, rungs, the abacus);
3. **always light** (parchment: feedback, scrolls, sheets, tablets, coins, the maps);
4. **nesting** (a chip on a scroll, a primary button in a modal, and so on).

Three rules make it hold:

- Every list is wrapped in `:where(…)` (zero specificity) and sets `color: var(--ink)` as well as the variables. A
  variable alone is not enough: a child inherits the parent's already computed colour, so a dark panel inside
  parchment kept dark text until the surface itself declared a colour. Between lists the later one wins, and any
  component rule still overrides the default.
- The element resets in `base.css` are zero specificity too (`:where(button, input, select, textarea) { color: inherit }`).
- A dimmed or locked state never fades text with `opacity`; it desaturates (`filter: saturate()`).

To add a surface: put its selector in the right list. To add text: use an ink token. `tools/ink_lint.py` fails the
release on any `color:` (or SVG text `fill:`) that is not an ink or palette token, on an inline text colour in a view,
and on any file other than `surfaces.css` setting an ink token. The old `--accent-ink` (ink on an accent fill) was
removed; the name now means accent text on the current surface.

**Contrast and cut-off audit (`tools/contrast_audit.py`).** For every state it takes two screenshots, one with text
transparent, and compares each text element's computed colour (CSS `color` or SVG `fill`, times alpha and ancestor
opacity) with the real pixels behind it; the 5th percentile ratio must reach 4.5:1 (3:1 for large text: 24 px, or
18.66 px bold). It also reports text that is cut off by a clipping ancestor. States: every route in the three
courses, a question of each format before and after answering (right and wrong) with every seal open, typed-answer
feedback, the concept card, every lesson slide type, all 46 bespoke diagrams in lessons and again inside the
feedback panel, tables, step lists and pill lists, shop, leaderboard, settings, modals and toasts, in both themes at
1440x900 and 390x844. It skips only what a player cannot read: `aria-hidden` text, text behind an open modal, the
hidden face of a flipped card, text covered by another element, text inside a sideways scroller that is scrolled out
of view, and toasts while they fade (toasts are measured settled, in their own state). Flags: `--only`, `--theme`,
`--viewport`, `--quick`, `--list`. It exits 1 on any failure, cut-off or page error and writes
`tools/shots/contrast/report.json` (gitignored).

**Answer feedback.** `feedbackPanel` in `app/views/runner.js` builds `.feedback-grid`: explanation and seals in
`.feedback-main`, the visual in `.feedback-vis`. A table, or any visual wider than the side column, gets `vis-below`
and sits full width under the explanation; cells wrap, nothing scrolls sideways. After a miss the panel offers "Open
the scroll" (button or S), which opens the concept card in `.feedback-scroll`.

**Diagrams and glyphs (`app/visuals.js`).** `BESPOKE` maps 46 MARK 201 concept keys to their diagrams. `bespokeKey()`
strips the course prefix, so `mark201-c08-plc` and the legacy `c08-plc` both resolve, and a concept of another
course never does. `glyphFor()` returns an icon from `app/icons.js`; there is no emoji left in the file.

**Maths.** `setMathTypesetting(pack.math === true)` in `app/main.js`. FIN 201 opts in (`math: true`); the marketing
packs do not, so "24/7", "WHERE" and "B2B" stay plain text.

**Smart Drill.** A switch, "Show the concept card before new concepts", stored as `state.settings.introCard` (per
course, default off in every mode). When on, the card shows only before a concept that has never been answered.

**Course status and exam dates (`app/courses/index.js`).** `examInfo(pack, state)` reads `state.settings.examDate`,
falling back to the pack's date. `courseStatus()` is `archived` when `state.settings.status` says so, `complete` once
the exam started more than six hours ago, otherwise `active`. A complete or archived course hides the countdown and
is still fully playable. The Forum card has "Exam date" and "Archive" / "Reopen campaign". These keys live in the
per-course settings, which old clients carry along untouched. Settings merge between devices as a union, so a key is
never deleted: clearing writes `''`, which every reader treats as "not set". How to add a course:
`docs/ADD_A_COURSE.md`.

**`migrate()` fix.** `Object.assign(base, st)` replaced `base.settings` with the save's own object before the
defaults were merged in, so old saves never received new default keys in `settings`, `stats`, `campaign` or
`session`. Defaults are now set aside first and only missing keys are added; existing keys keep their order and
values (the migration test's byte-for-byte checks still pass).

**Favicon.** `favicon.svg`: a scutum in Pompeian red and gold on basalt. `theme-color` is `#1C1612` by night and
`#E3D1A6` by day.

**Tests added.** `tools/v3_phase1_test.py` (33 checks: diagrams, glyphs, maths opt-in, the drill switch, feedback
layout at both sizes, course status, favicon), `tools/ink_lint.py`, section F of `tools/migration_test.mjs` (the new
settings keys: defaults, no effect on study data, survive merges with older copies and old clients), and the audit
above. All four run in `tools/release.sh`.

### 10.7 Phase 2: look, feel and structure

**State.** Shipped. The whole app wears the new look: `FLAGS.v3look` is `true`. The look before it ("classic") is
kept as a fallback that one device can switch to with `?look=classic` (and back with `?look=v3`); it is the same code
it was, behind `v3()` branches and the `legacy` cascade layer. Deleting it is a later clean-up, not done here.

**The switch.** `app/look.js`: `v3()` is the test every branch uses, `applyLook()` writes `data-look="v3"` or
`"classic"` on `<html>`, and `readLookParam()` stores a device override in `localStorage['imperium.flags.v1']` only
when the choice differs from the shipped default, so a device follows the default again afterwards.

**Cascade layers (`index.html`).** One inline `<style>` declares the order and imports every sheet:

```
@layer audit, legacy, v3.tokens, v3.materials, v3.components, v3.screens;
```

| Layer | Sheets | Holds |
|---|---|---|
| `legacy` | `tokens, base, components, scenes, modes, dash, surfaces` (+ KaTeX) | the classic look, in its old order |
| `v3.tokens` | `v3/tokens.css` | pigments, type, easing, shadows, texture paths, and the **component tokens** (`--marble-bg`, `--bronze-bg`, `--well-bg`, `--tag-bg`, `--rim`, `--medal-well`, `--cloth-weave`, `--focus` …) that switch with the theme |
| `v3.materials` | `v3/materials.css` | the materials and the ink of everything that sits on them |
| `v3.components` | `v3/components.css` | classic components re-clad: slabs, the page-head lintel, buttons, keys, switches, chips, inputs, bars, modals, toasts |
| `v3.screens` | `v3/atrium.css, course.css, places.css, motion.css` | the Atrium, the course shell and question, every other place, and all motion |

A later layer beats an earlier one whatever the specificity, so V3 re-clads a classic component by naming it once.
Two things to know. (1) A classic `!important` beats any V3 declaration, so V3 casts a button's bronze on `::before`.
(2) `h()`'s `style: {…}` cannot set a custom property; V3 code calls `cssVars(el, {...})` from `app/ui.js`.
`audit` is empty in the app; `tools/contrast_audit.py` puts its text-hiding rules there.

**The override stack is retired.** The classic sheets had grown by appending: the same selector restated further
down, up to four times. `tools/css_dead.py --chain` treats the seven legacy sheets as the one cascade they are and
removes every declaration that can never win (same selector, same at-rule context, a later declaration of the same
property with equal or higher importance). It keeps intended fallbacks (a later value older browsers may reject, a
later rule whose selector an older browser drops, repeats inside one rule). 620 declarations and 83 rules went;
`modes.css` lost 238. `tools/css_swap_check.py` proved the rewrite changes nothing: it records the full computed
style of every element (and `::before` / `::after`) on 21 screens, swaps the rewritten sheets into the same live
page, and records again, in both looks, both themes, desktop and phone. `release.sh` runs `css_dead.py --check`, so
a dead override cannot come back. New rules go in the V3 layers, never as another override at the bottom of a
legacy sheet.

**Materials (`app/css/v3/materials.css`).** Three materials and one reading surface, each a class that paints a
texture from `app/art/` and sets the ink tokens of §10.6, so text on it is readable by construction:

| Class | Material | Ink |
|---|---|---|
| `.v-marble` | carved stone: Nero by night, Carrara by day (`.v-carrara` is always light) | on-dark by night, on-light by day |
| `.v-bronze`, `.v-btn`, `.v-medal`, `.v-count` | cast bronze: anything you can press; `.v-btn.primary` is the one polished button on a screen | on-dark (polished: on-light) |
| `.v-cloth` (`.tyrian`, `.oliva`) | dyed wool for emphasis; the dye is `--dye` over a neutral weave | on-dark |
| `.v-charta` | parchment, for study content you read and nothing else | on-light |

One light, from the upper left. Motion uses one easing set and three durations (150, 240, 400 ms). Type: Cinzel for
display, EB Garamond for anything studied, Alegreya Sans (`--font-hud`) for HUD labels and numbers; all self-hosted
in `app/fonts/` (SIL OFL). Ink tokens may be set in exactly two files, `surfaces.css` and `v3/materials.css`
(`tools/ink_lint.py`). The last block of `materials.css` is four `:where()` lists, later wins: components on a
theme surface, components that inherit, components always on dark material, components always on light. A new
component that paints its own background must be added to one of them.

**Routes and the shell (`app/main.js`).** Views load on demand: `ROUTES[key]` is a loader (`import()`), cached by
`loadView()`. `route()` decides three things before it mounts:

| | Routes | Shell | Course pack |
|---|---|---|---|
| Profile-level places (`BARE`) | `atrium, shop, rankings, duels, empire, legion` | `.shell.bare`: no rail, no top bar, no dock; the place draws its own top and the places dock | not needed, not loaded |
| Course places | `home, campaign, drill, exam, arcade, learn, progress, settings` | rail + HUD (+ phone dock) | loaded first if absent |

Redirects keep every old hash working: `#/dash` → `#/atrium` in V3; in classic `#/atrium` → `#/dash`, `#/shop` →
`#/settings`, `#/rankings`, `#/duels`, `#/empire` → `#/dash`; an unknown hash → the hall. At boot (`enter()`) V3 only
sets the course **state** (`store.setCourse`), so the Atrium opens without a pack.

**Lazy loading and budgets.** A signed-in load of the Atrium used to fetch 6.9 MB (all three course packs, KaTeX);
it now fetches about 1.05 MB and no course data. How: (1) `app/courses/summary.js`, generated by
`tools/build_summary.mjs` from the packs (exam date, concept count), plus the `_derived` summary saved beside each
course state, fill the banners; a pack is fetched only to fill a gap. (2) KaTeX (270 KB) loads with the first course
screen (`ensureKatex()`), not from `index.html`. (3) Views are separate requests. First paint is about 0.15 s locally
(budget 1.5 s).

**The world (`app/scene-director.js`).** `V3_SCENES` maps each place to a picture by file name with a second choice
and the drawn classic scene as the fallback: gate, atrium, camp, war table (campaign), library (learn), colosseum
(arena, duels), curia (progress, rankings, public record), market (shop), armoury (settings), orbis (empire). A
drill or a battle keeps the camp behind it.

**Art by file name.** `app/art/` holds the pictures, `tools/build_art.py` lists them in `app/art/manifest.js`, and
`app/art.js` gives `art(name)`: a URL, or `null` when there is no such file, in which case the caller draws its own
fallback. Replacing a file of the same name upgrades the game with no code change. `docs/ART_BRIEF.md` lists all 104
pictures with sizes, uses and prompts. **All 17 files in `app/art/` today are placeholders painted in code**
(`tools/art/make_placeholders.py`, listed in `app/art/placeholders.json`; the script never overwrites a supplied
file). No image generation tool was usable (the connected account has no credits).

**The Atrium (`app/views/atrium.js`).** The account, one hanging banner per active course, archived courses as
plaques on a trophy shelf, and the places dock. A banner's gear opens its tools (exam date, archive). On a phone the dock is the floor of the screen: flush with the bottom edge and edge to edge, here and in every place.

**Places (`app/views/places.js`).** One frame (`place()`): a gate button back to the Atrium, a marble title with the
Latin name, the purse, the place's host speaking, the body, and the dock (`placesDock(current)`).

| Route | Place | Host | Body |
|---|---|---|---|
| `#/shop` | The Shop (Mercatus) | Quartermaster | `shopView(app)`, unchanged; the host answers a purchase |
| `#/rankings` | Rankings (Curia) | Censor | `leaderboardCard(app)`, unchanged |
| `#/legion/<id>` | Public record (Tabularium) | Censor | `renderProfile()`, unchanged |
| `#/duels` | Duels (Colosseum) | Lanista | says it opens in a later update (Phase 6) |
| `#/empire` | The Empire (Orbis Romanus) | Censor | says it opens in a later update (Phase 7) |

**The cast (`app/cast.js`).** Four named characters with a drawn bust each (a painted `portrait-<id>` file replaces
it when supplied) and short lines per situation: the Legatus (camp briefing, result), the Quartermaster (shop), the
Lanista (duels), the Censor (rankings, records, promotions). `castSays(id, key)` picks a line that is stable for the
day. The enemy commanders are unchanged.

**Inside a course.** The HUD (`app/hud.js`): gate to the Atrium, player medallion with rank and XP ring, exam
countdown, streak, denarii. The rail (`NAV_V3`): Camp, Campaign, Smart Drill, the exam simulation, Arena, Learn,
Progress, then Empire, Duels, Shop, Rankings, then Settings; plain English first, Latin as the subtitle; no Courses
tab. The Camp (`home.js`, V3 branch) is a briefing from the Legatus, one polished button, the readiness medallion
and six counters; rank and name live in the HUD. Settings links to the Shop instead of containing it.

**A question.** `runner.js` is unchanged in behaviour. `sheetify()` gathers the part you read into one
`.v-sheet.v-charta` inside the same `.qcard`; answers, wager and feedback remain the card's later children, so
`.qcard .option` and every test selector hold. `resultCard()` has a V3 branch (`resultStele()`). A typed answer (FIN 201) is cut into a Carrara tablet of its own (`.numeric-work`): label, field, unit, hint, and the steps when the question is worked step by step; the abacus is an ink-outlined tab on the sheet that opens the dark counting board.

**Motion (`app/transitions.js`, `v3/motion.css`).** `routeChange()` wraps every mount in
`document.startViewTransition` (plain swap where the browser has none, when Motion is off, or under
`prefers-reduced-motion`). Shared elements keep their place across routes by `view-transition-name`: the world, the
rail, the player medallion, the dock; the place itself cross-fades with a small push in or out
(`html[data-nav="in|out|step"]`). `courseEntry()` is the way into a course: the banner's cloth opens over the screen
with the course name while the pack loads, then lifts as the camp pushes in and the HUD drops (`data-arrive`). About
0.7 s; any key or tap skips it. A browser ignores clicks while a view transition runs; `::view-transition { pointer-events: none; }` lets them through to the page, which is already the new place, so a quick second tap is not lost. A transition's swap callback can run a frame or more late, so `route()` drops a swap that is no longer the newest navigation.

**Earned moments (`app/ceremony.js`).** `stage()` is a full-screen, skippable ceremony (Enter, Space, Escape, click);
`rankUp()` is the first user: the purple drops, the phalera is struck, the Censor enters the name in the rolls.
Later phases reuse `stage()` for chests, conquests and duel wins. The classic look keeps `cutscene.js`'s ceremony.

**Sound (`app/audio.js`, `app/audio/`).** Eight recorded samples (coin, coins, rustle, seal, gate, pila, knock,
tick), all CC0, 55 KB together, sources and licences in `app/audio/CREDITS.md`. A sample plays once loaded
(`preloadSamples()` runs after the first tap); the first call, a missing file or one the browser cannot decode falls
back to the synthesised sound of the same name. Every other sound is still synthesised.

**Tools.** `tools/v3_phase2_test.py` (the look switch, the Atrium, the places with no pack, rail, lazy loading,
transitions and their skip, Motion off, the ceremony, samples, phone). `tools/contrast_audit.py` audits the shipped
look by default (`--look classic` for the fallback) and has states for the places and the ceremony.
`tools/testlib.py` has look-agnostic selectors (`HALL`, `XP_SHOWN`, `is_v3`, `set_look`) used by the older suites. What the first full audit of the new look caught, so the pattern is known: a tag (`.chip`) takes its ground from `--tag-bg`, which follows the theme, so every always-light sheet (parchment, Carrara, feedback) sets the day values itself; anything that sits directly on the world (HUD tools, a bare heading) needs a material of its own, because the world's brightness is not known; and a `color` override for a classic component must live in `v3.components` or later, since `v3.materials` is an earlier layer. The audit's toast state measures the toasts only (`window.__auditScope`): their shadows fall on the page behind, which has its own state.

### 10.8 FIN 201 Final: the fourth course (shipped between Phase 2 and Phase 3)

A cumulative course, `fin201f`, added the same way as the others (`docs/ADD_A_COURSE.md`) with four things no
earlier pack needed. MARK 201 and FIN 201 are now titled "… Midterm"; their ids, content and saved progress are
untouched.

**Content.** Sixteen chapters. Chapters 8 to 13 are the Midterm 2 course's own files (`content/fin201/ch08–13.json`),
bundled a second time under the `fin201f-` prefix by `tools/build_fin201f.py`, so the two courses never share an id
and never share progress. The ten new chapters (1, 5, 6, 7 and 24, 25, 14, 16, 15, 26) live in
`content/fin201f/parts/` and follow `kb/FIN201F_SPEC.md`, a delta on the finance content spec: official practice
questions carry `source: "official"`, textbook look-alikes carry `ref: "TB <chapter> …"` (own wording and numbers,
never the book's text, because this repo is public), and half the MC has five options, a third of those ending
"None of the above", as on the real paper. `python tools/validate_fin201.py NN fin201f` validates a chapter
(`--partial` skips the coverage minimums; `--partial --preview` also writes the chapter file, for looking at an
unfinished build, never for a release). Generators for the new chapters are in `app/courses/fin201f/gen_part1.js`
and `gen_part3.js` on the shared `gen_kit.js`; the pack merges them with the Midterm 2 generators.
`tools/verify_fin201f.py` recomputes every generator and every static `check` in Python.

**Pack keys added (all optional, read with a default everywhere).**
- `parts`: `[{ key, title, share, chapters }]`, heaviest first. Drives the camp's "Where the marks are" panel
  (`app/views/parts.js`), the part presets in the drill setup, `#/drill/part/<key>`, and which chapter
  `nextAction` proposes first. The exam weights in `exam.format.weights` sum to each part's share.
- `fronts`: chapters that are open from the start (`[1, 8, 24]`, one per part), read by `provinceState` in
  `app/map.js`. A cumulative course must not make a student conquer four old chapters to reach the new material.
- `carry`: `{ from: 'fin201', chapters: [8..13] }`. `app/carry.js` offers a one-time, optional copy of the concept and
  question records for those chapters from the Midterm 2 course, re-keyed to this course's ids, only into concepts
  with no attempts here. It copies learning records only: no XP, denarii, stats, exams or campaign progress, so
  nothing is paid twice. `settings.carried` records that it ran.

**Question banks.** `#/drill/bank/official` and `#/drill/bank/textbook[/<chapter>|all|new|missed]` run a fixed list
through the normal runner (`mode: 'drill'`), so every answer still goes through `app.answer()` once.

**Map capacity.** The data map's blue channel carries `slot × SLOT_STEP`; `SLOT_STEP = 12` and `MAX_SLOTS = 20` in
`app/geo.js` replace the hard-coded 20 (which overflowed after twelve provinces), and the war table's shader arrays
are sized from them. A map with more than twelve provinces gets `dense` labels (`app/maplabels.js`): a number chip
with a short title, a lock icon alone on locked provinces, the number alone on phones. The eastern provinces,
commanders and enemies moved to `app/courses/fin201/east.js` so both finance packs share one copy; Africa and
Mauretania are new (`app/courses/fin201f/scenes.js`).

**Tests.** `tools/probe_fin201f.py` (browser: hall, titles, parts panel, fronts, carry-over, banks, exam paper,
phone, cloud row, no bleed), `tools/exam_format_test.mjs` (60/20/20 by part and the typed share), and the four-course
counts in the older probes. `tools/release.sh` validates the ten chapters and runs the solver and the probe.

### 10.9 Phase 3: progression and economy

Shipped 2026-12-21, tag `v3-phase-3`, `APP_VERSION` 7. Gate: `tools/release.sh` green, contrast audit 0 failures in 511
states (25,902 text elements). The migrations `v3_phase3_wallet` and `v3_phase3_wallet_privileges` were applied the
same morning, before any client used them.

Flags: `ranks30`, `wallet`, `mercatus` in `app/flags.js`. Each can be switched off on one device
(`localStorage['imperium.flags.v1']`) and the app then behaves exactly as it did before the phase.

**The ladder of thirty** (`app/ranks.js`). Thirty named ranks in six tiers of five (Recruits, Principales,
Centurions, Officers, Magistrates, Rulers), thresholds as approved on 2026-12-19, then one Triumph per 100,000 XP
after Augustus, with no cap. A rank is only a reading of total XP: nothing here stores or changes XP.
`engine.levelForXp()` delegates to `rankForXp()` and keeps its return shape `{ index, number, title, next, progress }`
with extra fields (`rank` 1..30, `tier`, `tierIndex`, `triumphs`, `label`). `next` is never null any more.
`profiles.level` now holds 1..30 and 31+ for Triumphs. Old clients read it as an index into eleven levels with a
fallback, so a larger number shows the first rank's name on their rankings and nothing breaks; new clients never
read `level` for another player, they compute the rank from `total_xp` (`rankui.rankOfRow`).

**Insignia** (`app/insignia.js`, `app/rankui.js`). One drawn device per tier, with the step inside the tier shown on
the device (studs, discs, stars), and a numeral plaque for Triumphs. `rankui.rankBadge()` is the one way a rank is
shown: HUD, Atrium, rankings, public record, Progress (`rankui.ladder()` draws all thirty), the promotion ceremony.

**Two currencies** (`app/economy.js` holds every number).
- Denarii, for effort. Earn rules are the ones that existed (correct answers, the Favor, pursuits, standards,
  conquests, simulations at the debrief, daily orders, wagers), with amounts tuned for 300 to 600 a day, plus
  25 x rank for every rank reached and 20 for every honour (once per honour and course, also for those already
  held: `laurels.honourProofs`). `app/earn.js` is the single place the views ask for an amount. Weekly standings,
  duel winnings and tribute arrive with the phases that build those places (4, 6 and 5).
- Laurels, for proven learning: 1 per concept Mastered, 3 per chapter conquered, 5 per simulation of at least ten
  questions at 85% or better, 5 per new tier. Never wagered, never traded. `app/laurels.js` turns a course state
  into proofs with fixed keys (`laurel:m:<profile>:<concept>` and so on), so they are granted retroactively and
  exactly once. Chapters 8 to 13 exist in both finance courses: a concept Mastered in both earns one laurel.
- The quarter rule: an answer on a concept that is Mastered, not due and not under pursuit earns a quarter of the
  answer reward and of any wager winnings (a lost wager still costs the stake). Fractions accumulate in the wallet.
- Timed simulations stay clean: nothing is paid or shown during one; the per-correct pay arrives at the debrief.

**The wallet.** Tables `ledger` (append only, unique `idem_key`) and `wallets` (one row per profile and currency,
with `coins_seen`, the highest `profiles.coins` the server has accounted for). Functions `wallet_apply(profile,
entries)` (atomic, all or nothing, refuses a negative balance unless the entry is a clamped wager loss, idempotent
by key) and `wallet_sync(profile, local_coins)` (opens the wallet, reconciles, returns balances). Both are
`security definer`; the public key can call those two and read the two tables, and nothing else. SQL as applied:
`docs/sql/v3_phase3_wallet.sql`.
- Opening balance: `open:<profile_id>` = `profiles.coins` on the day of the migration.
- Mirror: after every movement the server writes the denarii balance to `profiles.coins`, so old clients and the
  rankings keep reading a true number.
- An old client that is still running writes `profiles.coins` itself. If it raises the value above anything the
  server has seen, `wallet_sync` credits the difference once (`old:<profile>:<total>`). A stale total written back
  (lower than the highest seen) is ignored, so it cannot undo a purchase.
- New clients never write `profiles.coins` (`sync.profileToRow` drops it) and `store.mergeProfile` no longer takes
  the larger of two coin totals: the device's coins are the mirror of its wallet.
- Client: `app/wallet.js` (pure, tested with a fake server) keeps `server` balances plus an outbox. Earnings are
  coalesced per reason, sealed into batches with keys `w:<profile>:<device>:<seq>` and flushed in the background
  and on page hide; they work offline. Spending calls the server and needs a connection. `app/purse.js` is the
  only glue: it opens the wallet at login, routes `cosmetic.addDenarii()` through it, claims what the record has
  proven (`claim()`: rank entries, laurel proofs, earned items), recovers a purchase that was paid but not
  recorded, and prepares the Reform.

**The Reform of the Ranks** (`app/reform.js`, `purse.reformDue()`). Shown once to a player who had XP before the
phase: old rank, new rank, XP untouched, what the passed ranks and proofs pay. The paying is done by `claim()` with
fixed keys, with or without the ceremony, on any device, so it is idempotent by construction; the ceremony is marked
by `cosmetics.reform = { at, xp }`, which syncs with the profile. A player at 20,000 XP or more on that day keeps
the title and frame "Imperator of the Old Ladder" (`title:oldimperator`, `frame:oldladder`), which nobody can earn
afterwards. A player still at rank 1 is marked silently.

**The Mercatus** (`app/catalogue.js`, `app/market.js`, `app/views/mercatus.js`, `app/css/v3/mercatus.css`). The Shop
place is now the Quartermaster's stall: a stand with a large live preview, six goods of Market Day (date seed, the
same for everyone, 20% off), twenty shelves, sets, the legion name. 159 goods in 20 slots, four rarities with price
bands (legendary goods also cost laurels), earned-only goods that say how they are earned, set bonuses paid once.
Old item ids (`crest:gold` and the rest) keep their meaning; `cosmetics.owned` holds ids, `cosmetics.equipped` holds
one key per slot, both as before. A purchase is one `wallet_apply` with the key `buy:<profile>:<item>`.

**One avatar renderer** (`app/avatar.js`): a layered legionary (helmet, crest, armour, cloak, shield, emblem,
weapon, banner, frame, backdrop) drawn from the loadout. `legion.legionaryAvatar()` delegates to it, so the HUD,
the Atrium, the rankings and the public record all draw the same figure. `app/skins.js` draws the preview of every
other slot and publishes the equipped world skins as CSS custom properties (`--skin-*`).

**Skins in the world** (`app/world.js`, `app/css/v3/skins.css`). `dressWorld(loadout)` runs at login and after
every change in the Mercatus. It publishes the `--skin-*` properties, sets `data-skin-<slot>` on the root element
only while something other than the base item is worn (so the standard look is byte for byte what it was), hands
the horn to `audio.setHorn()` and keeps the Triumph's colours for the confetti of a conquest or a strong simulation.
The campaign map (parchment, sea, ink), its frame, the 3D table's wood, the standards and cities on the map and the
seal on a correct answer are styled from those properties; the battlefield's sky and ground and the hero's crest and
cloak are painted by `app/battle.js` from the same loadout. `undressWorld()` runs at logout. Duel emotes, the
capital and army pieces are sold now and shown in full when the Empire and the Colosseum open (Phases 5 and 6).

**The old shop.** `app/shop.js` is still what the classic look shows (`?look=classic`). Under the wallet it is a
wardrobe only: it wears what is owned and refuses to sell or rename, pointing to the Mercatus, so there is one
price list and one way to pay. In the new look it is not reachable: the Shop place is the Mercatus.

**Tests added**: `tools/economy_test.mjs` (ladder, pay rules, proofs, market), `tools/wallet_test.mjs` (wallet
client against a fake server), `tools/catalogue_test.mjs` (loops the whole catalogue: every item has a renderer and
a preview, prices in band, insignia for every rank), `tools/wallet_sql_test.py` (the real functions on a throwaway
profile), `tools/v3_phase3_test.py` (browser: Reform once, promotion pays, buy and wear, refusals, offline, a stale
old client, a second device). All are in `tools/release.sh`. `tools/migration_test.mjs` now checks the wallet rules against the real
backup: no client row carries coins, a stale device's purse shows the server balance, and each real player's Reform
pays every passed rank exactly once. The contrast audit visits the Mercatus (a good on the stand, the title shelf, a
legendary good), the thirty-rank promotion and the Reform.
