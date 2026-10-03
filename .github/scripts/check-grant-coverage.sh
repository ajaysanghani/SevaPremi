#!/usr/bin/env bash
# Checks that every table/view that exists in the FINAL migration state has at
# least one GRANT to anon/authenticated issued AFTER its last DROP. Catches the
# recurring failure class where DROP + CREATE silently loses grants and public
# queries 403 after the ISR cache clears (incidents: solution_details,
# c8 circles, db-audit 12 Jun 2026).
#
# Rules of the model:
#   - Migrations apply in filename order.
#   - DROP TABLE/VIEW voids any earlier grant on that object.
#   - CREATE OR REPLACE VIEW preserves grants, so only DROPs void them.
#   - An object is "live" if its last CREATE comes after its last DROP.
#   - Service-role-only objects (never meant for PostgREST) go in ALLOWLIST.

set -euo pipefail

MIGRATIONS_DIR="supabase/migrations"

if [ ! -d "$MIGRATIONS_DIR" ]; then
  echo "No migrations directory found at $MIGRATIONS_DIR — skipping grant check."
  exit 0
fi

# Objects intentionally without anon/authenticated grants (service-role or
# trigger/function access only). Adding here requires a one-line justification.
ALLOWLIST="
seed_runs
rate_limit_counters
rate_limit_policies
editorial_inbox
embeddings
webhook_events
problem_stakeholders
"
# seed_runs            — seed manifest bookkeeping, service-role only
# rate_limit_counters  — written by SECURITY DEFINER helpers only
# rate_limit_policies  — service-role-only policies (rate_limit_policies_svc_all)
# editorial_inbox      — service-role-only policies (editorial_inbox_svc_all)
# embeddings           — service-role-only policies (embeddings_svc_all)
# webhook_events       — Razorpay webhook ingest, service-role only
# problem_stakeholders — dead P1 leftover: RLS enabled, zero policies; drop pending

events=$(
  for f in $(ls "$MIGRATIONS_DIR"/*.sql | sort); do
    idx=$(basename "$f")
    # Strip line comments, lowercase, then emit "idx action object" tuples.
    sed 's/--.*$//' "$f" | tr '[:upper:]' '[:lower:]' | tr '\n' ' ' | tr ';' '\n' \
    | while IFS= read -r stmt; do
        case "$stmt" in
          *"create table"*)
            obj=$(echo "$stmt" | sed -E 's/.*create table( if not exists)?[[:space:]]+//; s/[[:space:](].*//')
            echo "$idx create $obj"
            ;;
          *"create materialized view"*|*"create view"*|*"create or replace view"*)
            obj=$(echo "$stmt" | sed -E 's/.*create (materialized )?(or replace )?view[[:space:]]+//; s/[[:space:](].*//')
            echo "$idx create $obj"
            ;;
          *"drop table"*|*"drop view"*|*"drop materialized view"*)
            echo "$stmt" | sed -E 's/.*drop (materialized )?(table|view)( if exists)?[[:space:]]+//; s/ cascade//; s/[[:space:]]//g' \
              | tr ',' '\n' | sed '/^$/d' | sed "s/^/$idx drop /"
            ;;
          *grant*" on "*)
            echo "$stmt" | sed -E 's/.*grant[[:space:]].* on (table )?//; s/[[:space:]]+to[[:space:]].*//; s/[[:space:]]//g' \
              | tr ',' '\n' | sed '/^$/d' | sed "s/^/$idx grant /"
            ;;
        esac
      done
  done | sed 's/public\.//; s/"//g' | grep -E '^[^ ]+ (create|drop|grant) [a-z_0-9]+$'
)

result=$(echo "$events" | awk '
  $2 == "create" { if ($1 > lastcreate[$3]) lastcreate[$3] = $1 }
  $2 == "drop"   { if ($1 > lastdrop[$3])   lastdrop[$3]   = $1 }
  $2 == "grant"  { if ($1 > lastgrant[$3])  lastgrant[$3]  = $1 }
  END {
    for (obj in lastcreate) {
      if (lastdrop[obj] != "" && lastdrop[obj] > lastcreate[obj]) continue  # dropped for good
      if (lastgrant[obj] == "" || (lastdrop[obj] != "" && lastgrant[obj] < lastdrop[obj]))
        print obj, lastcreate[obj]
    }
  }' | sort
)

# Apply allowlist
missing=""
total=$(echo "$events" | awk '$2 == "create" { seen[$3] } END { print length(seen) }')
while IFS= read -r line; do
  [ -z "$line" ] && continue
  obj=${line%% *}
  # Partition children: API access goes through the granted parent table.
  case "$obj" in *_20[0-9][0-9]_[0-9][0-9]) continue ;; esac
  if echo "$ALLOWLIST" | grep -qx "$obj"; then continue; fi
  missing="$missing\n  - $line"
done <<< "$result"

if [ -n "$missing" ]; then
  echo "❌ Grant coverage failure — these tables/views have no effective GRANT to anon/authenticated:"
  echo -e "$missing"
  echo ""
  echo "(format: <object> <migration that last created it>)"
  echo "DROP + CREATE loses grants. Re-issue them in the same migration:"
  echo "  grant select on public.<object> to anon, authenticated;  -- adjust roles to the RLS intent"
  echo "If the object is genuinely service-role-only, add it to ALLOWLIST in $0 with a justification."
  exit 1
fi

echo "✅ Grant coverage OK — all granted objects accounted for ($total tables/views scanned)."
