-- Soft-delete support: add nullable deletedAt + index on the three top-level
-- business models. Existing rows get NULL (i.e. not deleted). Queries should
-- default to filtering { deletedAt: null } — see src/server/lib/soft-delete.ts.

ALTER TABLE "Organization" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "Organization_deletedAt_idx" ON "Organization"("deletedAt");

ALTER TABLE "DataCenter" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "DataCenter_deletedAt_idx" ON "DataCenter"("deletedAt");

ALTER TABLE "Server" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "Server_deletedAt_idx" ON "Server"("deletedAt");
