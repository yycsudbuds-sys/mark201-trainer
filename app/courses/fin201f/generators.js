// FIN 201 FINAL number generators for the ten chapters written for the final (chapters 8 to 13 use the midterm
// course's generators in ../fin201/generators.js). Same contract: each generator takes a seeded random source and
// returns a complete numeric question (stem, givens, answer, steps, worked solution, keystrokes, error library).
// tools/verify_fin201f.py recomputes every one with an independent Python solver from the same givens.
import { rng } from '../fin201/generators.js';
import { PART1 } from './gen_part1.js';
import { PART3 } from './gen_part3.js';

export const GENERATORS = Object.assign({}, PART1, PART3);

function nearAnswer(v, target, tol) { tol = tol || {}; const a = tol.abs, r = tol.rel; const d = Math.abs(v - target); const lim = Math.max(a !== undefined ? a : 0, r !== undefined ? Math.abs(target) * r : 0, Math.abs(target) * 0.004 + 0.005); return d <= lim + 1e-9; }
/** Build a concrete question from a generator reference. q = { id, concept, generator, ... }; seed any integer. */
export function generate(q, seed = Math.floor(Math.random() * 1e9)) {
  const g = GENERATORS[q.generator];
  if (!g) return null;
  const made = g.make(rng(seed));
  // an error-library entry that happens to coincide with the right answer for this seed does not apply: drop it
  made.errors = (made.errors || []).filter(e => Number.isFinite(e.value) && !nearAnswer(e.value, made.answer, made.tolerance));
  const type = g.multistep && made.steps && made.steps.length >= 2 ? 'multistep' : 'numeric';
  return Object.assign({ id: q.id, concept: q.concept, also: [], angle: 'calc', difficulty: g.difficulty, source: 'generated', ref: 'generator ' + q.generator, explanation: made.solution[0] }, q, made, { type: q.oneShot ? 'numeric' : type, seed, generated: true, generator: q.generator });
}
