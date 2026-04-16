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
  const stale = c.req.query('stale')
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
  if (stale === 'true') {
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)
    const staleFilter: Prisma.ServerWhereInput = {
      updatedAt: { lt: ninetyDaysAgo },
      status: { not: 'decommissioned' },
    }
    where.AND = [...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []), staleFilter]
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

servers.get('/stale', async (c) => {
  const user = getUser(c)
  const scopeFilter = await serverScopeFilter(user)
  const ninetyDaysAgo = new Date()
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

  const count = await prisma.server.count({
    where: {
      ...scopeFilter,
      updatedAt: { lt: ninetyDaysAgo },
      status: { not: 'decommissioned' },
    },
  })

  return c.json({ success: true, data: { count } })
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

servers.put('/bulk-status', requirePermission('canEditServers'), async (c) => {
  const user = getUser(c)
  const body = await c.req.json()
  const { sns, status } = body

  if (!Array.isArray(sns) || sns.length === 0 || !status) {
    return c.json({ success: false, error: 'Missing required fields: sns (array), status' }, 400)
  }

  const allowedStatuses = ['active', 'standby', 'down', 'staging', 'maintenance']
  if (!allowedStatuses.includes(status)) {
    return c.json({ success: false, error: `Invalid status. Allowed: ${allowedStatuses.join(', ')}` }, 400)
  }

  const scopeFilter = await serverScopeFilter(user)
  const scopeWhere: Prisma.ServerWhereInput = {
    sn: { in: sns },
    ...scopeFilter,
  }

  const result = await prisma.server.updateMany({
    where: scopeWhere,
    data: { status, lastModifiedBy: user.userId },
  })

  await prisma.auditLog.create({
    data: {
      action: 'bulk_status',
      entity: 'server',
      entityId: null,
      actor: user.userId,
      detail: `Changed status of ${result.count} servers to ${status}`,
      metadata: { sns, status, updated: result.count },
    },
  })

  return c.json({ success: true, data: { updated: result.count } })
})

servers.put('/bulk-transfer', requirePermission('canEditServers'), async (c) => {
  const user = getUser(c)
  const body = await c.req.json()
  const { sns, fromOrgCode, toOrgCode } = body

  if (!toOrgCode) {
    return c.json({ success: false, error: 'Missing required field: toOrgCode' }, 400)
  }

  const scopeFilter = await serverScopeFilter(user)

  let whereClause: Prisma.ServerWhereInput
  if (Array.isArray(sns) && sns.length > 0) {
    whereClause = { sn: { in: sns }, ...scopeFilter }
  } else if (fromOrgCode) {
    whereClause = { uploaderUnitCode: fromOrgCode, ...scopeFilter }
  } else {
    return c.json({ success: false, error: 'Missing required fields: sns (array) or fromOrgCode' }, 400)
  }

  const result = await prisma.server.updateMany({
    where: whereClause,
    data: { uploaderUnitCode: toOrgCode, lastModifiedBy: user.userId },
  })

  await prisma.auditLog.create({
    data: {
      action: 'bulk_transfer',
      entity: 'server',
      entityId: null,
      actor: user.userId,
      detail: `Transferred ${result.count} servers to ${toOrgCode}`,
      metadata: { sns: sns ?? null, fromOrgCode: fromOrgCode ?? null, toOrgCode, transferred: result.count },
    },
  })

  return c.json({ success: true, data: { transferred: result.count } })
})

servers.delete('/bulk', requirePermission('canEditServers'), async (c) => {
  const user = getUser(c)
  const body = await c.req.json()
  const { sns } = body

  if (!Array.isArray(sns) || sns.length === 0) {
    return c.json({ success: false, error: 'Missing required field: sns (array)' }, 400)
  }

  const scopeFilter = await serverScopeFilter(user)
  const scopeWhere: Prisma.ServerWhereInput = {
    sn: { in: sns },
    status: { not: 'decommissioned' },
    ...scopeFilter,
  }

  const result = await prisma.server.updateMany({
    where: scopeWhere,
    data: { status: 'decommissioned', lastModifiedBy: user.userId },
  })

  for (const sn of sns) {
    await prisma.lifecycleEvent.create({
      data: {
        serverId: sn,
        event: 'decommission',
        actor: user.userId,
        detail: `Server ${sn} bulk decommissioned`,
      },
    }).catch(() => { /* skip if server doesn't exist */ })
  }

  await prisma.auditLog.create({
    data: {
      action: 'bulk_decommission',
      entity: 'server',
      entityId: null,
      actor: user.userId,
      detail: `Bulk decommissioned ${result.count} servers`,
      metadata: { sns, decommissioned: result.count },
    },
  })

  return c.json({ success: true, data: { decommissioned: result.count } })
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

  // Detect hardware field changes before update
  const hwFields: ReadonlyArray<{ readonly key: string; readonly label: string }> = [
    { key: 'cpuModel', label: 'CPU Model' },
    { key: 'cpuCores', label: 'CPU Cores' },
    { key: 'cpuThreads', label: 'CPU Threads' },
    { key: 'cpuClockGhz', label: 'CPU Clock GHz' },
    { key: 'memoryTotalTb', label: 'Memory Total' },
    { key: 'memoryType', label: 'Memory Type' },
    { key: 'memoryModules', label: 'Memory Modules' },
    { key: 'storageTotalTb', label: 'Storage Total' },
    { key: 'storageType', label: 'Storage Type' },
    { key: 'storageRaidConfig', label: 'RAID Config' },
    { key: 'networkInterfaces', label: 'Network Interfaces' },
  ] as const

  const changedHwLabels: string[] = []
  for (const { key, label } of hwFields) {
    if (key in updateData) {
      const oldVal = JSON.stringify((existing as Record<string, unknown>)[key] ?? null)
      const newVal = JSON.stringify((updateData as Record<string, unknown>)[key] ?? null)
      if (oldVal !== newVal) {
        changedHwLabels.push(label)
      }
    }
  }

  const server = await prisma.server.update({
    where: { sn: id },
    data: { ...updateData, lastModifiedBy: user.userId },
  })

  // Create lifecycle event for hardware changes
  if (changedHwLabels.length > 0) {
    await prisma.lifecycleEvent.create({
      data: {
        serverId: server.sn,
        event: 'Hardware Specification Updated',
        actor: user.userId,
        detail: `Updated: ${changedHwLabels.join(', ')}`,
      },
    })
  }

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

servers.put('/:id/touch', requirePermission('canEditServers'), async (c) => {
  const id = c.req.param('id')
  const user = getUser(c)

  const existing = await prisma.server.findUnique({ where: { sn: id } })
  if (!existing) {
    return c.json({ success: false, error: 'Server not found' }, 404)
  }

  const server = await prisma.server.update({
    where: { sn: id },
    data: { lastModifiedBy: user.userId, updatedAt: new Date() },
  })

  await prisma.auditLog.create({
    data: {
      action: 'touch',
      entity: 'server',
      entityId: server.sn,
      actor: user.userId,
      detail: `Marked server ${server.sn} as current`,
      metadata: {},
    },
  })

  return c.json({ success: true, data: server })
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
