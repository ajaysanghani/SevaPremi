#!/usr/bin/env bash
# Dispatch the "DB deploy" GitHub Actions workflow without the gh CLI.
#
# Why this exists: the Claude GitHub App carries no Actions permission, so
# Claude Code sessions (and anyone without gh installed) cannot trigger
# workflow_dispatch through the App. A repo-scoped fine-grained PAT with
# "Actions: Read and write" can — create one at
# https://github.com/settings/personal-access-tokens/new (resource: only
# ajaysanghani/sevapremi) and expose it as GH_DISPATCH_TOKEN (for Claude Code
# cloud sessions: environment settings -> environment variables).
#
# The supabase-live Environment reviewer gate is unaffected — a live dispatch
# still pauses for human approval in the Actions UI.
#
# Usage:
#   GH_DISPATCH_TOKEN=github_pat_... scripts/dispatch-db-deploy.sh test
#   GH_DISPATCH_TOKEN=github_pat_... scripts/dispatch-db-deploy.sh live
set -euo pipefail

REPO="ajaysanghani/sevapremi"
WORKFLOW="db-deploy.yml"
TARGET="${1:-test}"

if [[ "$TARGET" != "test" && "$TARGET" != "live" ]]; then
  echo "usage: $0 [test|live]" >&2
  exit 1
fi
: "${GH_DISPATCH_TOKEN:?Set GH_DISPATCH_TOKEN — fine-grained PAT with Actions read/write on $REPO}"

curl -fsS -X POST \
  -H "Authorization: Bearer $GH_DISPATCH_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$REPO/actions/workflows/$WORKFLOW/dispatches" \
  -d "{\"ref\":\"main\",\"inputs\":{\"env\":\"$TARGET\"}}"

echo "Dispatched $WORKFLOW env=$TARGET."
echo "Watch: https://github.com/$REPO/actions/workflows/$WORKFLOW"
if [[ "$TARGET" == "live" ]]; then
  echo "Live pauses at the supabase-live gate — approve it in the Actions UI."
fi
