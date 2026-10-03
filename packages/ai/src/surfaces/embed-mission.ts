import postgres from 'postgres';

const VOYAGE_API_URL = 'https://api.voyageai.com/v1/embeddings';

// Must stay in sync with packages/db/src/helpers/get-similar-missions.ts EMBED_DIM
export const MISSION_EMBED_MODEL = 'voyage-3-lite';
export const MISSION_EMBED_DIM = 512;

const globalForEmbed = globalThis as unknown as {
  embedSql: ReturnType<typeof postgres> | undefined;
};

function getEmbedSql(): ReturnType<typeof postgres> | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return (globalForEmbed.embedSql ??= postgres(url, { prepare: false, max: 2 }));
}

async function fetchVoyageVector(text: string): Promise<number[] | null> {
  const apiKey = process.env.VOYAGE_API_KEY;
  if (!apiKey) return null;

  let res: Response;
  try {
    res = await fetch(VOYAGE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ input: [text], model: MISSION_EMBED_MODEL }),
    });
  } catch {
    return null;
  }

  if (!res.ok) return null;

  const data = (await res.json()) as { data: Array<{ embedding: number[] }> };
  return data.data[0]?.embedding ?? null;
}

/**
 * Background-embed a mission into public.embeddings (entity_type='mission').
 * Fire-and-forget — swallows all errors so callers are never blocked.
 * No-op when VOYAGE_API_KEY or DATABASE_URL is absent.
 */
export async function embedMission(
  missionId: string,
  name: string,
  descriptionMd: string | null,
  goalMd: string | null,
): Promise<void> {
  if (!process.env.VOYAGE_API_KEY || !process.env.DATABASE_URL) return;

  const text = [name, descriptionMd, goalMd].filter(Boolean).join('\n\n');
  const vector = await fetchVoyageVector(text);
  if (!vector || vector.length !== MISSION_EMBED_DIM) return;

  const embeddingStr = `[${vector.join(',')}]`;
  const sql = getEmbedSql();
  if (!sql) return;

  try {
    // No UNIQUE constraint on (entity_type, entity_id, locale) — delete then insert.
    await sql`
      DELETE FROM public.embeddings
      WHERE entity_type = 'mission'
        AND entity_id   = ${missionId}::uuid
        AND locale      = 'en'
    `;
    await sql`
      INSERT INTO public.embeddings
        (entity_type, entity_id, locale, model, vector_dim, embedding)
      VALUES
        ('mission', ${missionId}::uuid, 'en', ${MISSION_EMBED_MODEL}, ${MISSION_EMBED_DIM}, ${embeddingStr})
    `;
  } catch {
    // Fire-and-forget — never surface to callers
  }
}
