import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  classifyMigration,
  classifyMigrationSet,
  stripComments,
  DEFAULT_MIGRATIONS_DIR,
} from './check-migration-safety';

describe('stripComments', () => {
  it('strips single-line -- comments', () => {
    const sql = `select 1;\n-- DROP TABLE foo;\nselect 2;`;
    expect(stripComments(sql)).not.toMatch(/drop/i);
  });

  it('strips /* block */ comments', () => {
    const sql = `select 1; /* DROP TABLE foo; */ select 2;`;
    expect(stripComments(sql).toLowerCase()).not.toMatch(/drop/);
  });

  it('preserves line offsets after stripping block comments', () => {
    const sql = `line1\n/* a\nb\nc */\nDROP TABLE x;`;
    const stripped = stripComments(sql);
    // 'DROP TABLE x;' should still be on line 5 (1-indexed).
    const lines = stripped.split('\n');
    expect(lines[4]).toMatch(/DROP TABLE x/);
  });
});

describe('classifyMigration — safe patterns', () => {
  it('CREATE TABLE is safe', () => {
    const sql = `CREATE TABLE foo (id uuid primary key, name text);`;
    expect(classifyMigration(sql, 'safe-1.sql').verdict).toBe('safe');
  });

  it('CREATE INDEX CONCURRENTLY is safe', () => {
    const sql = `CREATE INDEX CONCURRENTLY idx_foo_name ON foo(name);`;
    expect(classifyMigration(sql, 'safe-2.sql').verdict).toBe('safe');
  });

  it('CREATE POLICY is safe', () => {
    const sql = `CREATE POLICY foo_select ON foo FOR SELECT USING (true);`;
    expect(classifyMigration(sql, 'safe-3.sql').verdict).toBe('safe');
  });

  it('ALTER TABLE … ADD COLUMN nullable is safe', () => {
    const sql = `ALTER TABLE foo ADD COLUMN extra_col text;`;
    expect(classifyMigration(sql, 'safe-4.sql').verdict).toBe('safe');
  });

  it('idempotent seed INSERT … ON CONFLICT is safe', () => {
    const sql = `INSERT INTO foo (id, name) VALUES ('x', 'y') ON CONFLICT (id) DO NOTHING;`;
    expect(classifyMigration(sql, 'safe-5.sql').verdict).toBe('safe');
  });

  it('CREATE OR REPLACE FUNCTION is safe', () => {
    const sql = `CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ BEGIN RETURN; END $$ LANGUAGE plpgsql;`;
    expect(classifyMigration(sql, 'safe-6.sql').verdict).toBe('safe');
  });

  it('COMMENT ON is safe', () => {
    const sql = `COMMENT ON TABLE foo IS 'a table';`;
    expect(classifyMigration(sql, 'safe-7.sql').verdict).toBe('safe');
  });

  it('CREATE EXTENSION IF NOT EXISTS is safe', () => {
    const sql = `CREATE EXTENSION IF NOT EXISTS pgcrypto;`;
    expect(classifyMigration(sql, 'safe-8.sql').verdict).toBe('safe');
  });
});

