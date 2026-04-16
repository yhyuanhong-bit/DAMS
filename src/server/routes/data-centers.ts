import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { dataCenterScopeFilter } from '../lib/scope.js'

const dataCenters = new Hono()

dataCenters.use('/*', authMiddleware)

dataCenters.get('/', async (c) => {
  const user = getUser(c)
  const scopeFilter = await dataCenterScopeFilter(user)

  const dcs = await prisma.dataCenter.findMany({
    where: scopeFilter,
    include: {
      _count: { select: { servers: true } },
      ownerOrg: { select: { name: true, code: true } },
    },
    orderBy: { name: 'asc' },
  })

  const result = dcs.map((dc) => ({
    ...dc,
    serverCount: dc._count.servers,
    _count: undefined,
  }))

  return c.json({ success: true, data: result })
})

dataCenters.get('/:id', async (c) => {
  const id = c.req.param('id')

  const dc = await prisma.dataCenter.findUnique({
    where: { id },
    include: {
      _count: { select: { servers: true } },
      ownerOrg: true,
      servers: {
        select: { sn: true, brand: true, model: true, status: true },
        take: 50,
      },
    },
  })

  if (!dc) {
    return c.json({ success: false, error: 'Data center not found' }, 404)
  }

  return c.json({
    success: true,
    data: { ...dc, serverCount: dc._count.servers, _count: undefined },
  })
})

dataCenters.post('/', requirePermission('canEditDataCenters'), async (c) => {
  const { userId } = getUser(c)
  const body = await c.req.json()

  if (!body.name || !body.location || !body.country || !body.ownerUnitCode) {
    return c.json({ success: false, error: 'Missing required fields: name, location, country, ownerUnitCode' }, 400)
  }

  const dc = await prisma.dataCenter.create({
    data: {
      name: body.name,
      location: body.location,
      country: body.country,
      factory: body.factory ?? null,
      building: body.building ?? null,
      floor: body.floor ?? null,
      ownerUnitCode: body.ownerUnitCode,
      status: body.status ?? 'operational',
      thermalEfficiency: body.thermalEfficiency ?? 0,
      networkLoad: body.networkLoad ?? 0,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'create',
      entity: 'datacenter',
      entityId: dc.id,
      actor: userId,
      detail: `Created data center ${dc.name}`,
      metadata: { name: dc.name, location: dc.location, country: dc.country, ownerUnitCode: dc.ownerUnitCode },
    },
  })

  return c.json({ success: true, data: dc }, 201)
})

dataCenters.put('/:id', requirePermission('canEditDataCenters'), async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)
  const body = await c.req.json()

  const existing = await prisma.dataCenter.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, error: 'Data center not found' }, 404)
  }

  const { id: _id, createdAt: _ca, updatedAt: _ua, servers: _s, ownerOrg: _oo, _count, ...updateData } = body

  const dc = await prisma.dataCenter.update({
    where: { id },
    data: updateData,
  })

  await prisma.auditLog.create({
    data: {
      action: 'update',
      entity: 'datacenter',
      entityId: dc.id,
      actor: userId,
      detail: `Updated data center ${dc.name}`,
      metadata: { before: { name: existing.name, status: existing.status }, after: { name: dc.name, status: dc.status } },
    },
  })

  return c.json({ success: true, data: dc })
})

export default dataCenters
