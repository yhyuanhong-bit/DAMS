-- Extend soft-delete convention to User. `active` remains as a separate
-- "temporarily disabled" flag (login rejected, user still visible); `deletedAt`
-- is the tombstone for "removed from system".

ALTER TABLE "User" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "User_deletedAt_idx" ON "User"("deletedAt");
