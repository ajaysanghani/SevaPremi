/**
 * Schema parity check — compares public schema columns between Test and Live.
 *
 * Exits 0 if Live is up to date. Exits 1 and prints a table of missing
 * columns/tables if Live is behind Test.
 *
 * Run:  tsx packages/db/scripts/check-schema-parity.ts
 * Env:  SUPABASE_TEST_DB_URL  — postgres:// connection string for Test
 *       SUPABASE_LIVE_DB_URL  — postgres:// connection string for Live
 */
import postgres from 'postgres';

const TEST_URL = process.env.SUPABASE_TEST_DB_URL;
const LIVE_URL = process.env.SUPABASE_LIVE_DB_URL;

if (!TEST_URL) throw new Error('SUPABASE_TEST_DB_URL is not set');
if (!LIVE_URL) throw new Error('SUPABASE_LIVE_DB_URL is not set');

type ColRow = {
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
};

const QUERY = `
  SELECT table_name, column_name, data_type, is_nullable
  FROM information_schema.columns
  WHERE table_schema = 'public'
  ORDER BY table_name, column_name
`;

async function fetchColumns(url: string, label: string): Promise<ColRow[]> {
  const sql = postgres(url, { ssl: 'require', max: 1 });
  try {
    const rows = await sql.unsafe(QUERY);
    // postgres.js returns `RowList<Row & Iterable<Row>>`; we already
    // shape the query to match ColRow, so a two-step cast through
    // `unknown` is the documented escape hatch.
    return rows as unknown as ColRow[];
  } finally {
    await sql.end();
  }
}

function key(r: ColRow) {
  return `${r.table_name}.${r.column_name}`;
}

async function main() {
  console.log('Fetching schemas…');
  const [testCols, liveCols] = await Promise.all([
    fetchColumns(TEST_URL!, 'Test'),
    fetchColumns(LIVE_URL!, 'Live'),
  ]);

  const liveSet = new Set(liveCols.map(key));
  const missing = testCols.filter((r) => !liveSet.has(key(r)));

  if (missing.length === 0) {
    console.log(`✓ Schema parity OK — Live matches Test (${testCols.length} columns checked)`);
    process.exit(0);
  }

  console.error(
    `\n✗ Schema drift detected — ${missing.length} column(s) in Test are missing from Live:\n`,
  );
  console.error(
    missing
      .map((r) => `  ${r.table_name}.${r.column_name}  (${r.data_type}, nullable=${r.is_nullable})`)
      .join('\n'),
  );
  console.error(
    '\nRun the Live DB deploy via GitHub Actions → DB deploy → workflow_dispatch → env=live',
  );
  process.exit(1);
}

main().catch((err) => {
  console.error('Schema parity check failed:', err.message);
  process.exit(1);
});
