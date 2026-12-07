#!/usr/bin/env bash
# Type-check ratchet: fail only if a type-check reports MORE errors than the
# known backlog (errors inside node_modules are third-party and ignored).
#
#   scripts/ci/typecheck-ratchet.sh <label> <max-errors> <command...>
#
# The ceiling is today's backlog. When you fix some, CI prints a notice —
# lower the number in .github/workflows/ci.yml so they can't come back.
set -uo pipefail

label=$1
max=$2
shift 2

out=$("$@" 2>&1)
errors=$(printf '%s\n' "$out" | perl -pe 's/\e\[[0-9;]*m//g' | grep -E 'error TS[0-9]+|TS[0-9]+ \[ERROR\]' | grep -v node_modules || true)
count=$(printf '%s' "$errors" | grep -c . || true)

echo "$label: $count type error(s), ceiling $max"

if [ "$count" -gt "$max" ]; then
  printf '%s\n' "$out"
  echo "::error::$label: type errors went up ($count > $max). Fix the new ones before merging."
  exit 1
fi

if [ "$count" -lt "$max" ]; then
  echo "::notice::$label is down to $count — lower its ceiling in .github/workflows/ci.yml to lock that in."
fi
