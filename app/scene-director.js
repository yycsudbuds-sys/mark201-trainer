// SceneDirector: one persistent backdrop layer behind every route. Crossfades between scenes,
// honours Night camp / Day march, drops to a still frame when motion is off, pauses when the tab is hidden,
// and drives per-scene ambience through audio.js.
import { h, cssVars } from './ui.js';
import { sceneFor } from './scenes.js';
import { art } from './art.js';
import { v3 } from './look.js';

const ROUTE_SCENES = {
  home: { kind: 'camp', amb: 'camp', tint: 0.5, blur: 3 },
  campaign: { kind: 'wartable', amb: 'sea', tint: 0.55, blur: 4 },
  drill: { kind: 'training', amb: 'training', tint: 0.5, blur: 3 },
  exam: { kind: 'stormplain', amb: 'plain', tint: 0.5, blur: 3 },
  arcade: { kind: 'colosseum', amb: 'arena', tint: 0.5, blur: 4 },
  learn: { kind: 'library', amb: 'library', tint: 0.5, blur: 5 },
  progress: { kind: 'curia', amb: 'senate', tint: 0.5, blur: 4 },
  settings: { kind: 'armoury', amb: 'armoury', tint: 0.55, blur: 4 },
};

// V3: every place has a picture of its own (docs/ART_BRIEF.md). `art` is the file looked for in app/art, `or` a second
// choice, and `drawn` the classic drawn scene used until a file exists (and for the places the classic look never had).
const V3_SCENES = {
  gate: { art: 'scene-gate', blur: 2, drawn: { kind: 'camp', amb: 'camp', tint: 0.55, blur: 4 } },
  atrium: { art: 'scene-atrium', drawn: { kind: 'curia', amb: 'senate' } },
  home: { art: 'scene-camp' },
  campaign: { art: 'scene-wartable' },
  learn: { art: 'scene-library' },
  arcade: { art: 'scene-colosseum' },
  progress: { art: 'scene-curia', or: 'scene-atrium', blur: 6 },
  settings: { art: 'scene-armoury', or: 'scene-camp', blur: 7 },
  shop: { art: 'scene-market', or: 'scene-atrium', blur: 5, drawn: { kind: 'armoury', amb: 'armoury', tint: 0.5, blur: 4 } },
  rankings: { art: 'scene-curia', or: 'scene-atrium', blur: 5, drawn: { kind: 'curia', amb: 'senate', tint: 0.5, blur: 4 } },
  legion: { art: 'scene-curia', or: 'scene-atrium', blur: 5, drawn: { kind: 'curia', amb: 'senate', tint: 0.5, blur: 4 } },
  duels: { art: 'scene-colosseum', drawn: { kind: 'colosseum', amb: 'arena', tint: 0.5, blur: 4 } },
  empire: { art: 'scene-orbis', drawn: { kind: 'italia', amb: 'sea', tint: 0.5, blur: 6 } },
};

/** Decide the scene for a route. Battle routes get the province landscape as the sky behind the front line. */
export function sceneForRoute(key, params, pack = null) {
  const sc = classicSceneForRoute(key, params, pack);
  // V3: a painted picture from app/art when there is one for this place; the drawn scene above is the fallback.
  if (v3()) {
    const own = V3_SCENES[key]; const place = own ? Object.assign({}, sc, own.drawn) : sc;
    // a picture by file name when it exists: the place's own, and the camp behind a drill or a battle
    const names = sc.battle || key === 'drill' ? ['scene-camp'] : own ? [own.art, own.or] : [];
    const name = names.find(n => n && art(n));
    if (name) return Object.assign({}, place, { art: name, blur: key === 'atrium' ? 1.5 : own && own.blur !== undefined ? own.blur : 3 });
    return place;
  }
  return sc;
}
function classicSceneForRoute(key, params, pack = null) {
  const base = ROUTE_SCENES[key] || ROUTE_SCENES.home;
  if (key === 'gate') return { kind: 'camp', amb: 'camp', tint: 0.55, blur: 4 };   // the login screen
  if (key === 'dash' || key === 'legion' || key === 'atrium') return { kind: 'curia', amb: 'senate', tint: 0.5, blur: 4 };
  if (key === 'campaign' && params[0]) {
    const num = parseInt(params[0], 10);
    const kind = (pack && pack.chapterMeta(num).scene) || 'italia';
    if (params[1] === 'boss') return { kind, amb: 'plain', tint: 0.48, blur: 4, battle: true };
    if (params[2] === 'drill') return { kind, amb: 'plain', tint: 0.48, blur: 4, battle: true };
    if (params[2] === 'read' || params[1]) return { kind, amb: 'study', tint: 0.42, blur: 9 };
    return { kind, amb: 'sea', tint: 0.5, blur: 6 };
  }
  if (key === 'drill' && params[0]) return { kind: 'training', amb: 'training', tint: 0.5, blur: 4, battle: ['go', 'chapter', 'concepts'].includes(params[0]) };
  if (key === 'exam' && params[0] === 'go') return { kind: 'stormplain', amb: 'plain', tint: 0.5, blur: 3, battle: true };
  if (key === 'arcade') {
    if (params[0] === 'blitz') return { kind: 'colosseum', amb: 'arena', tint: 0.5, blur: 4 };
    if (params[0] === 'duel') return { kind: 'arenafloor', amb: 'arena', tint: 0.5, blur: 3 };
    if (params[0] === 'build') return { kind: 'yard', amb: 'yard', tint: 0.5, blur: 4 };
    if (params[0] === 'flash') return { kind: 'study', amb: 'study', tint: 0.45, blur: 5 };
  }
  if (key === 'learn' && params[0]) return { kind: 'library', amb: 'library', tint: 0.45, blur: 7 };
  return base;
}

