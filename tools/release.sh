#!/usr/bin/env bash
# One-command pre-deploy pipeline (run from the repo root with the local server on :8791):
#   bash tools/release.sh            # validate + build + every test suite
#   bash tools/release.sh --quick    # validate + build + node tests + verifier only
# Exits non-zero on the first failure. Deploy afterwards with: git commit, merge to main, push, tag.
set -euo pipefail
cd "$(dirname "$0")/.."
export PYTHONIOENCODING=utf-8
# Whatever happens below, no zztest profile is left in the database (the sweep also fails the run if one survives).
trap 'python tools/sweep_tests.py | tail -1' EXIT
echo "== validate FIN 201 chapters"
for n in 08 09 10 11 12 13; do python tools/validate_fin201.py "$n" | tail -1; done
echo "== validate MARK 201 final blocks"
for n in 02 03 04 05 13 14 15 16; do python tools/validate.py "$n" mark201f | tail -1; done
echo "== validate FIN 201 final chapters (chapters 8 to 13 come from the midterm course)"
for n in 01 05 06 07 14 15 16 24 25 26; do python tools/validate_fin201.py "$n" fin201f | tail -1; done
echo "== bundle"
python tools/build_fin201.py
python tools/build_mark201f.py
python tools/build_fin201f.py
python tools/build.py
node tools/build_summary.mjs   # app/courses/summary.js: what the Atrium shows without loading a pack
echo "== node tests"
node tools/engine_test.mjs > /dev/null && echo "engine_test ok"
node tools/nobleed_test.mjs | tail -1
node tools/math_check.mjs 2>/dev/null | head -1
node tools/exam_format_test.mjs | tail -1
node tools/economy_test.mjs | tail -1     # V3 Phase 3: ladder, pay rules, laurel proofs, market
node tools/wallet_test.mjs | tail -1      # the wallet client against a fake server
node tools/catalogue_test.mjs | tail -1   # every item has a renderer and a preview; every rank has an insignia
python tools/ink_lint.py | tail -1
python tools/css_dead.py --check --chain app/css/tokens.css app/css/base.css app/css/components.css app/css/scenes.css app/css/modes.css app/css/dash.css app/css/surfaces.css | tail -1   # no override that can never win
node tools/build_summary.mjs --check | tail -1
echo "== migration test against the newest real backup (node tools/backup.mjs makes one)"
node tools/migration_test.mjs | tail -1
echo "== independent solver"
python tools/verify_fin201.py 8 | tail -1
python tools/verify_fin201f.py 8 | tail -1
if [ "${1:-}" = "--quick" ]; then echo "quick pipeline passed"; exit 0; fi
echo "== browser suites (local server must be running on 127.0.0.1:8791)"
python tools/username_test.py | tail -1
python tools/version_test.py | tail -1
python tools/sync_test.py | tail -1
python tools/smoke_test.py | tail -1
python tools/checklist.py | tail -1
python tools/probe_fin201.py | tail -1
python tools/probe_mark201f.py | tail -1
python tools/probe_fin201f.py | tail -1
python tools/v3_phase1_test.py | tail -1
python tools/v3_phase2_test.py | tail -1
python tools/wallet_sql_test.py | tail -1  # the real wallet functions on a throwaway profile
python tools/v3_phase3_test.py | tail -1
echo "== contrast and cut-off audit: both themes, 1440x900 and 390x844 (about 25 minutes; zero failures or the release stops)"
python -W ignore tools/contrast_audit.py | tail -1
echo "release pipeline passed"
