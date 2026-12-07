# Isolated database tests

These run against an **empty Postgres** (the CI `postgres` service container) —
never against a Supabase project. Each test builds a minimal copy of the tables,
roles and RLS policies it needs, applies the real migration under test, and
raises on the first failed assertion.

Run locally with any throwaway Postgres 15:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
  -f supabase/tests/isolated/fixtures_submissions_batch.1_setup.sql \
  -f supabase/migrations/20261207120000_skip_closed_match_submissions.sql \
  -f supabase/tests/isolated/fixtures_submissions_batch.2_assert.sql
```
