import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { rbacMatrixUpdateSchema } from '../schemas.js'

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

let rbacMatrix = { ...RBAC_MATRIX }

const settings = new Hono()

settings.use('/*', authMiddleware)

settings.get('/rbac', (c) => {
  return c.json({ success: true, data: rbacMatrix })
})

settings.put('/rbac', requirePermission('canEditRbac'), zValidator('json', rbacMatrixUpdateSchema), async (c) => {
  const { userId } = getUser(c)
  const body = c.req.valid('json')

  const before = { ...rbacMatrix }
  rbacMatrix = { ...rbacMatrix, ...body }

  await prisma.auditLog.create({
    data: {
      action: 'update',
      entity: 'rbac',
      actor: userId,
      detail: 'Updated RBAC matrix configuration',
      metadata: { before, after: rbacMatrix },
    },
  })

  return c.json({ success: true, data: rbacMatrix })
})

export default settings
