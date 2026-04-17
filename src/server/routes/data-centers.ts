import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { dataCenterScopeFilter } from '../lib/scope.js'
import { dataCenterCreateSchema, dataCenterUpdateSchema } from '../schemas.js'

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

dataCenters.post('/', requirePermission('canEditDataCenters'), zValidator('json', dataCenterCreateSchema), async (c) => {
  const { userId } = getUser(c)
  const body = c.req.valid('json')

  const dc = await prisma.$transaction(async (tx) => {
    const created = await tx.dataCenter.create({
      data: {
        name: body.name,
        location: body.location,
        country: body.country,
        factory: body.factory ?? null,
        building: body.building ?? null,
        floor: body.floor ?? null,
        ownerUnitCode: body.ownerUnitCode,
        status: body.status,
        thermalEfficiency: body.thermalEfficiency,
        networkLoad: body.networkLoad,
      },
    })
    await tx.auditLog.create({
      data: {
        action: 'create',
        entity: 'datacenter',
        entityId: created.id,
        actor: userId,
        detail: `Created data center ${created.name}`,
        metadata: { name: created.name, location: created.location, country: created.country, ownerUnitCode: created.ownerUnitCode },
      },
    })
    return created
  })

  return c.json({ success: true, data: dc }, 201)
})

dataCenters.put('/:id', requirePermission('canEditDataCenters'), zValidator('json', dataCenterUpdateSchema), async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)
  const updateData = c.req.valid('json')

  const existing = await prisma.dataCenter.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, error: 'Data center not found' }, 404)
  }

  const dc = await prisma.$transaction(async (tx) => {
    const updated = await tx.dataCenter.update({
      where: { id },
      data: updateData,
    })
    await tx.auditLog.create({
      data: {
        action: 'update',
        entity: 'datacenter',
        entityId: updated.id,
        actor: userId,
        detail: `Updated data center ${updated.name}`,
        metadata: { before: { name: existing.name, status: existing.status }, after: { name: updated.name, status: updated.status } },
      },
    })
    return updated
  })

  return c.json({ success: true, data: dc })
})

export default dataCenters
