"""Final sweep for the test runner: delete every profile named zztest% and fail if one survives.
Only ever touches the test namespace (the one predicate the database lets the public key delete).
Usage: python tools/sweep_tests.py            delete and verify
       python tools/sweep_tests.py --check    verify only (exit 1 if any test row exists)"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import purge_all_test_profiles, remaining_test_profiles

if "--check" not in sys.argv:
    code, n = purge_all_test_profiles()
    print(f"sweep: removed {n} test profile(s) (HTTP {code})")
left = remaining_test_profiles()
if left is None:
    print("sweep: could not read the profile service"); sys.exit(2)
print(f"sweep: {len(left)} test profile(s) remain" + (": " + ", ".join(left) if left else ""))
sys.exit(1 if left else 0)
