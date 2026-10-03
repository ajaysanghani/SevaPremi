import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  client: ReturnType<typeof postgres> | undefined;
};

function getClient(): ReturnType<typeof postgres> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set');
  }
  return (globalForDb.client ??= postgres(url, { prepare: false }));
}

export const db = () => drizzle(getClient(), { schema });

export type Database = ReturnType<typeof db>;
export { schema };
