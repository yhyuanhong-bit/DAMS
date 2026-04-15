import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { getPermissions } from '../lib/rbac.js'
import type { Prisma } from '../../generated/prisma/client.js'

const auditRoutes = new Hono()

auditRoutes.use('/*', authMiddleware)

auditRoutes.get('/', async (c) => {
  const user = getUser(c)
  const perms = getPermissions(user.role)

  // Only central_admin and audit_compliance can see global audit log
  // Others see only their own actions
  const page = Math.max(1, Number(c.req.query('page') ?? '1'))
  const pageSize = Math.min(100, Math.max(1, Number(c.req.query('pageSize') ?? '25')))
  const action = c.req.query('action')
  const entity = c.req.query('entity')
  const actor = c.req.query('actor')
  const dateFrom = c.req.query('dateFrom')
  const dateTo = c.req.query('dateTo')
  const sort = c.req.query('sort') ?? 'createdAt'
  const order = c.req.query('order') === 'asc' ? 'asc' : 'desc'

  const where: Prisma.AuditLogWhereInput = {}

  // RBAC scope
  if (!perms.canViewAuditLog) {
    // Non-privileged users can only see their own actions
    where.actor = user.userId
  }

  if (action) {
    where.action = action
  }
  if (entity) {
    where.entity = entity
  }
  if (actor && perms.canViewAuditLog) {
    where.actor = { contains: actor, mode: 'insensitive' }
  }
  if (dateFrom || dateTo) {
    where.createdAt = {}
    if (dateFrom) {
      where.createdAt.gte = new Date(dateFrom)
    }
    if (dateTo) {
      where.createdAt.lte = new Date(dateTo)
    }
  }

  const allowedSortFields = ['createdAt', 'action', 'entity', 'actor']
  const sortField = allowedSortFields.includes(sort) ? sort : 'createdAt'

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { [sortField]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  return c.json({
    success: true,
    data: items,
    meta: {
      total,
      page,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  })
})

export default auditRoutes
