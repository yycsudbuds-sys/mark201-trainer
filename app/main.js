// App bootstrap: profile gate, course packs, store + cloud sync, router, shell, shared services.
import { Store, safeGet, safeSet } from './store.js';
import { Syncer, keyKind } from './sync.js';
import { APP_VERSION } from './config.js';
import { flag, allFlags } from './flags.js';
import { watchVersion } from './version.js';
import { v3, applyLook, readLookParam } from './look.js';
import { renderHud, bumpDenarii } from './hud.js';
import { Purse } from './purse.js';
import { bindPurse, getCosmetic as cosmeticsNow } from './cosmetic.js';
import { stepTitle } from './ranks.js';
import { loadout } from './catalogue.js';
import { dressWorld, undressWorld } from './world.js';
import { COURSES, courseMeta, loadPack, packIfLoaded } from './courses/index.js';
import { recordAttempt, levelForXp, readiness, dueCount, LEVELS, masteryLevel } from './engine.js';
import { h, clear, toast, confetti, bar } from './ui.js';
import { checkAchievements } from './achievements.js';
import * as Audio from './audio.js';
import { SceneDirector, sceneForRoute } from './scene-director.js';
import { icon } from './icons.js';
import { setMathTypesetting } from './math.js';
import { getDenarii } from './cosmetic.js';
import { brazier, clepsydra, legionaryAvatar } from './legion.js';
import { loginScreen, brandSvg } from './views/login.js';
import { routeChange, courseEntry } from './transitions.js';

// Every screen is its own module, fetched the first time its route is opened. The Atrium and the other profile-level
// places need no course pack; the heavy course modules (the runner, the battle, the maps) load only inside a course.
const ROUTES = {
  dash: () => import('./views/dash.js'),
  atrium: () => import('./views/atrium.js'),
  legion: () => v3() ? import('./views/places.js').then(m => m.Record) : import('./views/dash.js').then(m => ({ render: m.renderProfile })),
  shop: () => import('./views/places.js').then(m => m.Shop),
  rankings: () => import('./views/places.js').then(m => m.Rankings),
  duels: () => import('./views/places.js').then(m => m.Duels),
  empire: () => import('./views/places.js').then(m => m.Empire),
  home: () => import('./views/home.js'), campaign: () => import('./views/campaign.js'), drill: () => import('./views/drill.js'), exam: () => import('./views/exam.js'),
  arcade: () => import('./views/arcade.js'), learn: () => import('./views/learn.js'), progress: () => import('./views/progress.js'), settings: () => import('./views/settings.js'),
};
const views = new Map();
// The formula typesetter (KaTeX, 270 KB) is only needed inside a course, so it loads with the first course screen
// and never for the Atrium or the profile's places. If it cannot load, formulas fall back to plain text (math.js).
let katexLoad = null;
function ensureKatex() {
  if (window.katex) return Promise.resolve();
  if (!katexLoad) katexLoad = new Promise(res => { const s = document.createElement('script'); s.src = 'app/vendor/katex/katex.min.js'; s.onload = res; s.onerror = () => { katexLoad = null; res(); }; document.head.appendChild(s); });
  return katexLoad;
}
function loadView(key) { if (!views.has(key)) views.set(key, ROUTES[key]().catch(err => { views.delete(key); throw err; })); return views.get(key); }
/** Places that belong to the whole profile (V3): full screen, no rail, no course pack needed. */
const BARE = new Set(['atrium', 'shop', 'rankings', 'duels', 'empire', 'legion']);
/** Where a route leads in the look that does not have it. Every old hash keeps working. */
const CLASSIC_HOME = { atrium: '#/dash', shop: '#/settings', rankings: '#/dash', duels: '#/dash', empire: '#/dash' };
// V3: the rail holds the places of the course you are in, then the four places of the whole profile. No Courses tab:
// the gate in the HUD and the brand at the top both lead back to the Atrium.
const NAV_V3 = [
  ['home', 'brazier', 'Camp', 'Castra'],
  ['campaign', 'map', 'Campaign', 'Bellum'],
  ['drill', 'gladius', 'Smart Drill', 'Exercitatio'],
  ['exam', 'scutum', 'Midterm Simulation', 'Proelium'],
  ['arcade', 'swords', 'Arena', 'Ludi'],
  ['learn', 'scroll', 'Learn', 'Schola'],
  ['progress', 'aquila', 'Progress', 'Acta'],
  null,
  ['empire', 'map', 'Empire', 'Orbis Romanus'],
  ['duels', 'swords', 'Duels', 'Colosseum'],
  ['shop', 'amphora', 'Shop', 'Mercatus'],
  ['rankings', 'column', 'Rankings', 'Curia'],
  null,
  ['settings', 'gear', 'Settings', 'Praetorium'],
];
const NAV = [
  ['dash', 'column', 'Courses', 'The Forum'],
  ['home', 'brazier', 'Home', 'Castra'],
  ['campaign', 'map', 'Campaign', 'Conquest map'],
  ['drill', 'gladius', 'Smart Drill', 'Field Drill'],
  ['exam', 'scutum', 'Midterm Simulation', 'Great Battle'],
  ['arcade', 'swords', 'Arcade', 'Arena'],
  ['learn', 'scroll', 'Learn', 'Lessons & cheat sheets'],
  ['progress', 'aquila', 'Progress', 'Senate report'],
  ['settings', 'gear', 'Settings', 'Quartermaster'],
];
const DEVICE_KEY = 'imperium.device.v2';

