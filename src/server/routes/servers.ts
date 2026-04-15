import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission, requireRole, getPermissions } from '../lib/rbac.js'
import { serverScopeFilter } from '../lib/scope.js'
import type { Prisma } from '../../generated/prisma/client.js'

const servers = new Hono()

servers.use('/*', authMiddleware)

servers.get('/', async (c) => {
  const user = getUser(c)
  const page = Math.max(1, Number(c.req.query('page') ?? '1'))
  const pageSize = Math.min(100, Math.max(1, Number(c.req.query('pageSize') ?? '20')))
  const status = c.req.query('status')
  const org = c.req.query('org')
  const dc = c.req.query('dc')
  const search = c.req.query('search')
  const sort = c.req.query('sort') ?? 'createdAt'
  const order = c.req.query('order') === 'asc' ? 'asc' : 'desc'

  // Apply RBAC scope filter
  const scopeFilter = await serverScopeFilter(user)
  const where: Prisma.ServerWhereInput = { ...scopeFilter }

  if (status) {
    where.status = status
  }
  if (org) {
    const orgFilter: Prisma.ServerWhereInput = {
      OR: [
        { subGroup: { contains: org, mode: 'insensitive' } },
        { businessGroup: { contains: org, mode: 'insensitive' } },
        { businessDivision: { contains: org, mode: 'insensitive' } },
      ],
    }
    where.AND = [...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []), orgFilter]
  }
  if (dc) {
    where.dataCenterId = dc
  }
  if (search) {
    const searchFilter: Prisma.ServerWhereInput = {
      OR: [
        { sn: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
        { model: { contains: search, mode: 'insensitive' } },
        { assetTag: { contains: search, mode: 'insensitive' } },
      ],
    }
    where.AND = [...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []), searchFilter]
  }

  // For restricted scope, cap results
  const perms = getPermissions(user.role)
  const effectivePageSize = perms.dataScope === 'restricted' ? Math.min(pageSize, 10) : pageSize

  const allowedSortFields = [
    'sn', 'brand', 'model', 'status', 'createdAt', 'updatedAt',
    'cpuCores', 'memoryTotalTb', 'storageTotalTb',
  ]
  const sortField = allowedSortFields.includes(sort) ? sort : 'createdAt'

  const [total, items] = await Promise.all([
    prisma.server.count({ where }),
    prisma.server.findMany({
      where,
      include: { dataCenter: { select: { id: true, name: true, location: true } } },
      orderBy: { [sortField]: order },
      skip: (page - 1) * effectivePageSize,
      take: effectivePageSize,
    }),
  ])

  return c.json({
    success: true,
    data: items,
    meta: {
      total,
      page,
      limit: effectivePageSize,
      totalPages: Math.ceil(total / effectivePageSize),
    },
  })
})

servers.get('/:id', async (c) => {
  const id = c.req.param('id')

  const server = await prisma.server.findUnique({
    where: { sn: id },
    include: {
      dataCenter: true,
      lifecycleEvents: { orderBy: { createdAt: 'desc' } },
    },
  })

  if (!server) {
    return c.json({ success: false, error: 'Server not found' }, 404)
  }

  return c.json({ success: true, data: server })
})

servers.get('/:id/lifecycle', async (c) => {
  const id = c.req.param('id')

  const events = await prisma.lifecycleEvent.findMany({
    where: { serverId: id },
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: events })
})

servers.post('/', requirePermission('canEditServers'), async (c) => {
  const user = getUser(c)
  const body = await c.req.json()

  if (!body.sn || !body.brand || !body.model || !body.subGroup || !body.businessGroup || !body.businessDivision || !body.uploaderUnitCode) {
    return c.json({ success: false, error: 'Missing required fields: sn, brand, model, subGroup, businessGroup, businessDivision, uploaderUnitCode' }, 400)
  }

  // Non-admin roles must upload for their own org only
  const perms = getPermissions(user.role)
  if (perms.dataScope !== 'global' && body.uploaderUnitCode !== user.orgCode) {
    return c.json({ success: false, error: 'You can only create servers for your own organization' }, 403)
  }

  const existing = await prisma.server.findUnique({ where: { sn: body.sn.toUpperCase() } })
  if (existing) {
    return c.json({ success: false, error: 'Server with this serial number already exists' }, 409)
  }

  const server = await prisma.server.create({
    data: {
      sn: body.sn.toUpperCase(),
      assetTag: body.assetTag ?? null,
      brand: body.brand,
      model: body.model,
      mgmtIp: body.mgmtIp ?? null,
      dataCenterId: body.dataCenterId ?? null,
      subGroup: body.subGroup,
      businessGroup: body.businessGroup,
      businessDivision: body.businessDivision,
      status: body.status ?? 'active',
      uploaderUnitCode: body.uploaderUnitCode,
      lastModifiedBy: user.userId,
      cpuModel: body.cpuModel ?? null,
      cpuCores: body.cpuCores ?? null,
      cpuThreads: body.cpuThreads ?? null,
      cpuClockGhz: body.cpuClockGhz ?? null,
      memoryTotalTb: body.memoryTotalTb ?? null,
      memoryType: body.memoryType ?? null,
      storageTotalTb: body.storageTotalTb ?? null,
      storageType: body.storageType ?? null,
      storageRaidConfig: body.storageRaidConfig ?? null,
    },
  })

  await prisma.lifecycleEvent.create({
    data: {
      serverId: server.sn,
      event: 'procurement',
      actor: user.userId,
      detail: `Server ${server.sn} created`,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'create',
      entity: 'server',
      entityId: server.sn,
      actor: user.userId,
      detail: `Created server ${server.sn}`,
      metadata: { brand: server.brand, model: server.model, uploaderUnitCode: server.uploaderUnitCode },
    },
  })

  return c.json({ success: true, data: server }, 201)
})

