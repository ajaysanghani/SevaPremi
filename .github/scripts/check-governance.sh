#!/usr/bin/env bash
# Governance checks on changed files only (avoids failing on pre-existing debt).
#
# Checks:
#   A. Every changed page.tsx exports `personas: Persona[]`
#   B. Every changed route segment has loading.tsx + error.tsx siblings
#   C. Changed TSX files using novel terms wrap them in <HelpAnchor>
#   D. Changed TSX files that render JSX content use useTranslations / getTranslations
#
# Usage: CHANGED_FILES="file1\nfile2" bash check-governance.sh
# Or:    BASE_SHA=<sha> bash check-governance.sh   (auto-detects changed files via git)

set -euo pipefail

FAILED=0

# ---------------------------------------------------------------------------
# Resolve changed files
# ---------------------------------------------------------------------------
if [ -n "${CHANGED_FILES:-}" ]; then
  FILES=$(echo -e "$CHANGED_FILES")
else
  BASE="${BASE_SHA:-origin/main}"
  FILES=$(git diff --name-only "$BASE"...HEAD 2>/dev/null || git diff --name-only HEAD~1 HEAD)
fi

TSX_FILES=$(echo "$FILES" | grep "\.tsx$" | grep "^apps/web" || true)
PAGE_FILES=$(echo "$FILES" | grep "page\.tsx$" | grep "^apps/web" || true)

if [ -z "$TSX_FILES" ]; then
  echo "No changed TSX files in apps/web — governance checks skipped."
  exit 0
fi

# ---------------------------------------------------------------------------
# A. Personas export on changed page.tsx files
# ---------------------------------------------------------------------------
NOVEL_TERMS=(
  "Mission Circle"
  "Solution Template"
  "Inspiration"
  "Verify"
  "Endorse"
  "Authority Badge"
  "Subproject"
  "Changeleader"
  "HelpAnchor"
)

MISSING_PERSONAS=""
while IFS= read -r F; do
  [ -z "$F" ] && continue
  [ ! -f "$F" ] && continue

  if ! grep -q "export.*personas" "$F"; then
    MISSING_PERSONAS="$MISSING_PERSONAS\n  $F"
    FAILED=1
  fi
done <<< "$PAGE_FILES"

if [ -n "$MISSING_PERSONAS" ]; then
  echo "❌ [A] Missing personas export on changed page.tsx files:"
  echo -e "$MISSING_PERSONAS"
  echo "  Add: export const personas: Persona[] = [...]"
  echo ""
fi

# ---------------------------------------------------------------------------
# B. loading.tsx + error.tsx siblings for changed page.tsx files
# ---------------------------------------------------------------------------
MISSING_LOADING=""
MISSING_ERROR=""

while IFS= read -r F; do
  [ -z "$F" ] && continue
  [ ! -f "$F" ] && continue

  DIR=$(dirname "$F")
  if [ ! -f "$DIR/loading.tsx" ]; then
    MISSING_LOADING="$MISSING_LOADING\n  $DIR/loading.tsx"
    FAILED=1
  fi
  if [ ! -f "$DIR/error.tsx" ]; then
    MISSING_ERROR="$MISSING_ERROR\n  $DIR/error.tsx"
    FAILED=1
  fi
done <<< "$PAGE_FILES"

if [ -n "$MISSING_LOADING" ]; then
  echo "❌ [B] Missing loading.tsx for changed route segments:"
  echo -e "$MISSING_LOADING"
  echo ""
fi
if [ -n "$MISSING_ERROR" ]; then
  echo "❌ [B] Missing error.tsx for changed route segments:"
  echo -e "$MISSING_ERROR"
  echo ""
fi

# ---------------------------------------------------------------------------
# C. Novel terms must be wrapped in <HelpAnchor>
# ---------------------------------------------------------------------------
NOVEL_TERMS_PATTERN="Mission Circle|Solution Template\|Authority Badge\|Subproject\|Changeleader\|Mission circle\|solution template"

MISSING_ANCHOR=""
while IFS= read -r F; do
  [ -z "$F" ] && continue
  [ ! -f "$F" ] && continue

  # Does the file contain a novel term in JSX text?
  HAS_TERM=$(grep -nE "$NOVEL_TERMS_PATTERN" "$F" | grep -v "HelpAnchor\|slug=\|//\|import\|type\|interface\|const\|=>" || true)

  if [ -n "$HAS_TERM" ]; then
    # Does the file use HelpAnchor?
    if ! grep -q "HelpAnchor" "$F"; then
      MISSING_ANCHOR="$MISSING_ANCHOR\n  $F (uses novel term without <HelpAnchor>)"
      FAILED=1
    fi
  fi
done <<< "$TSX_FILES"

if [ -n "$MISSING_ANCHOR" ]; then
  echo "❌ [C] Novel platform terms must be wrapped in <HelpAnchor> (CLAUDE.md hard rule #12):"
  echo -e "$MISSING_ANCHOR"
  echo ""
fi

# ---------------------------------------------------------------------------
# D. JSX files with visible text content — warn-only until i18n re-opens
# Softened to warning on 28 May 2026 per docs/i18n-postponed.md — revisit at Phase 4 or 1k MAU
# ---------------------------------------------------------------------------
I18N_MISSING=""
while IFS= read -r F; do
  [ -z "$F" ] && continue
  [ ! -f "$F" ] && continue

  # Look for JSX return with visible text (heuristic: >Word followed by< or "some text")
  HAS_JSX_TEXT=$(grep -nE '>[A-Z][a-z]{3,}' "$F" | grep -v "className\|data-\|aria-\|//\|{t(\|{useT\|HelpAnchor\|import\|export" || true)

  if [ -n "$HAS_JSX_TEXT" ]; then
    if ! grep -qE "useTranslations|getTranslations" "$F"; then
      I18N_MISSING="$I18N_MISSING\n  $F"
    fi
  fi
done <<< "$TSX_FILES"

if [ -n "$I18N_MISSING" ]; then
  echo "⚠️  [D] Files with JSX text content but no i18n import (warning — i18n frozen until Phase 4):"
  echo -e "$I18N_MISSING"
  echo "  English literals are OK for now per docs/i18n-postponed.md."
  echo ""
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
if [ "$FAILED" -eq 1 ]; then
  exit 1
fi

echo "✅ Governance OK — personas, loading/error.tsx, HelpAnchor, i18n all pass."
