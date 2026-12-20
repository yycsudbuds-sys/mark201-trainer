// Backup and baseline (node, read-only against the database):
//   node tools/backup.mjs                     full JSON export of profiles + course_progress into backups/export-<stamp>/
//                                             and backups/baseline-<stamp>.json (the numbers no migration may reduce)
//   node tools/backup.mjs --compare <file>    also compare the fresh baseline with an older one; exits 1 on any loss
// backups/ is gitignored: it holds player data and this repository is public.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, loadContents, baselineFromRows, compareBaseline, isTestName } from './lib/baseline.mjs';
import * as CFG from '../app/config.js';

const KEY = CFG.SUPABASE_KEY || CFG.SUPABASE_ANON_KEY;
const BASE = CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1';
async function all(table, order) {
  const rows = []; const page = 500;
  for (let from = 0; ; from += page) {
    const res = await fetch(`${BASE}/${table}?select=*&order=${order}`, { headers: { apikey: KEY, Range: `${from}-${from + page - 1}`, 'Range-Unit': 'items' } });
    if (!res.ok) throw new Error(`${table}: HTTP ${res.status} ${await res.text()}`);
    const part = await res.json(); rows.push(...part);
    if (part.length < page) break;
  }
  return rows;
}

const args = process.argv.slice(2);
const cmpAt = args.indexOf('--compare');
const cmpFile = cmpAt >= 0 ? args[cmpAt + 1] : null;
const now = new Date(); const pad = n => String(n).padStart(2, '0');
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
const outDir = path.join(ROOT, 'backups'); const exportDir = path.join(outDir, `export-${stamp}`);
mkdirSync(exportDir, { recursive: true });

const [profiles, courseRows, contents] = await Promise.all([all('profiles', 'created_at.asc'), all('course_progress', 'profile_id.asc,course_id.asc'), loadContents()]);
writeFileSync(path.join(exportDir, 'profiles.json'), JSON.stringify(profiles, null, 1));
writeFileSync(path.join(exportDir, 'course_progress.json'), JSON.stringify(courseRows, null, 1));
const baseline = { takenAt: now.toISOString(), stamp, counts: { profiles: profiles.length, course_progress: courseRows.length }, players: baselineFromRows(profiles, courseRows, contents) };
const baseFile = path.join(outDir, `baseline-${stamp}.json`);
writeFileSync(baseFile, JSON.stringify(baseline, null, 1));

console.log(`export  ${path.relative(ROOT, exportDir)}  (${profiles.length} profiles, ${courseRows.length} course rows)`);
console.log(`baseline ${path.relative(ROOT, baseFile)}`);
for (const [key, b] of Object.entries(baseline.players)) {
  if (b.test) continue;
  const per = Object.entries(b.courses).map(([c, x]) => `${c} ${x.xp} XP/${x.answered} ans/${x.mastery.mastered}M ${x.mastery.solid}S`).join(' · ');
  console.log(`  ${b.username.padEnd(10)} ${String(b.totalXp).padStart(6)} XP  ${String(b.coins).padStart(5)} den  owned ${b.owned.length}  | ${per}`);
}
const tests = Object.values(baseline.players).filter(b => b.test).length;
console.log(`  (${tests} test profile${tests === 1 ? '' : 's'} named zztest…)`);

if (cmpFile) {
  const old = JSON.parse(readFileSync(path.resolve(cmpFile), 'utf8'));
  let bad = 0; let changed = 0;
  for (const [key, was] of Object.entries(old.players)) {
    if (isTestName(key)) continue;
    const nowB = baseline.players[key];
    if (!nowB) { console.log(`LOSS  ${was.username}: profile is gone`); bad++; continue; }
    const loss = compareBaseline(was, nowB);
    const any = compareBaseline(was, nowB, { strict: true });
    for (const l of loss) { console.log(`LOSS  ${was.username}.${l.path}: was ${JSON.stringify(l.was)} now ${JSON.stringify(l.now)}`); bad++; }
    const lossPaths = new Set(loss.map(l => l.path));
    for (const l of any) if (!lossPaths.has(l.path)) { console.log(`moved ${was.username}.${l.path}: ${JSON.stringify(l.was)} -> ${JSON.stringify(l.now)}`); changed++; }
  }
  console.log(bad ? `compare: ${bad} LOSS(ES) against ${path.basename(cmpFile)}` : `compare: no loss against ${path.basename(cmpFile)} (${changed} value${changed === 1 ? '' : 's'} moved by normal play)`);
  if (bad) process.exit(1);
}
