// Shared helpers for the FIN 201 FINAL generators (gen_part1.js, gen_part3.js). Same conventions as the midterm
// course's generators (../fin201/generators.js): seeded random source in, a complete numeric question out.
export { rng, AF, npv, irr } from '../fin201/generators.js';

export const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));                         // random integer a..b
export const rs = (r, a, b, step) => Math.round((a + Math.floor(r() * ((b - a) / step + 1)) * step) * 1e6) / 1e6;   // a..b in steps
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const R2 = x => Math.round(x * 100) / 100;
export const R4 = x => Math.round(x * 10000) / 10000;
export const R6 = x => Math.round(x * 1e6) / 1e6;
export const money = x => (x < 0 ? '−$' : '$') + Math.abs(x).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = x => (x < 0 ? '−$' : '$') + Math.abs(Math.round(x)).toLocaleString('en-CA');
export const pct = x => `${R2(x)}%`;
export const FIRMS = ['Northgate Rail', 'Bow Valley Foods', 'Prairie Sky Energy', 'Maple Ridge Lumber', 'Kootenay Brewing', 'Tidewater Shipping', 'Red Deer Robotics', 'Laurentian Textiles', 'Fundy Fisheries', 'Yukon Minerals', 'Saskatoon Seed Co.', 'Harbourfront Hotels', 'Athabasca Power', 'Cabot Trail Outfitters', 'Peace River Grain', 'Whitehorse Air'];
export const PEOPLE = ['Amara', 'Bao', 'Chloe', 'Dmitri', 'Elif', 'Farid', 'Grace', 'Hiro', 'Ines', 'Jonah', 'Keiko', 'Liam', 'Mina', 'Noor', 'Owen', 'Priya'];
export const firm = r => pick(r, FIRMS);
export const person = r => pick(r, PEOPLE);
/** Standard normal CDF (Abramowitz and Stegun 26.2.17, error below 7.5e-8). */
export const normCdf = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x >= 0 ? 1 - p : p; };
export const tol$ = { abs: 0.05 }, tolPct = { abs: 0.05 }, tolRatio = { abs: 0.01 }, tolYears = { abs: 0.02 };
/** One line of a multi-step answer: the player types `value` (checked against `tolerance`). */
export const step = (label, value, unit = '$', tolerance = null) => ({ label, value: R4(value), unit, tolerance: tolerance || (unit === '$' ? { abs: Math.max(0.05, Math.abs(value) * 0.001) } : unit === '%' ? tolPct : tolRatio) });
/** One entry of the error library: the number a classic mistake produces, and what went wrong. */
export const err = (id, label, value, explain) => ({ id, label, value: R4(value), explain });
