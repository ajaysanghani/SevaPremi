/**
 * Migration safety classifier.
 *
 * Classifies each migration file as "safe" or "destructive" by matching
 * SQL patterns against a comment-stripped, lower-cased view of the file.
 *
 * Used by .github/workflows/db-deploy.yml to decide whether the Live
 * deploy should be auto-dispatched (safe) or require a manual
 * workflow_dispatch (destructive). The required-reviewer gate on the
 * supabase-live GitHub Environment is preserved either way — this
 * script only controls the *trigger*, never the *approval*.
 *
 * CLI:
 *   pnpm --filter @sevapremi/db migration-safety [files...]
 *
 *   - No args  → scan all supabase/migrations/*.sql
 *   - Files    → scan the listed files only (CI passes the push diff)
 *
 * GitHub Actions integration:
 *   - If $GITHUB_OUTPUT is set, writes:
 *       requires_human_gate=true | false
 *       destructive_files=<comma-separated list>
 *   - If $GITHUB_STEP_SUMMARY is set, writes a markdown summary.
 *   - Always exits 0. Classification is informational, never blocking.
 *
 * Design note: the catalog is conservative. False positives (gating
 * something that didn't need gating) are cheap — you click approve
 * anyway. False negatives (auto-dispatching destructive ops) are the
 * only real risk; the patterns are written to catch them.
 */

