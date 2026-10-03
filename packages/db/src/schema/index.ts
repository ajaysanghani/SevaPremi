// Drizzle schema — source of truth for SevaPremi's database.
//
// Keep each domain in its own file. Export everything from this barrel
// so drizzle-kit can pick it up.
//
// Every schema must ship with its RLS policy SQL in supabase/migrations
// and a negative-write test before merge.

export * from './identity';
export * from './posts';
export * from './stakeholders';
export * from './help';
export * from './feature-requests';
export * from './p2-foundations';
export * from './observability';
export * from './saathi';
export * from './events';
export * from './cocreation';
