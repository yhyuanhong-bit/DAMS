import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware } from '../middleware.js'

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

export default organizations
