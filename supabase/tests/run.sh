#!/usr/bin/env bash
# Applies all migrations to a fresh database and runs the SQL integrity tests.
# Connection comes from the standard libpq env vars (PGHOST, PGPORT, PGUSER, PGPASSWORD).
#   PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="fatfit_test_$$"
psql -d postgres -qc "create database $DB" >/dev/null
trap 'psql -d postgres -qc "drop database if exists $DB" >/dev/null' EXIT
P=(psql -d "$DB" -v ON_ERROR_STOP=1 -q)
"${P[@]}" -f tests/_supabase_stub.sql >/dev/null 2>&1
for f in migrations/*.sql; do "${P[@]}" -f "$f" >/dev/null; done
"${P[@]}" -f tests/integrity.sql 2>&1 | grep -E "ok - |FAIL|ERROR|PASSED" | sed 's/^.*NOTICE:  //'
