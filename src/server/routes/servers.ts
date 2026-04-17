import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission, requireRole, getPermissions } from '../lib/rbac.js'
import { serverScopeFilter } from '../lib/scope.js'
import {
  serverCreateSchema,
  serverUpdateSchema,
  serverBulkStatusSchema,
  serverBulkTransferSchema,
  serverBulkDeleteSchema,
} from '../schemas.js'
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

servers.post('/', requirePermission('canEditServers'), zValidator('json', serverCreateSchema), async (c) => {
  const user = getUser(c)
  const body = c.req.valid('json')

  // Non-admin roles must upload for their own org only
  const perms = getPermissions(user.role)
  if (perms.dataScope !== 'global' && body.uploaderUnitCode !== user.orgCode) {
    return c.json({ success: false, error: 'You can only create servers for your own organization' }, 403)
  }

  const existing = await prisma.server.findUnique({ where: { sn: body.sn.toUpperCase() } })
  if (existing) {
    return c.json({ success: false, error: 'Server with this serial number already exists' }, 409)
  }

  const sn = body.sn.toUpperCase()
  const [server] = await prisma.$transaction([
    prisma.server.create({
      data: {
        sn,
        assetTag: body.assetTag ?? null,
        brand: body.brand,
        model: body.model,
        mgmtIp: body.mgmtIp ?? null,
        dataCenterId: body.dataCenterId ?? null,
        subGroup: body.subGroup,
        businessGroup: body.businessGroup,
        businessDivision: body.businessDivision,
        status: body.status,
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
    }),
    prisma.lifecycleEvent.create({
      data: {
        serverId: sn,
        event: 'procurement',
        actor: user.userId,
        detail: `Server ${sn} created`,
      },
    }),
    prisma.auditLog.create({
      data: {
        action: 'create',
        entity: 'server',
        entityId: sn,
        actor: user.userId,
        detail: `Created server ${sn}`,
        metadata: { brand: body.brand, model: body.model, uploaderUnitCode: body.uploaderUnitCode },
      },
    }),
  ])

  return c.json({ success: true, data: server }, 201)
})

servers.put('/bulk-status', requirePermission('canEditServers'), zValidator('json', serverBulkStatusSchema), async (c) => {
  const user = getUser(c)
  const { sns, status } = c.req.valid('json')

  const scopeFilter = await serverScopeFilter(user)
  const scopeWhere: Prisma.ServerWhereInput = {
    sn: { in: sns },
    ...scopeFilter,
  }

  const [result] = await prisma.$transaction([
    prisma.server.updateMany({
      where: scopeWhere,
      data: { status, lastModifiedBy: user.userId },
    }),
    prisma.auditLog.create({
      data: {
        action: 'bulk_status',
        entity: 'server',
        entityId: null,
        actor: user.userId,
        detail: `Changed status of ${sns.length} servers to ${status}`,
        metadata: { sns, status },
      },
    }),
  ])

  return c.json({ success: true, data: { updated: result.count } })
})

servers.put('/bulk-transfer', requirePermission('canEditServers'), zValidator('json', serverBulkTransferSchema), async (c) => {
  const user = getUser(c)
  const { sns, fromOrgCode, toOrgCode } = c.req.valid('json')

  const scopeFilter = await serverScopeFilter(user)

  const whereClause: Prisma.ServerWhereInput =
    sns && sns.length > 0
      ? { sn: { in: sns }, ...scopeFilter }
      : { uploaderUnitCode: fromOrgCode as string, ...scopeFilter }

  const [result] = await prisma.$transaction([
    prisma.server.updateMany({
      where: whereClause,
      data: { uploaderUnitCode: toOrgCode, lastModifiedBy: user.userId },
    }),
    prisma.auditLog.create({
      data: {
        action: 'bulk_transfer',
        entity: 'server',
        entityId: null,
        actor: user.userId,
        detail: `Transferred servers to ${toOrgCode}`,
        metadata: { sns: sns ?? null, fromOrgCode: fromOrgCode ?? null, toOrgCode },
      },
    }),
  ])

  return c.json({ success: true, data: { transferred: result.count } })
})

servers.delete('/bulk', requirePermission('canEditServers'), zValidator('json', serverBulkDeleteSchema), async (c) => {
  const user = getUser(c)
  const { sns } = c.req.valid('json')

  const scopeFilter = await serverScopeFilter(user)
  const scopeWhere: Prisma.ServerWhereInput = {
    sn: { in: sns },
    status: { not: 'decommissioned' },
    ...scopeFilter,
  }

  // Restrict lifecycle events to SNs that actually got updated (respecting scopeWhere).
  // Avoids writing events for non-existent or out-of-scope SNs, which previously
  // required swallowing errors with .catch(() => {}).
  const affected = await prisma.server.findMany({ where: scopeWhere, select: { sn: true } })
  const affectedSns = affected.map((s) => s.sn)

  const [result] = await prisma.$transaction([
    prisma.server.updateMany({
      where: scopeWhere,
      data: { status: 'decommissioned', deletedAt: new Date(), lastModifiedBy: user.userId },
    }),
    prisma.lifecycleEvent.createMany({
      data: affectedSns.map((sn) => ({
        serverId: sn,
        event: 'decommission',
        actor: user.userId,
        detail: `Server ${sn} bulk decommissioned`,
      })),
    }),
    prisma.auditLog.create({
      data: {
        action: 'bulk_decommission',
        entity: 'server',
        entityId: null,
        actor: user.userId,
        detail: `Bulk decommissioned ${affectedSns.length} servers`,
        metadata: { sns, decommissioned: affectedSns.length },
      },
    }),
  ])

  return c.json({ success: true, data: { decommissioned: result.count } })
})

servers.put('/:id', requirePermission('canEditServers'), zValidator('json', serverUpdateSchema), async (c) => {
  const id = c.req.param('id')
  const user = getUser(c)
  const updateData = c.req.valid('json')

  const existing = await prisma.server.findUnique({ where: { sn: id } })
  if (!existing) {
    return c.json({ success: false, error: 'Server not found' }, 404)
  }

  // Non-admin roles can only edit servers in their own org
  const perms = getPermissions(user.role)
  if (perms.dataScope !== 'global' && existing.uploaderUnitCode !== user.orgCode) {
    return c.json({ success: false, error: 'You can only edit servers in your own organization' }, 403)
  }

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

  const txOps: Prisma.PrismaPromise<unknown>[] = [
    prisma.server.update({
      where: { sn: id },
      data: { ...updateData, lastModifiedBy: user.userId } as Prisma.ServerUncheckedUpdateInput,
    }),
  ]
  if (changedHwLabels.length > 0) {
    txOps.push(
      prisma.lifecycleEvent.create({
        data: {
          serverId: id,
          event: 'Hardware Specification Updated',
          actor: user.userId,
          detail: `Updated: ${changedHwLabels.join(', ')}`,
        },
      }),
    )
  }
  txOps.push(
    prisma.auditLog.create({
      data: {
        action: 'update',
        entity: 'server',
        entityId: id,
        actor: user.userId,
        detail: `Updated server ${id}`,
        metadata: {
          before: { brand: existing.brand, model: existing.model, status: existing.status },
          after: { brand: updateData.brand ?? existing.brand, model: updateData.model ?? existing.model, status: updateData.status ?? existing.status },
        },
      },
    }),
  )

  const [server] = await prisma.$transaction(txOps)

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

  const sn = existing.sn
  const [server] = await prisma.$transaction([
    prisma.server.update({
      where: { sn },
      data: { status: 'decommissioned', deletedAt: new Date(), lastModifiedBy: user.userId },
    }),
    prisma.lifecycleEvent.create({
      data: {
        serverId: sn,
        event: 'decommission',
        actor: user.userId,
        detail: `Server ${sn} decommissioned (soft delete)`,
      },
    }),
    prisma.auditLog.create({
      data: {
        action: 'delete',
        entity: 'server',
        entityId: sn,
        actor: user.userId,
        detail: `Soft-deleted server ${sn}`,
        metadata: { previousStatus: existing.status },
      },
    }),
  ])

  return c.json({ success: true, data: server })
})

export default servers
