#!/usr/bin/env bash
# Runs supabase/tests/rls.sql against the linked project (rolled back) and fails on any FAIL row.
# SUPABASE_WORKDIR: a workdir linked to another project (default: this repo's own link). Never relinks the repo.
# supabase/tests/fixture-prelude.sql is inserted right after "begin;" (same transaction, rolled back) ONLY when SUPABASE_WORKDIR
# is set, i.e. on another project. On the repo's own project the run is exactly rls.sql, so missing seeds still fail there.
set -euo pipefail
cd "$(dirname "$0")/../.."
workdir_args=()
if [ -n "${SUPABASE_WORKDIR:-}" ]; then workdir_args=(--workdir "$SUPABASE_WORKDIR"); fi
ref_file="${SUPABASE_WORKDIR:-.}/supabase/.temp/project-ref"
echo "RLS suite target project: $(cat "$ref_file" 2>/dev/null || echo unknown)"
suite="$(mktemp "${TMPDIR:-/tmp}/rls-suite.XXXXXX")"
trap 'rm -f "$suite"' EXIT
if [ -n "${SUPABASE_WORKDIR:-}" ]; then
  awk 'FNR==NR { prelude = prelude $0 "\n"; next } { print } $0 == "begin;" { printf "%s", prelude; found = 1 } END { exit found ? 0 : 1 }' \
    supabase/tests/fixture-prelude.sql supabase/tests/rls.sql > "$suite" || { echo 'rls.sql has no "begin;" line: prelude not inserted' >&2; exit 1; }
else
  cp supabase/tests/rls.sql "$suite"
fi
supabase db query --linked ${workdir_args[@]+"${workdir_args[@]}"} -f "$suite" 2>&1 | python3 -c '
import sys, json
raw = sys.stdin.read().split("\nA new version")[0]
start = raw.find("{")
try:
    rows = json.loads(raw[start:])["rows"]
except ValueError:
    print("RLS script did not run:", raw.strip()[:600] or "no output (see supabase db query errors)")
    sys.exit(1)
bad = [r for r in rows if r["result"] != "PASS"]
for r in bad: print("FAIL", r["check_name"], "->", r["actual"])
print(f"{len(rows) - len(bad)}/{len(rows)} RLS checks pass")
sys.exit(1 if bad else 0)'
