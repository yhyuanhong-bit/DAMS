import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import type { Prisma } from '../../generated/prisma/client.js'

const servers = new Hono()

servers.use('/*', authMiddleware)

servers.get('/', async (c) => {
  const page = Math.max(1, Number(c.req.query('page') ?? '1'))
  const pageSize = Math.min(100, Math.max(1, Number(c.req.query('pageSize') ?? '20')))
  const status = c.req.query('status')
  const org = c.req.query('org')
  const dc = c.req.query('dc')
  const search = c.req.query('search')
  const sort = c.req.query('sort') ?? 'createdAt'
  const order = c.req.query('order') === 'asc' ? 'asc' : 'desc'

  const where: Prisma.ServerWhereInput = {}

  if (status) {
    where.status = status
  }
  if (org) {
    where.OR = [
      { subGroup: { contains: org, mode: 'insensitive' } },
      { businessGroup: { contains: org, mode: 'insensitive' } },
      { businessDivision: { contains: org, mode: 'insensitive' } },
    ]
  }
  if (dc) {
    where.dataCenterId = dc
  }
  if (search) {
    const searchFilter: Prisma.ServerWhereInput[] = [
      { sn: { contains: search, mode: 'insensitive' } },
      { brand: { contains: search, mode: 'insensitive' } },
      { model: { contains: search, mode: 'insensitive' } },
      { assetTag: { contains: search, mode: 'insensitive' } },
    ]
    if (where.OR) {
      where.AND = [{ OR: where.OR }, { OR: searchFilter }]
      delete where.OR
    } else {
      where.OR = searchFilter
    }
  }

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

servers.post('/', async (c) => {
  const { userId } = getUser(c)
  const body = await c.req.json()

  if (!body.sn || !body.brand || !body.model || !body.subGroup || !body.businessGroup || !body.businessDivision || !body.uploaderUnitCode) {
    return c.json({ success: false, error: 'Missing required fields: sn, brand, model, subGroup, businessGroup, businessDivision, uploaderUnitCode' }, 400)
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
      lastModifiedBy: userId,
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
      actor: userId,
      detail: `Server ${server.sn} created`,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'create',
      entity: 'server',
      entityId: server.sn,
      actor: userId,
      detail: `Created server ${server.sn}`,
    },
  })

  return c.json({ success: true, data: server }, 201)
})

servers.put('/:id', async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)
  const body = await c.req.json()

  const existing = await prisma.server.findUnique({ where: { sn: id } })
  if (!existing) {
    return c.json({ success: false, error: 'Server not found' }, 404)
  }

  const { sn: _sn, createdAt: _ca, updatedAt: _ua, lifecycleEvents: _le, dataCenter: _dc, ...updateData } = body

  const server = await prisma.server.update({
    where: { sn: id },
    data: { ...updateData, lastModifiedBy: userId },
  })

  await prisma.auditLog.create({
    data: {
      action: 'update',
      entity: 'server',
      entityId: server.sn,
      actor: userId,
      detail: `Updated server ${server.sn}`,
    },
  })

  return c.json({ success: true, data: server })
})

servers.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)

  const existing = await prisma.server.findUnique({ where: { sn: id } })
  if (!existing) {
    return c.json({ success: false, error: 'Server not found' }, 404)
  }

  const server = await prisma.server.update({
    where: { sn: id },
    data: { status: 'decommissioned', lastModifiedBy: userId },
  })

  await prisma.lifecycleEvent.create({
    data: {
      serverId: server.sn,
      event: 'decommission',
      actor: userId,
      detail: `Server ${server.sn} decommissioned (soft delete)`,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'delete',
      entity: 'server',
      entityId: server.sn,
      actor: userId,
      detail: `Soft-deleted server ${server.sn}`,
    },
  })

  return c.json({ success: true, data: server })
})

export default servers
