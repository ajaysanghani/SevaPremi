Run the RLS coverage check against all Supabase migrations and report any tables missing row-level security.

Execute:

```bash
bash .github/scripts/check-rls-coverage.sh
```

Then report:

- How many tables were found
- Which tables (if any) are missing `ENABLE ROW LEVEL SECURITY`
- For missing tables: the migration file where the table is created, so you can locate where to add the policy
- The exact SQL lines needed to fix each violation:
  ```sql
  ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "<table_name>_select" ON <table_name> FOR SELECT USING (true); -- adjust as needed
  ```

If all tables pass, confirm with a count.