function buildIndex(content) {
  const concept = new Map(); const question = new Map(); const topic = new Map(); const chapter = new Map();
  for (const ch of content.chapters) {
    chapter.set(ch.chapter, ch);
    for (const t of ch.topics) topic.set(t.id, { topic: t, chapter: ch });
    for (const c of ch.concepts) concept.set(c.id, { concept: c, chapter: ch, topic: topic.get(c.topic)?.topic || null });
    for (const q of ch.questions) question.set(q.id, { question: q, chapter: ch });
  }
  return { concept, question, topic, chapter };
}

const app = {
  version: APP_VERSION, flag, flags: allFlags, keyKind,
  store: new Store(),
  syncer: null,
  pack: null, course: null, content: null, index: null,
  get state() { return this.store.state; },
  get profile() { return this.store.profile; },
  currentView: null,
  navigate(hash) { if (location.hash === hash) route(); else location.hash = hash; },
  toast,
  sound(kind, opts) { Audio.play(kind, opts); },
  audio: Audio,
  confetti(opts) { confetti(opts); },
  sessionId() { return this.store.touchSession(); },
  /** Profile XP: every course feeds one rank. */
  xp() { return this.store.totalXp(); },
  chapterColor(num) { return this.index?.chapter.get(num)?.color || 'var(--accent)'; },
  chapterIcon(num) { return this.pack ? this.pack.chapterMeta(num).icon : 'seal'; },
  chapterScene(num) { return this.pack ? this.pack.chapterMeta(num).scene : 'italia'; },
  conceptOf(cid) { return this.index.concept.get(cid); },
  questionOf(qid) { return this.index.question.get(qid); },
  /** Make a course the active one: load its pack, swap content and state. */
  async setCourse(id) {
    const pack = await loadPack(id);
    this.pack = pack; this.course = id; this.content = pack.content; this.index = buildIndex(pack.content);
    setMathTypesetting(pack.math === true);
    this.store.setCourse(id);
    if (!this.state.settings.examDate && pack.exam && pack.exam.date) this.state.settings.examDate = pack.exam.date;
    safeSet(DEVICE_KEY, Object.assign(safeGet(DEVICE_KEY) || {}, { lastCourse: id }));
    this.store.save();
    return pack;
  },
  /** From the Forum: open a course and go to one of its routes. */
  async openCourse(id, href = '#/home', from = null) {
    const entry = v3() ? courseEntry(from, courseMeta(id)) : null;   // the banner opens while the pack loads
    try { await Promise.all([this.setCourse(id), loadView((href.replace(/^#\/?/, '').split('/')[0]) || 'home').catch(() => null)]); } catch (err) { if (entry) entry.cancel(); toast(err.message || 'That course is not open yet', 'info'); return; }
    if (entry) await entry.covered;
    applySettings(); buildShell();
    this.navigate(href || '#/home');   // navigate() routes by hand when the address is already that one
    if (entry) entry.reveal();
  },
  /** Record an answer; handles XP, daily stats, achievements, event toasts. */
  answer(q, correct, ctx = {}) {
    const sessionId = this.sessionId();
    const res = recordAttempt(this.state, q, correct, { now: Date.now(), sessionId, combo: ctx.combo || 0, self: ctx.self || false });
    this.store.recordDaily(correct, res.xp);
    if (ctx.combo > (this.state.stats.bestCombo || 0)) this.state.stats.bestCombo = ctx.combo;
    for (const ev of res.events) {
      const name = this.conceptOf(ev.cid)?.concept.term || ev.cid;
      if (ev.type === 'masteryUp' && ev.to === 4) { toast(`Mastered: ${name}`, 'good'); this.sound('promotion'); }
      else if (ev.type === 'masteryUp' && ev.to === 3) toast(`Solid: ${name}`, 'good', 1800);
      else if (ev.type === 'pursuitCleared') { toast(`Pursuit cleared: ${name} (+25 XP)`, 'good'); this.sound('clear'); }
    }
    const lvBefore = levelForXp(this.xp() - res.xp).index;
    const lvAfter = levelForXp(this.xp()).index;
    if (lvAfter > lvBefore) { toast(`Promotion! You are now ${LEVEL_TITLE(lvAfter)}`, 'xp', 3200); this.confetti({ count: 80 }); this.sound('fanfare'); if (this.state.settings.briefings !== false) setTimeout(() => (v3() ? import('./ceremony.js').then(m => m.rankUp(this, LEVEL_OBJ(lvAfter))) : import('./cutscene.js').then(m => m.ceremony(this, LEVEL_OBJ(lvAfter)))).catch(() => { /* a ceremony is a nicety */ }), 900); }
    const unlocked = checkAchievements(this);
    for (const a of unlocked) { toast(`Honour earned: ${a.title}`, 'xp', 3000); }
    if (this.wallet) this.wallet.claimSoon();
    this.store.save();
    renderHeader();
    return res;
  },
  grantXp(amount, why) {
    if (!amount) return;
    const before = levelForXp(this.xp()).index;
    this.state.xp += amount;
    const d = this.store.state.days[Object.keys(this.store.state.days).pop()];
    if (d) d.xp += amount;
    toast(`+${amount} XP ${why ? '· ' + why : ''}`, 'xp', 2200); this.sound('coins');
    const after = levelForXp(this.xp()).index;
    if (after > before) { toast(`Promotion! You are now ${LEVEL_TITLE(after)}`, 'xp', 3200); this.sound('fanfare'); }
    const unlocked = checkAchievements(this);
    for (const a of unlocked) toast(`Honour earned: ${a.title}`, 'xp', 3000);
    if (this.wallet) this.wallet.claimSoon();
    this.store.save();
    renderHeader();
  },
};
const LEVEL_TITLE = i => flag('ranks30') ? stepTitle(i + 1) : (LEVELS[i] || LEVELS[LEVELS.length - 1]).title;
const LEVEL_OBJ = i => flag('ranks30') ? levelForXp(app.xp()) : LEVELS[i];

// ---- the purse (V3 Phase 3): open with the profile, closed at logout
function closePurse() { undressWorld(); if (app.wallet) { try { app.wallet.close(); } catch { /* closing must not block a logout */ } } app.wallet = null; bindPurse(null); }
function openPurse() {
  closePurse();
  if (!flag('wallet') || !app.profile) return;
  app.wallet = new Purse(app); bindPurse(app.wallet);
}
let reformOpen = false;
/** After login and the first pull: dress the world, settle the purse with the server, then the Reform if it is due. */
async function greet() {
  if (!app.profile) return;
  if (flag('mercatus')) dressWorld(loadout(cosmeticsNow()));
  const w = app.wallet; if (!w) return;
  try { await w.sync(); } catch { /* offline: the purse works from what it has */ }
  if (app.wallet !== w || !app.profile) return;
  offerReform();
}
function offerReform() {
  const w = app.wallet; if (!w || reformOpen || !app.profile) return;
  const due = w.reformDue(); if (!due) return;
  if (due.now.number < 2) { w.reformSeen(due.xp); return; }   // a recruit has nothing to be told
  if (!isCalmRoute() || document.querySelector('.v-cer, .v-entry')) return;   // asked again on the next route change
  reformOpen = true; let shown = false;
  import('./reform.js').then(m => { shown = true; return m.reformCeremony(app, due); }).catch(err => { console.error(err); })
    .then(() => { reformOpen = false; if (shown && app.wallet === w) { w.reformSeen(due.xp); renderHeader(); if (isCalmRoute()) route(); } });
}
window.__app = app; // handy for debugging in the console

// ---------- shell ----------
const root = document.getElementById('app');
let shell = null; let mainEl = null; let navEl = null; let bottomEl = null; let headerEl = null;

function buildShell() {
  clear(root);
  const title = app.pack ? app.pack.title : 'Imperium';
  const sub = app.pack ? 'Imperium' : 'Study campaigns';
  navEl = h('nav', { class: 'nav', 'aria-label': 'Main' },
    h('a', { class: 'brand', href: v3() ? '#/atrium' : '#/dash', title: v3() ? 'Back to the Atrium' : null },
      h('div', { class: 'brand-mark', html: brandSvg() }),
      h('div', null, h('div', { class: 'brand-name' }, title), h('div', { class: 'brand-sub' }, sub))),
    (v3() ? NAV_V3 : NAV).map(item => item === null ? h('div', { class: 'nav-rule', role: 'separator' }) : (([key, ico, label, roman]) => h('a', { class: 'nav-link' + (BARE.has(key) ? ' global' : ''), href: '#/' + key, dataset: { route: key } }, h('span', { class: 'ico' }, icon(ico, { size: 20, tone: 'gold' })), h('span', { class: 'nav-text' }, h('span', { class: 'nav-main' }, key === 'exam' ? examTitle() : label), h('span', { class: 'nav-sub' }, roman)), key === 'drill' ? h('span', { class: 'badge quiet', dataset: { due: '1' } }, '') : null))(item)),
    h('div', { class: 'nav-foot small muted' }, h('div', { dataset: { profileName: '1' } }), h('div', { class: 'tiny faint' }, app.content ? `${app.content.stats.questions} questions · ${app.content.stats.concepts} concepts` : '')),
  );
  headerEl = h('div', { class: 'topbar' });
  mainEl = h('main', { class: 'main', id: 'main' }, headerEl, h('div', { class: 'view' }));
  bottomEl = h('nav', { class: 'bottom-nav', 'aria-label': 'Main' },
    NAV.filter(([k]) => ['dash', 'home', 'campaign', 'drill', 'exam', 'progress'].includes(k)).map(([key, ico, label]) => v3() && key === 'dash'
      ? h('a', { href: '#/atrium', dataset: { route: 'atrium' } }, h('span', { class: 'ico' }, icon('gate', { size: 22, tone: 'gold' })), 'Atrium')
      : h('a', { href: '#/' + key, dataset: { route: key } }, h('span', { class: 'ico' }, icon(ico, { size: 22, tone: 'gold' })), key === 'exam' ? examShort() : label === 'Smart Drill' ? 'Drill' : v3() && key === 'home' ? 'Camp' : label)));
  shell = h('div', { class: 'shell' }, navEl, mainEl, bottomEl);
  root.appendChild(shell);
}

export function renderHeader() {
  if (!headerEl || !app.state || !app.profile) return;
  if (!app.pack || (shell && shell.classList.contains('bare'))) return;   // a profile-level place has its own top
  clear(headerEl);
  const st = app.state;
  headerEl.classList.toggle('v-hud', v3());
  if (v3()) { // V3: a compact HUD; readiness and the profile live on the pages that own them
    renderHud(app, headerEl, [h('span', { class: 'chip sync ' + (app.syncer ? app.syncer.status : 'off'), dataset: { sync: '1' }, title: 'Cloud save status' }, syncLabel()), volumeControl()]);
    afterHeader(st); return;
  }
  const total = app.xp();
  const lv = levelForXp(total);
  const r = readiness(app.content, st);
  headerEl.appendChild(h('div', { class: 'row wrap' },
    h('div', { class: 'xpbar' },
      h('span', { class: 'level-pill' }, `Lv ${lv.number} · ${lv.title}`),
      bar(lv.progress, { color: 'var(--accent)', height: 6 }),
      h('span', { class: 'mono small muted' }, lv.next ? `${total} / ${lv.next.xp} XP` : `${total} XP`)),
    brazier(app), clepsydra(app),
    h('span', { class: 'chip', title: `${app.pack.title} test readiness estimate` }, icon('scutum', { size: 14, tone: 'gold' }), `${app.pack.title} Readiness ${Math.round(r.score * 100)}%`),
    h('span', { class: 'chip denarii', title: 'Denarii: cosmetic coin from answers, pursuits and wagers', dataset: { denarii: '1' } }, icon('coin', { size: 14, tone: 'gold' }), `${getDenarii()}`),
    h('span', { class: 'chip sync ' + (app.syncer ? app.syncer.status : 'off'), dataset: { sync: '1' }, title: 'Cloud save status' }, syncLabel()),
  ));
  headerEl.appendChild(h('div', { class: 'row' },
    volumeControl(),
    h('a', { class: 'btn sm ghost you', href: '#/dash', title: 'Your profile and courses' }, legionaryAvatar(26), app.profile.username),
  ));
  afterHeader(st);
}
function afterHeader(st) {
  const due = dueCount(app.content, st);
  navEl.querySelectorAll('[data-due]').forEach(b => { b.textContent = due ? `${due} due` : ''; b.classList.toggle('hidden', !due); });
  navEl.querySelectorAll('[data-profile-name]').forEach(el => { el.textContent = app.profile.username; });
}
function syncLabel() { const s = app.syncer ? app.syncer.status : 'off'; return { idle: 'Saved', saved: 'Saved', pending: 'Saving…', saving: 'Saving…', offline: 'Offline', error: 'Sync error', off: 'Local only' }[s] || s; }
function renderSyncChips() { const s = app.syncer ? app.syncer.status : 'off'; document.querySelectorAll('[data-sync]').forEach(c => { c.textContent = syncLabel(); c.className = 'chip sync ' + s; }); }

/** Master volume: a bronze mute button and a short slider. Writes the device cosmetic key only. */
function volumeControl() {
  const soundOn = app.state?.settings?.sound !== false;
  const muted = Audio.isMuted() || !soundOn;
  const btn = h('button', { class: 'vol-btn' + (muted ? ' muted' : ''), type: 'button', title: soundOn ? (Audio.isMuted() ? 'Unmute' : 'Mute') : 'Sound effects are off in the Quartermaster', 'aria-label': 'Mute', 'aria-pressed': String(muted), disabled: !soundOn },
    icon(muted ? 'cross' : 'horn', { size: 16, tone: muted ? 'iron' : 'gold' }));
  const slider = h('input', { type: 'range', class: 'vol-range', min: '0', max: '100', step: '5', value: String(Math.round(Audio.getVolume() * 100)), 'aria-label': 'Master volume', disabled: !soundOn });
  btn.addEventListener('click', () => { const m = Audio.toggleMuted(); btn.classList.toggle('muted', m); btn.setAttribute('aria-pressed', String(m)); btn.replaceChildren(icon(m ? 'cross' : 'horn', { size: 16, tone: m ? 'iron' : 'gold' })); if (!m) Audio.play('tick'); });
  let t = 0;
  slider.addEventListener('input', () => { Audio.setVolume(Number(slider.value) / 100); if (Audio.isMuted()) { Audio.setMuted(false); btn.classList.remove('muted'); btn.replaceChildren(icon('horn', { size: 16, tone: 'gold' })); } const now = performance.now(); if (now - t > 150) { t = now; Audio.play('tick'); } });
  return h('div', { class: 'vol' + (soundOn ? '' : ' off') }, btn, slider);
}

function setActive(routeKey) {
  document.querySelectorAll('[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === routeKey));
}

function parseHash() {
  const raw = (location.hash || '#/dash').replace(/^#\/?/, '');
  const parts = raw.split('/').map(decodeURIComponent);
  return { key: parts[0] || 'dash', params: parts.slice(1) };
}
const CALM = new Set(['dash', 'atrium', 'legion', 'rankings', 'home', 'progress', 'learn', 'settings']);
function isCalmRoute() { return CALM.has(parseHash().key) && !/\/(drill|boss|go)\b/.test(location.hash); }

function examTitle() { return (app.pack && app.pack.exam && app.pack.exam.title) || 'Midterm Simulation'; }
function examShort() { return (app.pack && app.pack.exam && app.pack.exam.short) || 'Midterm'; }
let routing = false; let navSeq = 0; let lastKey = null;
function route() {
  if (!app.profile) { showLogin(); return; }
  if (!shell) buildShell();
  const { key, params } = parseHash();
  const hall = v3() ? '#/atrium' : '#/dash';
  if (!ROUTES[key]) { location.hash = hall; return; }
  // V3: the Atrium replaces the Forum and the profile's places get routes of their own. Old links keep working in
  // both directions.
  if (key === 'dash' && v3()) { location.replace('#/atrium'); return; }
  if (!v3() && CLASSIC_HOME[key]) { location.replace(CLASSIC_HOME[key]); return; }
  const bare = v3() && BARE.has(key);
  if (!bare && !app.pack) { // inside a course a pack is always active, so every view can read app.content
    if (routing) return; routing = true;
    const want = courseMeta(app.profile.lastCourse)?.ready ? app.profile.lastCourse : 'mark201';
    app.setCourse(want).then(() => { routing = false; applySettings(); buildShell(); route(); }).catch(err => { routing = false; console.error(err); });
    return;
  }
  const seq = ++navSeq;
  Promise.all([loadView(key).then(view => ({ view }), err => ({ err })), bare ? null : ensureKatex()]).then(([{ view, err }]) => {
    if (seq !== navSeq || !shell) return;   // the player has already gone somewhere else
    const from = lastKey; lastKey = key;
    // a transition runs its swap a frame or more later: by then the player may have gone on, and a late swap must not
    // draw an old place over the new one
    routeChange(() => { if (seq === navSeq && shell) mount(key, params, bare, view, err); }, { from, to: key, motion: app.state ? app.state.settings.motion !== false : true });
  });
}

/** Put a loaded view on the page. A bare place (V3) is full screen: no rail, no HUD, no course needed. */
function mount(key, params, bare, view, loadErr) {
  const viewHost = mainEl.querySelector('.view');
  if (app.director) { try { const sc = sceneForRoute(key, params, app.pack); app.director.setScene(sc.kind, sc); } catch { /* scene is cosmetic */ } }
  if (app.currentView && app.currentView.cleanup) { try { app.currentView.cleanup(); } catch { /* ignore */ } }
  clear(viewHost);
  shell.classList.toggle('bare', bare);
  if (bare) clear(headerEl);
  let el;
  try {
    if (loadErr) throw loadErr;
    el = view.render(app, params);
  } catch (err) {
    console.error(err);
    el = h('div', { class: 'card' }, h('h2', null, 'Something went wrong'), h('p', { class: 'muted' }, String(err && err.message || err)), h('a', { class: 'btn mt', href: v3() ? '#/atrium' : '#/dash' }, v3() ? 'Back to the Atrium' : 'Back to the Forum'));
  }
  app.currentView = el;
  viewHost.appendChild(el);
  shell.dataset.route = key;
  setActive(key);
  renderHeader();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function applySettings() {
  const s = app.state ? app.state.settings : (app.profile ? app.profile.settings : { theme: 'dark', motion: true });
  document.documentElement.dataset.theme = s.theme || 'dark';
  document.documentElement.dataset.motion = s.motion === false ? 'off' : 'on';
  applyLook();
  if (s.motion === false) document.querySelectorAll('canvas.confetti').forEach(c => c.remove()); // motion off also ends any confetti mid-flight
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', s.theme === 'light' ? '#E3D1A6' : '#1C1612'); // day parchment / basalt, matching favicon.svg
  if (app.director) { app.director.refreshTheme(); if (s.sound === false) Audio.ambience(null); else { try { const { key, params } = parseHash(); const sc = sceneForRoute(ROUTES[key] ? key : 'dash', params, app.pack); Audio.ambience(sc.amb || null); } catch { /* cosmetic */ } } }
}
app.applySettings = applySettings;
app.renderHeader = renderHeader;

// ---------- the gate ----------
function showLogin() {
  shell = null; mainEl = null; navEl = null; headerEl = null; bottomEl = null;
  if (app.currentView && app.currentView.cleanup) { try { app.currentView.cleanup(); } catch { /* ignore */ } }
  app.currentView = null; app.pack = null; app.course = null; app.content = null; app.index = null;
  clear(root);
  applySettings();
  if (app.director) { try { const sc = sceneForRoute('gate', []); app.director.setScene(sc.kind, sc); } catch { /* cosmetic */ } }
  root.appendChild(loginScreen(app, { onEntered: () => enter({ pull: false }) }));
}

/** A profile is open: pick its last course, build the shell and go to the Forum (or the deep link). */
async function enter({ pull }) {
  openPurse();
  const remembered = app.profile.lastCourse || (safeGet(DEVICE_KEY) || {}).lastCourse || 'mark201';
  const want = courseMeta(remembered)?.ready ? remembered : 'mark201';
  // V3: the Atrium needs the profile and each course's saved state, never a pack. The pack of the course you last
  // played is fetched when you walk into it (route() does that), so the first paint does not wait for it.
  if (v3()) app.store.setCourse(want);
  else { try { await app.setCourse(want); } catch (err) { console.error(err); toast('The course pack failed to load. Reload the page.', 'bad'); return; } }
  applySettings();
  buildShell();
  const { key } = parseHash();
  const hall = v3() ? '#/atrium' : '#/dash';
  if (!location.hash || !ROUTES[key] || (!pull && key !== 'dash' && key !== 'atrium')) { if (location.hash === hall) route(); else location.hash = hall; }
  else route();
  const settled = pull && app.syncer ? app.syncer.pull().then(changed => { if (changed && app.profile) { applySettings(); renderHeader(); if (isCalmRoute()) route(); } }) : Promise.resolve();
  settled.catch(() => { /* offline */ }).then(greet);
}

function boot() {
  readLookParam(); applyLook();
  Audio.initAudio(() => app.state?.settings?.sound !== false);
  app.director = new SceneDirector({ getTheme: () => (app.state?.settings?.theme || app.profile?.settings?.theme || 'dark'), getMotion: () => (app.state ? app.state.settings.motion !== false : app.profile ? app.profile.settings.motion !== false : true), audio: Audio });
  app.syncer = new Syncer(app.store, { derive: (courseId, state) => { const pack = packIfLoaded(courseId); if (!pack) return null; const r = readiness(pack.content, state); let mastered = 0; for (const ch of pack.content.chapters) for (const c of ch.concepts) if (masteryLevel(state.concepts[c.id]) >= 4) mastered++; return { readiness: Math.round(r.score * 1000) / 1000, mastered, total: pack.content.stats.concepts }; } });
  app.syncer.on(renderSyncChips);
  app.store.on(type => {
    if (type === 'logout') { closePurse(); showLogin(); return; }
    if (type === 'profile' && shell && app.pack) { applySettings(); renderHeader(); }
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('hashchange', () => setTimeout(offerReform, 600));
  window.addEventListener('wallet', e => {   // the purse changed (an earning, a purchase, the server's word)
    const b = e.detail.balances; const fmt = n => Number(n || 0).toLocaleString('en-CA');
    if (e.detail.before !== b.denarii) { document.querySelectorAll('[data-denarii]').forEach(c => { c.lastChild.textContent = String(b.denarii); }); bumpDenarii(b.denarii); }
    document.querySelectorAll('[data-vlaurel] b').forEach(x => { const t = fmt(b.laurels); if (x.textContent === t) return; x.textContent = t; const c = x.parentNode; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); });
  });
  window.addEventListener('denarii', e => { document.querySelectorAll('[data-denarii]').forEach(c => { c.lastChild.textContent = String(e.detail.after); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }); bumpDenarii(e.detail.after); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && app.state) { app.store.touchSession(); renderHeader(); } });
  window.addEventListener('beforeunload', () => { app.store.flush(); app.syncer && app.syncer.flushNow({ keepalive: true }); });
  watchVersion(app); // a client older than the server's min_client refreshes itself
  if (!app.store.loadActive()) { showLogin(); return; }
  enter({ pull: true });
}

boot();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
