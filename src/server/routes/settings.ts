import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { ErrorCode, errorResponse } from '../lib/errors.js'

/**
 * Displayed RBAC matrix. This is a UI-facing projection — the *real*
 * authorization source is ROLE_PERMISSIONS in src/shared/permissions.ts,
 * which the authMiddleware actually checks. The matrix below is kept in
 * sync by hand and exposed read-only so ops can inspect what each role
 * is allowed to do.
 *
 * Writing to this matrix would be misleading: the previous implementation
 * mutated a process-local `let` that had no effect on authorization and
 * was lost on restart. PUT now returns 501 until we either:
 *   (a) persist overrides to a new `RolePermission` table and read them
 *       in the middleware, or
 *   (b) remove the settings page "save" affordance entirely.
 */
const RBAC_MATRIX: Record<string, Record<string, readonly string[]>> = {
  central_admin: {
    servers: ['create', 'read', 'update', 'delete'],
    dataCenters: ['create', 'read', 'update', 'delete'],
    organizations: ['create', 'read', 'update', 'delete'],
    dictionary: ['create', 'read', 'update', 'delete'],
    import: ['create', 'read', 'update', 'delete'],
    settings: ['create', 'read', 'update', 'delete'],
    users: ['create', 'read', 'update', 'delete'],
  },
  subgroup_admin: {
    servers: ['create', 'read', 'update'],
    dataCenters: ['read', 'update'],
    organizations: ['read'],
    dictionary: ['create', 'read', 'update'],
    import: ['create', 'read', 'update'],
    settings: ['read'],
    users: ['read'],
  },
  audit_compliance: {
    servers: ['read'],
    dataCenters: ['read'],
    organizations: ['read'],
    dictionary: ['read'],
    import: ['read'],
    settings: ['read'],
    users: ['read'],
  },
  inventory_operator: {
    servers: ['create', 'read', 'update'],
    dataCenters: ['read'],
    organizations: ['read'],
    dictionary: ['read'],
    import: ['create', 'read', 'update'],
    settings: [],
    users: [],
  },
  guest_viewer: {
    servers: ['read'],
    dataCenters: ['read'],
    organizations: ['read'],
    dictionary: ['read'],
    import: [],
    settings: [],
    users: [],
  },
}

const settings = new Hono()

settings.use('/*', authMiddleware)

settings.get('/rbac', (c) => {
  return c.json({ success: true, data: RBAC_MATRIX, readOnly: true })
})

settings.put('/rbac', requirePermission('canEditRbac'), async (c) => {
  const { userId } = getUser(c)
  // Audit the attempt even though we reject it — helps catch UI
  // regressions where the save button is mistakenly re-enabled.
  await prisma.auditLog.create({
    data: {
      action: 'rbac_edit_attempted',
      entity: 'rbac',
      actor: userId,
      detail: 'RBAC matrix edit attempted — endpoint not implemented (persisted overrides require schema work)',
    },
  })
  return errorResponse(
    c,
    ErrorCode.FEATURE_NOT_IMPLEMENTED,
    'RBAC matrix is currently read-only. Editing requires a schema migration for persisted overrides — contact engineering.',
    501,
  )
})

export default settings
