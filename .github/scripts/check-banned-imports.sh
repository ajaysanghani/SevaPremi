#!/usr/bin/env bash
# Blocks direct Anthropic / LLM SDK imports outside packages/ai.
# CLAUDE.md hard rule: "All AI calls go through packages/ai. No direct SDK calls from apps/web."
#
# Banned outside packages/ai:
#   - @anthropic-ai/sdk
#   - anthropic
#   - openai  (we don't use it, but ban it in case someone adds it)
#   - @google/generative-ai
#   - @mistralai/mistralai

set -euo pipefail

FAILED=0
VIOLATIONS=""

BANNED_PATTERNS=(
  "from ['\"]@anthropic-ai/sdk"
  "from ['\"]anthropic['\"]"
  "require\(['\"]@anthropic-ai/sdk"
  "require\(['\"]anthropic['\"]"
  "from ['\"]openai['\"]"
  "require\(['\"]openai['\"]"
  "from ['\"]@google/generative-ai"
  "from ['\"]@mistralai/mistralai"
)

# Search everywhere EXCEPT packages/ai and node_modules
for PATTERN in "${BANNED_PATTERNS[@]}"; do
  HITS=$(grep -Ern --include="*.ts" --include="*.tsx" --include="*.js" \
    "$PATTERN" \
    --exclude-dir=node_modules \
    --exclude-dir=".next" \
    . \
    | grep -v "packages/ai/" \
    | grep -v "\.claude/" \
    || true)

  if [ -n "$HITS" ]; then
    VIOLATIONS="$VIOLATIONS\n$HITS"
    FAILED=1
  fi
done

if [ "$FAILED" -eq 1 ]; then
  echo "❌ Banned import violation — direct LLM SDK imports outside packages/ai:"
  echo -e "$VIOLATIONS"
  echo ""
  echo "All AI calls must go through packages/ai (CLAUDE.md hard rule)."
  exit 1
fi

echo "✅ Banned imports OK — no direct LLM SDK imports outside packages/ai."
