/**
 * Seed 5 editorial feature requests for P1.7.3.
 * Idempotent: INSERT ... ON CONFLICT (id) DO NOTHING.
 * Run with: pnpm --filter @sevapremi/db seed:feature-requests
 *           SEED_LIVE=1 pnpm --filter @sevapremi/db seed:feature-requests:live
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'editorial-feature-requests-v1';

interface FeatureRequestRow {
  id: string;
  title: string;
  body: string;
  locale: string;
  status: 'new' | 'triaged' | 'planned' | 'shipped' | 'declined';
}

const REQUESTS: FeatureRequestRow[] = [
  {
    id: 'a1000000-0000-0000-0000-000000000001',
    title: 'Filter problems by locality radius',
    body: 'When browsing problems I want to set a radius (5 km, 10 km) around my location and only see problems within that area. The current ward/city-level filter is too coarse for dense urban areas where a ward can span several very different neighbourhoods.',
    locale: 'en',
    status: 'planned',
  },
  {
    id: 'a1000000-0000-0000-0000-000000000002',
    title: 'WhatsApp sharing button for problems',
    body: 'Add a Share on WhatsApp button to each problem so I can send it directly to my neighbourhood group. Most people in my area communicate via WhatsApp and the generic share link does not pre-fill a message.',
    locale: 'en',
    status: 'triaged',
  },
  {
    id: 'a1000000-0000-0000-0000-000000000003',
    title: 'Hindi voice input for problem submission',
    body: 'Many people in rural areas find it easier to speak than type. A voice input option in Hindi (and other regional languages via Bhashini) would make it much easier for first-time users to report problems without needing to type on a keyboard.',
    locale: 'en',
    status: 'new',
  },
  {
    id: 'a1000000-0000-0000-0000-000000000004',
    title: 'Weekly email digest for followed localities',
    body: 'I want a weekly email with new problems and mission updates from my followed localities. I check the platform only once or twice a week and miss things that need attention.',
    locale: 'en',
    status: 'new',
  },
  {
    id: 'a1000000-0000-0000-0000-000000000005',
    title: 'NGO verification badge on stakeholder profiles',
    body: 'When NGOs are listed as stakeholders their profile should show a Verified NGO badge that links to their official registration. This helps donors and mission members quickly assess credibility before committing.',
    locale: 'en',
    status: 'shipped',
  },
];

async function main() {
  const sql = postgres(process.env.DATABASE_URL!);

  try {
    let count = 0;

    for (const r of REQUESTS) {
      await sql`
        insert into public.feature_requests
          (id, title, body, locale, status)
        values
          (${r.id}, ${r.title}, ${r.body}, ${r.locale}, ${r.status})
        on conflict (id) do nothing
      `;
      count++;
      console.info(`[seed] feature_request upserted: ${r.id} (${r.status})`);
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';

    await sql`
      insert into seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    let gitSha: string;
    try {
      gitSha = execSync('git rev-parse HEAD', { cwd: process.cwd(), encoding: 'utf-8' }).trim();
      if (!/^[0-9a-f]{7,}$/.test(gitSha)) {
        throw new Error(`Invalid git SHA format: ${gitSha}`);
      }
    } catch (err) {
      console.error(
        `[seed] Failed to resolve git SHA: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw new Error(
        'Cannot write seed manifest without valid git SHA. Ensure you are in a git repository.',
      );
    }

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const manifestPath = path.join(manifestDir, `editorial-feature-requests.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        { seed: SEED_NAME, env, gitSha, rowCount: count, ranAt: new Date().toISOString() },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${count} feature requests. Manifest: ${manifestPath}`,
    );
    await sql.end();
  } catch (err) {
    await sql.end();
    throw err;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
