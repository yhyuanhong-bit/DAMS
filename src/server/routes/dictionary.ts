import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { clearFuseCache } from '../lib/normalization.js'

const dictionary = new Hono()

dictionary.use('/*', authMiddleware)

dictionary.get('/', async (c) => {
  const category = c.req.query('category')

  const where = category ? { category } : {}

  const entries = await prisma.dictionary.findMany({
    where,
    orderBy: [{ category: 'asc' }, { standardVal: 'asc' }],
  })

  return c.json({ success: true, data: entries })
})

dictionary.post('/', requirePermission('canEditDictionary'), async (c) => {
  const { userId } = getUser(c)
  const body = await c.req.json()

  if (!body.category || !body.standardVal) {
    return c.json({ success: false, error: 'Missing required fields: category, standardVal' }, 400)
  }

  const entry = await prisma.dictionary.create({
    data: {
      category: body.category,
      standardVal: body.standardVal,
      aliasVals: body.aliasVals ?? [],
      autoMap: body.autoMap ?? true,
    },
  })

  clearFuseCache()

  await prisma.auditLog.create({
    data: {
      action: 'create',
      entity: 'dictionary',
      entityId: entry.id,
      actor: userId,
      detail: `Created dictionary entry: ${entry.category}/${entry.standardVal}`,
      metadata: { category: entry.category, standardVal: entry.standardVal, aliasVals: entry.aliasVals },
    },
  })

  return c.json({ success: true, data: entry }, 201)
})

dictionary.put('/:id', requirePermission('canEditDictionary'), async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)
  const body = await c.req.json()

  const existing = await prisma.dictionary.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, error: 'Dictionary entry not found' }, 404)
  }

  const entry = await prisma.dictionary.update({
    where: { id },
    data: {
      ...(body.standardVal !== undefined ? { standardVal: body.standardVal } : {}),
      ...(body.aliasVals !== undefined ? { aliasVals: body.aliasVals } : {}),
      ...(body.autoMap !== undefined ? { autoMap: body.autoMap } : {}),
    },
  })

  clearFuseCache()

  await prisma.auditLog.create({
    data: {
      action: 'update',
      entity: 'dictionary',
      entityId: entry.id,
      actor: userId,
      detail: `Updated dictionary entry: ${entry.category}/${entry.standardVal}`,
      metadata: {
        before: { standardVal: existing.standardVal, aliasVals: existing.aliasVals },
        after: { standardVal: entry.standardVal, aliasVals: entry.aliasVals },
      },
    },
  })

  return c.json({ success: true, data: entry })
})

dictionary.get('/requests', async (c) => {
  const status = c.req.query('status')
  const where = status ? { status } : {}

  const requests = await prisma.aliasRequest.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: requests })
})

dictionary.post('/requests', async (c) => {
  const { userId } = getUser(c)
  const body = await c.req.json()

  if (!body.proposedAlias || !body.targetStandard) {
    return c.json({ success: false, error: 'Missing required fields: proposedAlias, targetStandard' }, 400)
  }

  const request = await prisma.aliasRequest.create({
    data: {
      proposedAlias: body.proposedAlias,
      targetStandard: body.targetStandard,
      confidence: body.confidence ?? 0,
      requestor: body.requestor ?? 'unknown',
      region: body.region ?? 'unknown',
      status: 'pending',
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'create',
      entity: 'alias_request',
      entityId: request.id,
      actor: userId,
      detail: `New alias request: "${request.proposedAlias}" -> "${request.targetStandard}"`,
    },
  })

  return c.json({ success: true, data: request }, 201)
})

dictionary.put('/requests/:id', requirePermission('canApproveAliases'), async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)
  const body = await c.req.json()

  if (!body.status || !['approved', 'rejected'].includes(body.status)) {
    return c.json({ success: false, error: 'Status must be "approved" or "rejected"' }, 400)
  }

  const existing = await prisma.aliasRequest.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, error: 'Alias request not found' }, 404)
  }

  const request = await prisma.aliasRequest.update({
    where: { id },
    data: {
      status: body.status,
      reviewedBy: userId,
    },
  })

  if (body.status === 'approved') {
    const dictEntry = await prisma.dictionary.findFirst({
      where: { standardVal: existing.targetStandard },
    })

    if (dictEntry) {
      const updatedAliases = [...dictEntry.aliasVals, existing.proposedAlias]
      await prisma.dictionary.update({
        where: { id: dictEntry.id },
        data: { aliasVals: updatedAliases },
      })
      clearFuseCache()
    }
  }

  await prisma.auditLog.create({
    data: {
      action: body.status === 'approved' ? 'approve' : 'reject',
      entity: 'alias_request',
      entityId: request.id,
      actor: userId,
      detail: `${body.status === 'approved' ? 'Approved' : 'Rejected'} alias: "${existing.proposedAlias}" -> "${existing.targetStandard}"`,
      metadata: { proposedAlias: existing.proposedAlias, targetStandard: existing.targetStandard, decision: body.status },
    },
  })

  return c.json({ success: true, data: request })
})

dictionary.get('/audit-log', async (c) => {
  const logs = await prisma.auditLog.findMany({
    where: { entity: { in: ['dictionary', 'alias_request'] } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return c.json({ success: true, data: logs })
})

export default dictionary