servers.put('/:id', requirePermission('canEditServers'), async (c) => {
  const id = c.req.param('id')
  const user = getUser(c)
  const body = await c.req.json()

  const existing = await prisma.server.findUnique({ where: { sn: id } })
  if (!existing) {
    return c.json({ success: false, error: 'Server not found' }, 404)
  }

  // Non-admin roles can only edit servers in their own org
  const perms = getPermissions(user.role)
  if (perms.dataScope !== 'global' && existing.uploaderUnitCode !== user.orgCode) {
    return c.json({ success: false, error: 'You can only edit servers in your own organization' }, 403)
  }

  const { sn: _sn, createdAt: _ca, updatedAt: _ua, lifecycleEvents: _le, dataCenter: _dc, ...updateData } = body

  const server = await prisma.server.update({
    where: { sn: id },
    data: { ...updateData, lastModifiedBy: user.userId },
  })

  await prisma.auditLog.create({
    data: {
      action: 'update',
      entity: 'server',
      entityId: server.sn,
      actor: user.userId,
      detail: `Updated server ${server.sn}`,
      metadata: { before: { brand: existing.brand, model: existing.model, status: existing.status }, after: { brand: server.brand, model: server.model, status: server.status } },
    },
  })

  return c.json({ success: true, data: server })
})

servers.put('/bulk-transfer', requirePermission('canEditServers'), async (c) => {
  const user = getUser(c)
  const body = await c.req.json()
  const { fromOrgCode, toOrgCode } = body

  if (!fromOrgCode || !toOrgCode) {
    return c.json({ success: false, error: 'Missing required fields: fromOrgCode, toOrgCode' }, 400)
  }

  const result = await prisma.server.updateMany({
    where: { uploaderUnitCode: fromOrgCode },
    data: { uploaderUnitCode: toOrgCode, lastModifiedBy: user.userId },
  })

  await prisma.auditLog.create({
    data: {
      action: 'bulk_transfer',
      entity: 'server',
      entityId: null,
      actor: user.userId,
      detail: `Transferred ${result.count} servers from ${fromOrgCode} to ${toOrgCode}`,
      metadata: { fromOrgCode, toOrgCode, transferred: result.count },
    },
  })

  return c.json({ success: true, data: { transferred: result.count } })
})

servers.delete('/:id', requireRole('central_admin', 'subgroup_admin'), async (c) => {
  const id = c.req.param('id')
  const user = getUser(c)

  const existing = await prisma.server.findUnique({ where: { sn: id } })
  if (!existing) {
    return c.json({ success: false, error: 'Server not found' }, 404)
  }

  // Subgroup admin can only delete servers in their scope
  const perms = getPermissions(user.role)
  if (perms.dataScope === 'subgroup' && existing.uploaderUnitCode !== user.orgCode) {
    return c.json({ success: false, error: 'You can only decommission servers in your own scope' }, 403)
  }

  const server = await prisma.server.update({
    where: { sn: id },
    data: { status: 'decommissioned', lastModifiedBy: user.userId },
  })

  await prisma.lifecycleEvent.create({
    data: {
      serverId: server.sn,
      event: 'decommission',
      actor: user.userId,
      detail: `Server ${server.sn} decommissioned (soft delete)`,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'delete',
      entity: 'server',
      entityId: server.sn,
      actor: user.userId,
      detail: `Soft-deleted server ${server.sn}`,
      metadata: { previousStatus: existing.status },
    },
  })

  return c.json({ success: true, data: server })
})

export default servers
