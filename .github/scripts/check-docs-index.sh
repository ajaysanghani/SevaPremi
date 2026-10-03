#!/usr/bin/env bash
# Checks that every .md file in docs/ (excluding INDEX.md itself and subdirs
# adr/, backlog/, release/) is listed in docs/INDEX.md.
#
# Exits non-zero and names missing entries so the author knows exactly what to add.
# Runs only when docs/ files changed in this PR.

set -euo pipefail

INDEX="docs/INDEX.md"
DOCS_DIR="docs"
FAILED=0
MISSING=""

if [ ! -f "$INDEX" ]; then
  echo "❌ docs/INDEX.md does not exist. Create it before adding docs."
  exit 1
fi

# Scan top-level .md files in docs/ (skip INDEX.md itself)
DOCS=$(find "$DOCS_DIR" -maxdepth 1 -name "*.md" ! -name "INDEX.md" | sort)

for DOC in $DOCS; do
  BASENAME=$(basename "$DOC")
  # Check if the filename is referenced anywhere in INDEX.md
  if ! grep -qF "$BASENAME" "$INDEX"; then
    MISSING="$MISSING\n  $DOC"
    FAILED=1
  fi
done

# Also scan docs/adr/, docs/backlog/, docs/release/ at one level
for SUBDIR in adr backlog release; do
  if [ -d "$DOCS_DIR/$SUBDIR" ]; then
    SUBDOCS=$(find "$DOCS_DIR/$SUBDIR" -maxdepth 1 -name "*.md" | sort)
    for DOC in $SUBDOCS; do
      BASENAME=$(basename "$DOC")
      RELPATH="$SUBDIR/$BASENAME"
      if ! grep -qF "$RELPATH" "$INDEX" && ! grep -qF "$BASENAME" "$INDEX"; then
        MISSING="$MISSING\n  $DOC"
        FAILED=1
      fi
    done
  fi
done

if [ "$FAILED" -eq 1 ]; then
  echo "❌ docs/INDEX.md is out of date — these files are not listed:"
  echo -e "$MISSING"
  echo ""
  echo "Fix: run /update-docs-index in Claude Code to add the missing entries,"
  echo "or manually add a row to the appropriate table in docs/INDEX.md."
  exit 1
fi

echo "✅ docs/INDEX.md is current — all docs/ files are listed."