describe('classifyMigration — destructive patterns', () => {
  it('DROP TABLE is destructive', () => {
    const sql = `DROP TABLE foo;`;
    const r = classifyMigration(sql, 'drop.sql');
    expect(r.verdict).toBe('destructive');
    expect(r.matches.some((m) => m.pattern === 'drop-data-object')).toBe(true);
  });

  it('DROP TABLE IF EXISTS is still destructive (data loss risk)', () => {
    const sql = `DROP TABLE IF EXISTS foo;`;
    expect(classifyMigration(sql, 'drop-if.sql').verdict).toBe('destructive');
  });

  it('DROP POLICY IF EXISTS is safe (idempotent recreation)', () => {
    const sql = `DROP POLICY IF EXISTS foo_pol ON foo;\nCREATE POLICY foo_pol ON foo FOR SELECT USING (true);`;
    expect(classifyMigration(sql, 'idempotent-policy.sql').verdict).toBe('safe');
  });

  it('DROP TRIGGER IF EXISTS is safe (idempotent recreation)', () => {
    const sql = `DROP TRIGGER IF EXISTS foo_t ON foo;\nCREATE TRIGGER foo_t BEFORE INSERT ON foo FOR EACH ROW EXECUTE FUNCTION noop();`;
    expect(classifyMigration(sql, 'idempotent-trigger.sql').verdict).toBe('safe');
  });

  it('ALTER TABLE … DROP CONSTRAINT IF EXISTS is safe (idempotent)', () => {
    const sql = `ALTER TABLE foo DROP CONSTRAINT IF EXISTS foo_check, ADD CONSTRAINT foo_check CHECK (true);`;
    expect(classifyMigration(sql, 'idempotent-constraint.sql').verdict).toBe('safe');
  });

  it('UPDATE inside a $$ function body $$ is safe (not a top-level statement)', () => {
    const sql = `CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$\nBEGIN\n  UPDATE bar SET status = 'x' WHERE id = 1;\nEND;\n$$ LANGUAGE plpgsql;`;
    expect(classifyMigration(sql, 'fn-body.sql').verdict).toBe('safe');
  });

  it('UPDATE inside a named dollar-quote $body$ ... $body$ is safe', () => {
    const sql = `CREATE OR REPLACE FUNCTION foo() RETURNS void AS $body$\nBEGIN\n  UPDATE bar SET status = 'x';\nEND;\n$body$ LANGUAGE plpgsql;`;
    expect(classifyMigration(sql, 'named-fn.sql').verdict).toBe('safe');
  });

  it('top-level UPDATE (outside any function body) is still destructive', () => {
    const sql = `UPDATE bar SET status = 'x' WHERE id = 1;`;
    expect(classifyMigration(sql, 'top-update.sql').verdict).toBe('destructive');
  });

  it('DROP COLUMN is destructive', () => {
    const sql = `ALTER TABLE foo DROP COLUMN bar;`;
    const r = classifyMigration(sql, 'drop-col.sql');
    expect(r.verdict).toBe('destructive');
  });

  it('ALTER COLUMN TYPE is destructive', () => {
    const sql = `ALTER TABLE foo ALTER COLUMN bar TYPE bigint;`;
    expect(classifyMigration(sql, 'alter-type.sql').verdict).toBe('destructive');
  });

  it('ALTER COLUMN SET NOT NULL is destructive', () => {
    const sql = `ALTER TABLE foo ALTER COLUMN bar SET NOT NULL;`;
    expect(classifyMigration(sql, 'alter-nn.sql').verdict).toBe('destructive');
  });

  it('RENAME TO is destructive', () => {
    const sql = `ALTER TABLE foo RENAME TO bar;`;
    const r = classifyMigration(sql, 'rename.sql');
    expect(r.verdict).toBe('destructive');
    expect(r.matches.some((m) => m.pattern === 'rename')).toBe(true);
  });

  it('RENAME COLUMN is destructive', () => {
    const sql = `ALTER TABLE foo RENAME COLUMN a TO b;`;
    expect(classifyMigration(sql, 'rename-col.sql').verdict).toBe('destructive');
  });

  it('TRUNCATE is destructive', () => {
    const sql = `TRUNCATE foo;`;
    expect(classifyMigration(sql, 'trunc.sql').verdict).toBe('destructive');
  });

  it('top-level DELETE FROM is destructive', () => {
    const sql = `DELETE FROM foo WHERE id = 'x';`;
    expect(classifyMigration(sql, 'delete.sql').verdict).toBe('destructive');
  });

  it('top-level UPDATE … SET is destructive (backfill)', () => {
    const sql = `UPDATE foo SET name = 'new' WHERE id = 'x';`;
    expect(classifyMigration(sql, 'update.sql').verdict).toBe('destructive');
  });

  it('ALTER POLICY is destructive', () => {
    const sql = `ALTER POLICY foo_pol ON foo USING (true);`;
    expect(classifyMigration(sql, 'alter-policy.sql').verdict).toBe('destructive');
  });

  it('REVOKE is destructive', () => {
    const sql = `REVOKE SELECT ON foo FROM public;`;
    expect(classifyMigration(sql, 'revoke.sql').verdict).toBe('destructive');
  });

  it('ALTER ROLE is destructive', () => {
    const sql = `ALTER ROLE editor SET search_path TO public;`;
    expect(classifyMigration(sql, 'alter-role.sql').verdict).toBe('destructive');
  });

  it('DROP INDEX is destructive', () => {
    const sql = `DROP INDEX foo_idx;`;
    expect(classifyMigration(sql, 'drop-idx.sql').verdict).toBe('destructive');
  });

  it('DROP POLICY is destructive', () => {
    const sql = `DROP POLICY foo_pol ON foo;`;
    expect(classifyMigration(sql, 'drop-pol.sql').verdict).toBe('destructive');
  });
});