import { readFileSync, readdirSync, appendFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve relative to this script file so the linter works regardless
// of where it's invoked from (repo root, packages/db, CI working dir).
// Script lives at <repo>/packages/db/scripts/check-migration-safety.ts.
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..', '..', '..');
export const DEFAULT_MIGRATIONS_DIR = join(REPO_ROOT, 'supabase', 'migrations');

export type Verdict = 'safe' | 'destructive';

export interface PatternMatch {
  pattern: string;
  description: string;
  line: number;
  snippet: string;
}

export interface FileClassification {
  file: string;
  verdict: Verdict;
  matches: PatternMatch[];
}

export interface SetClassification {
  files: FileClassification[];
  requiresHumanGate: boolean;
  destructiveFiles: string[];
  safeFiles: string[];
  summaryMd: string;
}

interface PatternDef {
  /** Stable identifier used in CI logs. */
  id: string;
  /** Human-readable description for PR comments and step summaries. */
  description: string;
  /** Regex applied to comment-stripped, lowercased SQL. */
  regex: RegExp;
}

// The catalog. Add new patterns conservatively — when in doubt, mark
// destructive. The cost of an unneeded human click is much lower than
// the cost of an auto-deployed data loss.
//
// Note on idempotent re-creation: `DROP <metadata-object> IF EXISTS`
// is the standard idempotent recreation pattern (`DROP TRIGGER IF
// EXISTS foo ON bar; CREATE TRIGGER foo ...`). It does NOT lose user
// data. We allow it for metadata-only objects: policy, trigger,
// constraint, index, view, function, type, sequence, materialized
// view. `DROP TABLE` and `DROP COLUMN` stay destructive even with
// IF EXISTS because those DO lose data when the object existed.
const DESTRUCTIVE_PATTERNS: PatternDef[] = [
  {
    id: 'drop-data-object',
    description: 'DROP TABLE or DROP COLUMN (data loss)',
    regex: /\bdrop\s+(table|column)\b/i,
  },
  {
    id: 'drop-metadata-object',
    description:
      'DROP of a metadata object without IF EXISTS (index, view, trigger, policy, function, type, constraint, extension, schema, sequence, materialized view)',
    regex:
      /\bdrop\s+(index|view|trigger|policy|function|type|constraint|extension|schema|sequence|materialized\s+view)\b(?!\s+if\s+exists)/i,
  },
  {
    id: 'alter-table-drop',
    description: 'ALTER TABLE … DROP … (data or constraint loss)',
    // Only match when not followed by "constraint ... if exists" — that's
    // the idempotent recreation pattern.
    regex: /\balter\s+table\s+\S+\s+drop\s+(?!constraint\s+if\s+exists)/i,
  },
  {
    id: 'alter-column-type',
    description: 'ALTER COLUMN … TYPE … (full table rewrite, possible data loss)',
    regex: /\balter\s+(table\s+\S+\s+)?alter\s+column\s+\S+\s+type\b/i,
  },
  {
    id: 'alter-column-set-not-null',
    description: 'ALTER COLUMN … SET NOT NULL (full scan; fails if any null exists)',
    regex: /\balter\s+(table\s+\S+\s+)?alter\s+column\s+\S+\s+set\s+not\s+null\b/i,
  },
  {
    id: 'rename',
    description: 'RENAME of a table, column, or constraint',
    regex: /\brename\s+(to|column|constraint)\b/i,
  },
  {
    id: 'truncate',
    description: 'TRUNCATE',
    regex: /\btruncate\b/i,
  },
  {
    id: 'delete',
    description: 'top-level DELETE FROM',
    regex: /^[ \t]*delete\s+from\b/im,
  },
  {
    id: 'update',
    description: 'top-level UPDATE … SET (backfill)',
    regex: /^[ \t]*update\s+[a-z0-9_.]+\s+set\b/im,
  },
  {
    id: 'alter-policy',
    description: 'ALTER POLICY (RLS weakening risk)',
    regex: /\balter\s+policy\b/i,
  },
  {
    id: 'revoke',
    description: 'REVOKE (access removal)',
    regex: /\brevoke\b/i,
  },
  {
    id: 'alter-role',
    description: 'ALTER ROLE (privilege change)',
    regex: /\balter\s+role\b/i,
  },
];

/**
 * Strip SQL comments — both single-line (dash-dash) and slash-star
 * block forms.
 *
 * We intentionally do this BEFORE matching so that a migration that
 * documents "we used to DROP this column" in a comment is not flagged.
 *
 * Returned string preserves line breaks so match positions still map
 * to original line numbers.
 */
export function stripComments(sql: string): string {
  // Block comments: replace with whitespace of the same length to
  // preserve line offsets.
  let out = sql.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  // Single-line comments: strip from -- to end of line, but keep the \n.
  out = out.replace(/--[^\n]*/g, '');
  return out;
}

/**
 * Strip the *contents* of dollar-quoted string literals
 * (CREATE FUNCTION bodies, DO blocks, etc.) while preserving the
 * delimiters and line offsets.
 *
 * A function body that contains `UPDATE foo SET ...` is NOT a
 * top-level migration statement — Postgres treats it as an opaque
 * string until the function is invoked. So we don't classify based
 * on what's inside it.
 *
 * Supports both unnamed (dollar-dollar) and named (dollar-tag-dollar)
 * quotes, e.g. dollar-body-dollar, the standard postgres idiom.
 */
export function stripDollarQuoted(sql: string): string {
  // Match opening tag, lazy body, matching closing tag. Use the same
  // captured tag in the closing position to handle nested differing
  // tags correctly.
  return sql.replace(/\$([A-Za-z_][A-Za-z0-9_]*)?\$([\s\S]*?)\$\1\$/g, (_match, tag, body) => {
    const open = `$${tag ?? ''}$`;
    const close = `$${tag ?? ''}$`;
    // Replace body with whitespace of same length so line numbers stay
    // aligned. Keep newlines intact.
    const erased = body.replace(/[^\n]/g, ' ');
    return open + erased + close;
  });
}

/**
 * Classify one migration file's SQL.
 *
 * `file` is the display path used in reports — the caller is responsible
 * for passing whatever is meaningful (basename, full path, etc.).
 */
export function classifyMigration(sql: string, file: string): FileClassification {
  // Strip comments first, then dollar-quoted string bodies. Function
  // bodies are opaque to migration-time semantics — `UPDATE foo SET …`
  // inside `$$ … $$` is not a backfill, it's a literal stored in
  // pg_proc and executed only when the function is called.
  const stripped = stripDollarQuoted(stripComments(sql));
  const matches: PatternMatch[] = [];

  for (const pat of DESTRUCTIVE_PATTERNS) {
    const re = new RegExp(
      pat.regex.source,
      pat.regex.flags.includes('g') ? pat.regex.flags : pat.regex.flags + 'g',
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(stripped)) !== null) {
      const upTo = stripped.slice(0, m.index);
      const line = upTo.split('\n').length;
      const snippet = m[0].replace(/\s+/g, ' ').trim();
      matches.push({
        pattern: pat.id,
        description: pat.description,
        line,
        snippet,
      });
      if (m.index === re.lastIndex) re.lastIndex++;
    }
  }

  return {
    file,
    verdict: matches.length > 0 ? 'destructive' : 'safe',
    matches,
  };
}

/**
 * Classify a set of files. Aggregate verdict: any destructive file in
 * the set → requiresHumanGate=true.
 */
export function classifyMigrationSet(
  files: Array<{ path: string; sql: string }>,
): SetClassification {
  const fileResults = files.map((f) => classifyMigration(f.sql, f.path));
  const destructiveFiles = fileResults
    .filter((f) => f.verdict === 'destructive')
    .map((f) => f.file);
  const safeFiles = fileResults.filter((f) => f.verdict === 'safe').map((f) => f.file);
  const requiresHumanGate = destructiveFiles.length > 0;

  return {
    files: fileResults,
    requiresHumanGate,
    destructiveFiles,
    safeFiles,
    summaryMd: buildSummaryMd({ fileResults, requiresHumanGate, destructiveFiles, safeFiles }),
  };
}

