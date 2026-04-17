-- Add pg_trgm indexes for case-insensitive substring search on Server.
-- Without these, ILIKE '%q%' across brand/model/sn/assetTag does a seq scan on every request.
-- After this migration, the same queries run as Bitmap Index Scans on the GIN indexes.
--
-- Note: CREATE INDEX CONCURRENTLY cannot run inside a transaction. Prisma wraps
-- migration.sql in a transaction by default, so we don't use CONCURRENTLY here.
-- This means the migration briefly holds an ACCESS EXCLUSIVE lock on "Server".
-- For initial seed / low-traffic deployments that's acceptable; for production
-- rollout on a hot table, run these statements manually with CONCURRENTLY while
-- connected as a superuser and then `prisma migrate resolve --applied`.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "Server_sn_trgm_idx"
  ON "Server" USING gin ("sn" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Server_brand_trgm_idx"
  ON "Server" USING gin ("brand" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Server_model_trgm_idx"
  ON "Server" USING gin ("model" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Server_assetTag_trgm_idx"
  ON "Server" USING gin ("assetTag" gin_trgm_ops)
  WHERE "assetTag" IS NOT NULL;