describe('classifyMigration — comment handling', () => {
  it('does NOT flag patterns inside single-line comments', () => {
    const sql = `
      -- We used to DROP TABLE foo here.
      CREATE TABLE foo (id uuid);
    `;
    expect(classifyMigration(sql, 'comment-1.sql').verdict).toBe('safe');
  });

  it('does NOT flag patterns inside block comments', () => {
    const sql = `
      /* Migration plan:
         step 1: DROP COLUMN bar
         step 2: actually no, ADD COLUMN baz
      */
      ALTER TABLE foo ADD COLUMN baz text;
    `;
    expect(classifyMigration(sql, 'comment-2.sql').verdict).toBe('safe');
  });

  it('still flags real DROP after a comment that mentions DROP', () => {
    const sql = `
      -- DROP TABLE is dangerous, but we need to do it:
      DROP TABLE foo;
    `;
    expect(classifyMigration(sql, 'comment-3.sql').verdict).toBe('destructive');
  });
});

describe('classifyMigration — mixed statements', () => {
  it('flags a migration that mixes safe + destructive', () => {
    const sql = `
      CREATE TABLE foo (id uuid);
      ALTER TABLE bar DROP COLUMN baz;
    `;
    const r = classifyMigration(sql, 'mixed.sql');
    expect(r.verdict).toBe('destructive');
    expect(r.matches.length).toBeGreaterThan(0);
  });

  it('reports line numbers for the destructive statement', () => {
    const sql = `CREATE TABLE foo (id uuid);\nALTER TABLE bar DROP COLUMN baz;\n`;
    const r = classifyMigration(sql, 'lines.sql');
    const dropMatch = r.matches.find(
      (m) => m.pattern === 'drop-data-object' || m.pattern === 'alter-table-drop',
    );
    expect(dropMatch).toBeDefined();
    expect(dropMatch!.line).toBe(2);
  });
});

describe('classifyMigrationSet — aggregation', () => {
  it('all-safe set returns requiresHumanGate=false', () => {
    const result = classifyMigrationSet([
      { path: 'a.sql', sql: 'CREATE TABLE a (id uuid);' },
      { path: 'b.sql', sql: 'CREATE INDEX idx_a ON a(id);' },
    ]);
    expect(result.requiresHumanGate).toBe(false);
    expect(result.destructiveFiles).toEqual([]);
    expect(result.safeFiles.length).toBe(2);
  });

  it('single destructive file flips the aggregate to true', () => {
    const result = classifyMigrationSet([
      { path: 'safe.sql', sql: 'CREATE TABLE a (id uuid);' },
      { path: 'bad.sql', sql: 'DROP TABLE old;' },
    ]);
    expect(result.requiresHumanGate).toBe(true);
    expect(result.destructiveFiles).toEqual(['bad.sql']);
    expect(result.safeFiles).toEqual(['safe.sql']);
  });

  it('empty set is treated as safe (nothing to deploy)', () => {
    const result = classifyMigrationSet([]);
    expect(result.requiresHumanGate).toBe(false);
    expect(result.files).toEqual([]);
  });

  it('summary markdown contains the verdict line', () => {
    const result = classifyMigrationSet([{ path: 'safe.sql', sql: 'CREATE TABLE a (id uuid);' }]);
    expect(result.summaryMd).toContain('all safe');
    expect(result.summaryMd).toContain('auto-dispatched');
  });

  it('summary markdown flags destructive verdict', () => {
    const result = classifyMigrationSet([{ path: 'bad.sql', sql: 'DROP TABLE old;' }]);
    expect(result.summaryMd).toContain('destructive');
    expect(result.summaryMd).toContain('manual');
  });
});

