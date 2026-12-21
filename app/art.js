// Art by file name (V3). A picture in app/art/ is used when tools/build_art.py has listed it in app/art/manifest.js;
// otherwise the caller falls back to what it can draw itself. Replacing a file with a better one of the same name
// upgrades the game with no code change.
import { ART } from './art/manifest.js';

/** URL of a picture by its name without extension (e.g. 'scene-atrium'), or null when the game has no such file. */
export function art(name) {
  const e = ART[name];
  return e ? new URL(`./art/${e.file}?v=${e.v}`, import.meta.url).href : null;   // absolute: it is used inside CSS variables
}
/** First of several names that exists. */
export function artAny(...names) { for (const n of names) { const u = art(n); if (u) return u; } return null; }
export function artInfo(name) { return ART[name] || null; }