function buildSummaryMd(args: {
  fileResults: FileClassification[];
  requiresHumanGate: boolean;
  destructiveFiles: string[];
  safeFiles: string[];
}): string {
  const { fileResults, requiresHumanGate, destructiveFiles, safeFiles } = args;

  if (fileResults.length === 0) {
    return '## Migration safety\n\nNo migration files changed.\n';
  }

  const lines: string[] = [];
  lines.push('## Migration safety');
  lines.push('');
  if (requiresHumanGate) {
    lines.push('**Verdict: ⚠️ destructive — manual `workflow_dispatch` required.**');
    lines.push('');
    lines.push(
      'The auto-dispatch will be skipped. After merge, navigate to **Actions → DB deploy → Run workflow** and pick `env=live` manually.',
    );
  } else {
    lines.push('**Verdict: ✅ all safe — Live deploy will be auto-dispatched after Test passes.**');
    lines.push('');
    lines.push(
      'The dispatch fires automatically; the `supabase-live` Environment still requires your approval before the migration runs.',
    );
  }
  lines.push('');

  if (destructiveFiles.length > 0) {
    lines.push(`### Destructive files (${destructiveFiles.length})`);
    lines.push('');
    for (const f of fileResults.filter((r) => r.verdict === 'destructive')) {
      lines.push(`- \`${f.file}\``);
      for (const m of f.matches.slice(0, 5)) {
        lines.push(`  - line ${m.line}: **${m.pattern}** — \`${m.snippet}\``);
      }
      if (f.matches.length > 5) {
        lines.push(`  - … and ${f.matches.length - 5} more`);
      }
    }
    lines.push('');
  }

  if (safeFiles.length > 0) {
    lines.push(`### Safe files (${safeFiles.length})`);
    lines.push('');
    for (const f of safeFiles) {
      lines.push(`- \`${f}\``);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('See [docs/db-gate-model.md](../blob/main/docs/db-gate-model.md) for the catalog.');
  return lines.join('\n');
}

// ----------------------------------------------------------------------
// CLI entrypoint
// ----------------------------------------------------------------------

function loadFiles(args: string[]): Array<{ path: string; sql: string }> {
  if (args.length === 0) {
    const dir = DEFAULT_MIGRATIONS_DIR;
    if (!existsSync(dir)) {
      return [];
    }
    const names = readdirSync(dir)
      .filter((n) => n.endsWith('.sql'))
      .sort();
    return names.map((n) => ({
      path: join(dir, n),
      sql: readFileSync(join(dir, n), 'utf8'),
    }));
  }
  // Resolve each arg against REPO_ROOT so the script is cwd-agnostic.
  // `pnpm --filter @sevapremi/db migration-safety <relpath>` sets cwd to
  // packages/db; CI passes paths relative to the repo root. Absolute
  // paths are preserved by path.resolve's semantics.
  return args
    .map((a) => resolve(REPO_ROOT, a))
    .filter((a) => a.endsWith('.sql') && existsSync(a))
    .map((a) => ({ path: a, sql: readFileSync(a, 'utf8') }));
}

function emitGithubOutputs(result: SetClassification): void {
  const out = process.env.GITHUB_OUTPUT;
  if (out) {
    appendFileSync(
      out,
      `requires_human_gate=${result.requiresHumanGate}\n` +
        `destructive_files=${result.destructiveFiles.map((f) => basename(f)).join(',')}\n` +
        `safe_files=${result.safeFiles.map((f) => basename(f)).join(',')}\n`,
    );
  }
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) {
    appendFileSync(summary, result.summaryMd + '\n');
  }
  // Optional standalone markdown dump (used by the PR-comment workflow
  // so it can read the same summary even across step boundaries).
  const mdOut = process.env.MIGRATION_SAFETY_MD_PATH;
  if (mdOut) {
    writeFileSync(mdOut, result.summaryMd + '\n');
  }
}

function main(argv: string[]): void {
  const files = loadFiles(argv);
  const result = classifyMigrationSet(files);

  // Console output — useful for local debug AND captured in CI logs.
  if (files.length === 0) {
    console.log('No migration files to classify.');
  } else {
    console.log(`Classified ${files.length} migration file(s):`);
    for (const f of result.files) {
      const icon = f.verdict === 'safe' ? '✅' : '⚠️';
      console.log(`  ${icon} ${f.verdict.padEnd(11)}  ${f.file}`);
      for (const m of f.matches) {
        console.log(`         line ${m.line}  ${m.pattern}  →  ${m.snippet}`);
      }
    }
    console.log('');
    console.log(`Aggregate: requires_human_gate=${result.requiresHumanGate}`);
  }

  emitGithubOutputs(result);

  // Always exit 0 — classification never blocks. The workflow uses
  // requires_human_gate to choose the path.
  process.exit(0);
}

// Run only when invoked directly (not when imported by the test file).
// Use fileURLToPath so the path comparison works on Windows too.
const invokedDirectly =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  main(process.argv.slice(2));
}
