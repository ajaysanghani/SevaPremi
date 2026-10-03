import postgres from 'postgres';

// Must stay in sync with packages/ai/src/surfaces/embed-mission.ts MISSION_EMBED_DIM
const EMBED_DIM = 512;

export type SimilarMission = {
  id: string;
  slug: string;
  name: string;
  scope_layer: string | null;
  status: string;
};

function getSql(): ReturnType<typeof postgres> | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const globalForHelper = globalThis as unknown as {
    similarMissionsSql: ReturnType<typeof postgres> | undefined;
  };
  return (globalForHelper.similarMissionsSql ??= postgres(url, { prepare: false, max: 2 }));
}

/**
 * Returns up to `limit` missions whose embeddings are closest to the given
 * mission's embedding (cosine distance via pgvector <=>).
 *
 * Uses DATABASE_URL (service-role Postgres) because public.embeddings is
 * service_role-only.  Returns [] when DATABASE_URL is absent or when the
 * mission has no embedding yet.
 */
export async function getSimilarMissions(missionId: string, limit = 3): Promise<SimilarMission[]> {
  if (!process.env.DATABASE_URL) return [];

  const sql = getSql();
  if (!sql) return [];

  try {
    // The embeddings table has no UNIQUE constraint — CROSS JOIN against the
    // single target row acts as a null-safe guard: if no embedding exists for
    // the target mission the CTE returns nothing and the outer query is empty.
    const rows = await sql<SimilarMission[]>`
      WITH target AS (
        SELECT embedding
        FROM public.embeddings
        WHERE entity_type = 'mission'
          AND entity_id   = ${missionId}::uuid
          AND locale      = 'en'
          AND vector_dim  = ${EMBED_DIM}
        LIMIT 1
      )
      SELECT m.id, m.slug, m.name, m.scope_layer, m.status
      FROM public.embeddings e
      JOIN public.missions m ON m.id = e.entity_id
      CROSS JOIN target t
      WHERE e.entity_type = 'mission'
        AND e.entity_id  <> ${missionId}::uuid
        AND e.locale      = 'en'
        AND e.vector_dim  = ${EMBED_DIM}
        AND m.status     <> 'draft'
        AND m.visibility  = 'public'
        AND m.deleted_at IS NULL
      ORDER BY e.embedding::vector(${sql.unsafe(String(EMBED_DIM))}) <=> t.embedding::vector(${sql.unsafe(String(EMBED_DIM))})
      LIMIT ${limit}
    `;
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      scope_layer: r.scope_layer,
      status: r.status,
    }));
  } catch {
    return [];
  }
}
