import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { organizationCreateSchema, organizationUpdateSchema } from '../schemas.js'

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
      deletedAt: null,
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

organizations.post('/', requirePermission('canEditOrganizations'), zValidator('json', organizationCreateSchema), async (c) => {
  const { userId } = getUser(c)
  const body = c.req.valid('json')

  const org = await prisma.$transaction(async (tx) => {
    const created = await tx.organization.create({
      data: {
        name: body.name,
        code: body.code,
        level: body.level,
        parentId: body.parentId ?? null,
      },
    })
    await tx.auditLog.create({
      data: {
        action: 'create',
        entity: 'organization',
        entityId: created.id,
        actor: userId,
        detail: `Created organization ${created.name} (${created.code})`,
        metadata: { name: created.name, code: created.code, level: created.level },
      },
    })
    return created
  })

  return c.json({ success: true, data: org }, 201)
})

organizations.put('/:id', requirePermission('canEditOrganizations'), zValidator('json', organizationUpdateSchema), async (c) => {
  const id = c.req.param('id')
  const { userId } = getUser(c)
  const body = c.req.valid('json')

  const existing = await prisma.organization.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, error: 'Organization not found' }, 404)
  }

  const org = await prisma.$transaction(async (tx) => {
    const updated = await tx.organization.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.code !== undefined ? { code: body.code } : {}),
        ...(body.level !== undefined ? { level: body.level } : {}),
        ...(body.parentId !== undefined ? { parentId: body.parentId } : {}),
      },
    })
    await tx.auditLog.create({
      data: {
        action: 'update',
        entity: 'organization',
        entityId: updated.id,
        actor: userId,
        detail: `Updated organization ${updated.name} (${updated.code})`,
        metadata: { before: { name: existing.name, code: existing.code }, after: { name: updated.name, code: updated.code } },
      },
    })
    return updated
  })

  return c.json({ success: true, data: org })
})

export default organizations