/** A painted scene from app/art: the picture, a shade for legibility, a shaft of light and drifting dust. */
function paintedScene(url, opts) {
  return cssVars(h('div', { class: 'v-scene scene' }, h('div', { class: 'v-scene-img' }), h('div', { class: 'v-scene-shade' }), h('div', { class: 'v-scene-shaft' }), h('div', { class: 'v-scene-dust' })),
    { '--img': `url("${url}")`, '--scene-blur': (opts.blur ?? 2) + 'px' });
}

export class SceneDirector {
  constructor({ getTheme, getMotion, audio }) {
    this.getTheme = getTheme; this.getMotion = getMotion; this.audio = audio;
    this.stage = h('div', { class: 'scene-stage', 'aria-hidden': 'true' });
    this.current = null; this.currentKind = null; this.currentOpts = null;
    document.body.prepend(this.stage);
    document.addEventListener('visibilitychange', () => this.stage.classList.toggle('paused', document.hidden));
    // V3 depth: the painting and the dust in front of it shift a few pixels against each other as the pointer moves
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      let raf = 0; window.addEventListener('pointermove', e => { if (raf || !this.current || !this.current.classList.contains('v-scene') || (this.getMotion && this.getMotion() === false)) return; raf = requestAnimationFrame(() => { raf = 0; this.stage.style.setProperty('--px', ((e.clientX / innerWidth) - 0.5).toFixed(3)); this.stage.style.setProperty('--py', ((e.clientY / innerHeight) - 0.5).toFixed(3)); }); }, { passive: true });
    }
    this.refreshTheme();
  }
  refreshTheme() {
    const night = (this.getTheme ? this.getTheme() : 'dark') !== 'light';
    this.stage.classList.toggle('night', night); this.stage.classList.toggle('day', !night);
    this.stage.classList.toggle('still', !!(this.getMotion && this.getMotion() === false));
  }
  /** Show a scene (crossfade). opts: {amb, tint, blur, battle} */
  setScene(kind, opts = {}) {
    this.refreshTheme();
    const picture = opts.art ? art(opts.art) : null;
    if (picture) kind = 'art:' + opts.art;
    if (kind === this.currentKind && this.current) {
      this.current.style.setProperty('--scene-tint', opts.tint ?? 0.5);
      this.current.style.setProperty('--scene-blur', (opts.blur ?? 5) + 'px');
      this.stage.classList.toggle('battle', !!opts.battle);
      if (this.audio) this.audio.ambience(opts.amb || null);
      return;
    }
    const next = picture ? paintedScene(picture, opts) : sceneFor(kind, { blur: opts.blur ?? 5, tint: opts.tint ?? 0.5 });
    next.classList.add('director');
    const prev = this.current;
    this.stage.appendChild(next);
    requestAnimationFrame(() => next.classList.add('on'));
    if (prev) { prev.classList.remove('on'); setTimeout(() => prev.remove(), 700); }
    this.current = next; this.currentKind = kind; this.currentOpts = opts;
    this.stage.classList.toggle('battle', !!opts.battle);
    if (this.audio) this.audio.ambience(opts.amb || null);
  }
  react(kind) { if (this.current && this.current[kind]) this.current[kind](); }
  /** A brief lightning flicker (Great Battle, timer low). */
  lightning() { if (this.getMotion && this.getMotion() === false) return; this.stage.classList.remove('lightning'); void this.stage.offsetWidth; this.stage.classList.add('lightning'); }
}
