Scan docs/ for any .md files not listed in docs/INDEX.md and add entries for each missing one.

$ARGUMENTS

Steps:

1. Run the check to find missing entries:

   ```bash
   bash .github/scripts/check-docs-index.sh
   ```

   If it reports nothing missing, confirm and stop.

2. For each missing file, read it to understand its purpose (first 60 lines is enough).

3. Determine which section of docs/INDEX.md it belongs to:
   - **System Design & Architecture** — schema, data model, system diagrams, technical decisions
   - **User Experience & Journeys** — personas, flows, onboarding, help system
   - **Operations & Deployment** — runbook, deploys, seeds, rollback
   - **Decision-Making & Planning** — ADRs, pending decisions, roadmap, backlog

4. Read docs/INDEX.md and add a row to the correct table following the exact format already used:

   ```
   | [filename.md](filename.md) | One sentence purpose | Key topics, comma-separated |
   ```

   - The Purpose column: one sentence, present tense, answers "what will I learn from this?"
   - The Key Topics column: 3–6 comma-separated nouns/phrases, most important first

5. Also add the file to the Navigation Shortcuts tree at the bottom of INDEX.md if it's a top-level doc.

6. Run the check again to confirm it passes:

   ```bash
   bash .github/scripts/check-docs-index.sh
   ```

7. Show me a diff of what you added and ask for confirmation before committing.

Important constraints:

- Do NOT rewrite existing entries — only add new rows
- Do NOT change section headings or the audience guide
- Keep the same table column widths (pad with spaces if needed)
- If the new doc is an ADR (docs/adr/NNN-\*.md), add it to the Decision-Making table with format: `[adr/NNN-title.md](adr/NNN-title.md)`
