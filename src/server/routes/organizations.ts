import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'

interface OrgTreeNode {
  readonly id: string
  readonly level: string
  readonly name: string
  readonly code: string
  readonly parentId: string | null
  readonly children: OrgTreeNode[]
}

interface OrgRecord {
  readonly id: string
  readonly level: string
  readonly name: string
  readonly code: string
  readonly parentId: string | null
}

function buildTree(orgs: readonly OrgRecord[], parentId: string | null = null): OrgTreeNode[] {
  return orgs
    .filter((o) => o.parentId === parentId)
    .map((o) => ({
      id: o.id,
      level: o.level,
      name: o.name,
      code: o.code,
      parentId: o.parentId,
      children: buildTree(orgs, o.id),
    }))
}

const organizations = new Hono()

organizations.use('/*', authMiddleware)

organizations.get('/', async (c) => {
  const orgs = await prisma.organization.findMany({
    orderBy: [{ level: 'asc' }, { name: 'asc' }],
  })

  const tree = buildTree(orgs)

  return c.json({ success: true, data: tree })
})

organizations.get('/:id', async (c) => {
  const id = c.req.param('id')

  const org = await prisma.organization.findUnique({
    where: { id },
    include: {
      parent: { select: { id: true, name: true, code: true } },
      children: { select: { id: true, name: true, code: true, level: true } },
      dataCenters: { select: { id: true, name: true, status: true } },
      _count: { select: { users: true, dataCenters: true, children: true } },
    },
  })

  if (!org) {
    return c.json({ success: false, error: 'Organization not found' }, 404)
  }

  const serverCount = await prisma.server.count({
    where: {
      OR: [
        { subGroup: org.code },
        { businessGroup: org.code },
        { businessDivision: org.code },
        { uploaderUnitCode: org.code },
      ],
    },
  })

  return c.json({
    success: true,
    data: {
      ...org,
      serverCount,
      userCount: org._count.users,
      dataCenterCount: org._count.dataCenters,
      childCount: org._count.children,
      _count: undefined,
    },
  })
})

organizations.post('/', requirePermission('canEditOrganizations'), async (c) => {
  const { userId } = getUser(c)
  const body = await c.req.json()

  if (!body.name || !body.code || !body.level) {
    return c.json({ success: false, error: 'Missing required fields: name, code, level' }, 400)
  }

  const org = await prisma.organization.create({
    data: {
      name: body.name,
      code: body.code,
      level: body.level,
      parentId: body.parentId ?? null,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'create',
      entity: 'organization',
      entityId: org.id,
      actor: userId,
      detail: `Created organization ${org.name} (${org.code})`,
      metadata: { name: org.name, code: org.code, level: org.level },
    },
  })

  return c.json({ success: true, data: org }, 201)
})

organizations.put('/:id', requirePermission('canEditOrganizations'), async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)
  const body = await c.req.json()

  const existing = await prisma.organization.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, error: 'Organization not found' }, 404)
  }

  const org = await prisma.organization.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.code !== undefined ? { code: body.code } : {}),
      ...(body.level !== undefined ? { level: body.level } : {}),
      ...(body.parentId !== undefined ? { parentId: body.parentId } : {}),
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'update',
      entity: 'organization',
      entityId: org.id,
      actor: userId,
      detail: `Updated organization ${org.name} (${org.code})`,
      metadata: { before: { name: existing.name, code: existing.code }, after: { name: org.name, code: org.code } },
    },
  })

  return c.json({ success: true, data: org })
})

export default organizations