describe('classifyMigrationSet — against real shipped migrations', () => {
  // Snapshot-style: classify every real migration in the repo and
  // assert the known destructive ones are flagged. New migrations that
  // ship destructive will trip this test and force a conscious update
  // here.
  //
  // Every flagged migration below is legitimately destructive at ship
  // time and went through the human gate (supabase-live approval); the
  // linter just records that fact going forward.
  //
  // v1-era (pre-cutover):
  //   - rename + backfill of problem_details.status
  //   - p2_foundations DROP COLUMN + DELETE FROM on posts shell
  //   - stakeholders CSV import with top-level UPDATE backfills
  //
  // v2 schema-freeze cutover (HR7 clean-slate waiver, 22-25 May 2026):
  //   the cutover intentionally drops + recreates P1 tables that change
  //   shape. Each such cluster migration is catalogued here. The Saathi
  //   foundation migration backfills profiles.referral_code (UPDATE).
  const dir = DEFAULT_MIGRATIONS_DIR;
  const KNOWN_DESTRUCTIVE = new Set<string>([
    '20260425000010_rename_closed_to_archived.sql',
    '20260428000010_p2_foundations.sql',
    '20260507000010_stakeholders_csv_import.sql',
    // v2 cutover clean-slate drops
    '20260523000002_v2_c1_identity.sql',
    '20260523000004_v2_c3_location.sql',
    '20260523000005_v2_c4_content.sql',
    '20260523000006_v2_c5_attachments.sql',
    '20260523000007_v2_c6_tags.sql',
    '20260523000008_v2_c7_stakeholders.sql',
    '20260523000011_v2_c10_events.sql',
    '20260523000012_v2_c11_certificates.sql',
    '20260523000016_v2_c15_crisis.sql',
    '20260523000018_v2_c21_ai_audit.sql',
    '20260523000019_v2_c22_system.sql',
    // SevaSaathi / SevaOrganization foundation (referral_code backfill)
    '20260525000001_v2_saathi_personas_places.sql',
    // Relaxes localities.boundary from geography(polygon) to generic geography
    // supertype to support MultiPolygon OSM boundaries (states, countries).
    '20260527000001_fn_resolve_locality.sql',
    // Drops the P1 posts table after v2 content table superseded it.
    '20260602000003_drop_posts.sql',
    // P3.12 Solution Template → Solution Blueprint rename (ADR 014). Rename-only:
    // drops + re-adds content_type_check and renames two tables/constraints/policies;
    // no data loss (UPDATE migrates the type value in place).
    '20260622000001_p3_12_rename_solution_blueprint.sql',
    // P3.12 Slice 7 promo codes: backfills blueprint_orders.list_price_paise
    // for existing rows (UPDATE set list_price_paise = amount_paise). Additive
    // columns otherwise; no data loss.
    '20260623000003_p3_12_blueprint_promo_codes.sql',
    // P3.13 Slice 2 generalize blueprint_sections (ADR 015): drops the section_kind
    // column + backfills section_key via UPDATE + SET NOT NULL. Data-preserving (the
    // backfill maps every old row before the drop), but DROP COLUMN / SET NOT NULL are
    // classified destructive → routes the Live deploy through the human gate by design.
    '20260625000002_p3_13_blueprint_sections_generalize.sql',
    // P3.13 Slice 4 action_circle_count trigger (ADR 015): adds a recompute trigger +
    // a one-time top-level UPDATE backfill of solution_blueprint_details.action_circle_count.
    // No data loss; the backfill is what trips the destructive classifier.
    '20260625000003_p3_13_action_circle_count_trigger.sql',
    // P4.8 rebrand content backfill: idempotent top-level UPDATEs that rewrite old
    // unit brand names (SevaMilan/SevaShop/SwaVikas) in help_articles + merchants
    // display columns. Data-preserving regexp_replace; the backfill UPDATE is what
    // trips the destructive classifier → routes the Live deploy through the human gate.
    '20260715120000_p4_8_rebrand_live_content.sql',
  ]);

  it('classifies the shipped migrations and only flags the known set', () => {
    const names = readdirSync(dir)
      .filter((n) => n.endsWith('.sql'))
      .sort();
    const files = names.map((n) => ({ path: n, sql: readFileSync(join(dir, n), 'utf8') }));
    const result = classifyMigrationSet(files);

    const flagged = new Set(result.destructiveFiles);

    // Every known-destructive name must be flagged.
    for (const known of KNOWN_DESTRUCTIVE) {
      expect(flagged.has(known), `expected ${known} to be flagged destructive`).toBe(true);
    }

    // Anything flagged but not in the known set means a new destructive
    // migration shipped and the catalog needs updating.
    for (const f of flagged) {
      expect(
        KNOWN_DESTRUCTIVE.has(f),
        `unexpected destructive flag on ${f} — if intentional, add to KNOWN_DESTRUCTIVE; otherwise refine the catalog`,
      ).toBe(true);
    }
  });

  it('the great majority of shipped migrations are safe', () => {
    const names = readdirSync(dir)
      .filter((n) => n.endsWith('.sql'))
      .sort();
    const files = names.map((n) => ({ path: n, sql: readFileSync(join(dir, n), 'utf8') }));
    const result = classifyMigrationSet(files);
    // Soft sanity check on the safe ratio. The v2 schema-freeze cutover
    // (HR7 clean-slate, May 2026) intentionally drops + recreates many P1
    // tables, so the ratio dropped from ~0.9 to ~0.7 for this one-time
    // cutover window. Each destructive migration is individually
    // catalogued in KNOWN_DESTRUCTIVE above. Threshold floored at 0.7;
    // raise it back toward 0.85 once the cutover window ages out.
    const safeRatio = result.safeFiles.length / result.files.length;
    expect(
      safeRatio,
      `safe ratio ${safeRatio.toFixed(2)} (${result.safeFiles.length}/${result.files.length})`,
    ).toBeGreaterThanOrEqual(0.7);
  });
});
