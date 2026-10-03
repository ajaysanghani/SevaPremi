/**
 * Backfill runner — Phase C v2 cutover
 *
 * Usage: DATABASE_URL=<url> tsx packages/db/src/backfill/index.ts [b1|b2|...|b10|all]
 *
 * Run order matters: B1 depends on tags (B2 independent), B6 depends on v2
 * entity_stakeholders DDL, B7 depends on endorsements DDL, B10 depends on B1
 * having seeded the sector tags. Safe order: B3 B4 B2 B1 B5 B6 B7 B8 B9 B10.
 *
 * Always run against Test first. Live requires LIVE_SEED_CONFIRM=YES_<YYYY-MM-DD>.
 */
import { execFileSync } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Use node + tsx ESM loader — avoids Windows .cmd shim + path-with-spaces issues.
// import.meta.resolve() returns a file:// URL (stable since Node 20.6).
const tsxEsmUrl = import.meta.resolve('tsx/esm');
const spawnTsx = (scriptPath: string) => {
  execFileSync(process.execPath, ['--import', tsxEsmUrl, scriptPath], {
    stdio: 'inherit',
    env: process.env,
  });
};

const SCRIPTS = [
  'b3-locality-layer.ts',
  'b4-stakeholder-jurisdiction.ts',
  'b2-tags-i18n.ts',
  'b1-entity-tags.ts',
  'b5-storage-triples.ts',
  'b6-entity-stakeholders.ts',
  'b7-endorsements.ts',
  'b8-enum-unification.ts',
  'b9-digest-subscriptions.ts',
  'b10-stakeholder-category-tags.ts',
] as const;

type ScriptName = (typeof SCRIPTS)[number];

function runScript(script: ScriptName) {
  const scriptPath = resolve(__dirname, script);
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Running: ${script}`);
  console.log('='.repeat(60));
  spawnTsx(scriptPath);
}

const arg = process.argv[2]?.toLowerCase();

// Guard for Live — applies to every run, not just "all"
if (process.env['DATABASE_URL']?.includes('twdjiobfandbrvhshkwb')) {
  const confirm = process.env['LIVE_SEED_CONFIRM'];
  const today = new Date().toISOString().slice(0, 10);
  if (confirm !== `YES_${today}`) {
    console.error(
      `[backfill] ABORT: Live DB detected. Set LIVE_SEED_CONFIRM=YES_${today} to proceed.`,
    );
    process.exit(1);
  }
}

if (!arg || arg === 'all') {
  for (const script of SCRIPTS) {
    runScript(script);
  }
} else {
  const match = SCRIPTS.find((s) => s.startsWith(arg));
  if (!match) {
    console.error(`Unknown backfill: "${arg}". Valid: b1..b10, all`);
    process.exit(1);
  }
  runScript(match);
}

console.log('\n[backfill] All done.');
