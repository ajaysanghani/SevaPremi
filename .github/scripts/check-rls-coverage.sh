#!/usr/bin/env bash
# Checks that every CREATE TABLE in supabase/migrations/ has a matching
# ENABLE ROW LEVEL SECURITY statement somewhere in the migration set.
# Exits non-zero and lists violations if any table is uncovered.

set -euo pipefail

MIGRATIONS_DIR="supabase/migrations"
FAILED=0

if [ ! -d "$MIGRATIONS_DIR" ]; then
  echo "No migrations directory found at $MIGRATIONS_DIR — skipping RLS check."
  exit 0
fi

# Collect all table names from CREATE TABLE statements.
# Handles: CREATE TABLE table_name, CREATE TABLE "table_name", CREATE TABLE IF NOT EXISTS …
TABLES=$(grep -rhi "CREATE TABLE" "$MIGRATIONS_DIR" --include="*.sql" \
  | sed 's/--.*$//' \
  | grep -i "CREATE TABLE" \
  | sed 's/.*CREATE TABLE[[:space:]]\+\(IF NOT EXISTS[[:space:]]\+\)\?//I' \
  | sed 's/[[:space:]].*//' \
  | tr -d '"' \
  | grep -v '^$' \
  | sort -u \
  || true)

if [ -z "$TABLES" ]; then
  echo "No CREATE TABLE found in migrations — nothing to check."
  exit 0
fi

# Collect all tables that have ENABLE ROW LEVEL SECURITY
RLS_TABLES=$(grep -rhi "ENABLE ROW LEVEL SECURITY" "$MIGRATIONS_DIR" --include="*.sql" \
  | sed 's/.*ALTER TABLE[[:space:]]*//I' \
  | sed 's/[[:space:]].*//' \
  | tr -d '"' \
  | sort -u \
  || true)

MISSING=""
while IFS= read -r TABLE; do
  # Skip Supabase internal / extension tables
  case "$TABLE" in
    pg_*|information_schema*|auth.*|storage.*|realtime.*|extensions.*) continue ;;
  esac

  if ! echo "$RLS_TABLES" | grep -qx "$TABLE"; then
    MISSING="$MISSING\n  - $TABLE"
    FAILED=1
  fi
done <<< "$TABLES"

if [ "$FAILED" -eq 1 ]; then
  echo "❌ RLS coverage failure — these tables have no ENABLE ROW LEVEL SECURITY:"
  echo -e "$MISSING"
  echo ""
  echo "Every table must ship with RLS enabled (CLAUDE.md hard rule #1)."
  echo "Add: ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;"
  echo "And at least one CREATE POLICY in the same migration."
  exit 1
fi

echo "✅ RLS coverage OK — all $(echo "$TABLES" | grep -c .) tables have RLS enabled."
