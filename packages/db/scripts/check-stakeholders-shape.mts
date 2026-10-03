import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!, { ssl: 'require' });

try {
  const cols = await sql`
    select column_name, data_type, is_nullable
    from information_schema.columns
    where table_schema = 'public' and table_name = 'stakeholders'
      and column_name in (
        'category','jurisdiction_value','mandate_summary','primary_lever',
        'citizen_grievance_channel','key_programs','last_verified_year',
        'notes','state_code','city_slug','source'
      )
    order by column_name`;
  console.log('--- new columns ---');
  console.table(cols);

  const checks = await sql`
    select conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where conrelid = 'public.stakeholders'::regclass
      and contype = 'c'
    order by conname`;
  console.log('--- CHECK constraints ---');
  for (const c of checks) console.log(`${c.conname} => ${c.def}`);

  const idx = await sql`
    select indexname, indexdef
    from pg_indexes
    where schemaname = 'public' and tablename = 'stakeholders'
      and indexname in (
        'stakeholders_scope_locality_idx',
        'stakeholders_source_idx',
        'stakeholders_name_scope_value_key'
      )
    order by indexname`;
  console.log('--- new indexes / unique ---');
  for (const i of idx) console.log(`${i.indexname} => ${i.indexdef}`);

  const counts = await sql`
    select jurisdiction_scope,
           count(*) filter (where source = 'cleanliness-csv-v1') as new,
           count(*) filter (where source is null) as legacy
    from public.stakeholders
    group by 1 order by 1`;
  console.log('--- row counts by scope ---');
  console.table(counts);
} finally {
  await sql.end();
}
