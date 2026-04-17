/**
 * Soft-delete convention: Organization / DataCenter / Server carry a nullable
 * `deletedAt` column. Default queries should hide deleted rows by passing
 * `excludeDeleted` into any `where` clause.
 *
 * We don't install a global Prisma middleware because some administrative
 * queries (audit view, restore flow) legitimately need to see deleted rows.
 */

/**
 * Merge `{ deletedAt: null }` into an existing where clause.
 * Callers that want to INCLUDE deleted rows simply skip this helper.
 */
export function excludeDeleted<T extends Record<string, unknown>>(where: T = {} as T): T & { deletedAt: null } {
  return { ...where, deletedAt: null }
}

/**
 * Data shape for a soft-delete update.
 */
export function softDeletePatch(): { deletedAt: Date } {
  return { deletedAt: new Date() }
}

/**
 * Clear the soft-delete marker (restore).
 */
export function restorePatch(): { deletedAt: null } {
  return { deletedAt: null }
}
