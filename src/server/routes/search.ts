import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware } from '../middleware.js'

interface SearchResult {
  readonly id: string
  readonly type: 'server' | 'dataCenter' | 'organization' | 'dictionary'
  readonly title: string
  readonly subtitle: string
  readonly url: string
}

const searchRoutes = new Hono()

searchRoutes.use('/*', authMiddleware)

searchRoutes.get('/', async (c) => {
  const q = c.req.query('q')

  if (!q || q.trim().length === 0) {
    return c.json({
      success: true,
      data: { servers: [], dataCenters: [], organizations: [], dictionary: [] },
    })
  }

  const term = q.trim()

  const [servers, dataCenters, organizations, dictionary] = await Promise.all([
    prisma.server.findMany({
      where: {
        deletedAt: null,
        OR: [
          { sn: { contains: term, mode: 'insensitive' } },
          { brand: { contains: term, mode: 'insensitive' } },
          { model: { contains: term, mode: 'insensitive' } },
          { assetTag: { contains: term, mode: 'insensitive' } },
        ],
      },
      select: { sn: true, brand: true, model: true, status: true },
      take: 5,
    }),
    prisma.dataCenter.findMany({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { location: { contains: term, mode: 'insensitive' } },
          { country: { contains: term, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, location: true, status: true },
      take: 5,
    }),
    prisma.organization.findMany({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { code: { contains: term, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, code: true, level: true },
      take: 5,
    }),
    prisma.dictionary.findMany({
      where: {
        OR: [
          { standardVal: { contains: term, mode: 'insensitive' } },
          { category: { contains: term, mode: 'insensitive' } },
        ],
      },
      select: { id: true, category: true, standardVal: true },
      take: 5,
    }),
  ])

  const serverResults: readonly SearchResult[] = servers.map((s) => ({
    id: s.sn,
    type: 'server' as const,
    title: s.sn,
    subtitle: `${s.brand} ${s.model} - ${s.status}`,
    url: `/inventory/${s.sn}`,
  }))

  const dcResults: readonly SearchResult[] = dataCenters.map((dc) => ({
    id: dc.id,
    type: 'dataCenter' as const,
    title: dc.name,
    subtitle: `${dc.location} - ${dc.status}`,
    url: '/data-centers',
  }))

  const orgResults: readonly SearchResult[] = organizations.map((org) => ({
    id: org.id,
    type: 'organization' as const,
    title: org.name,
    subtitle: `${org.code} - ${org.level}`,
    url: '/organizations',
  }))

  const dictResults: readonly SearchResult[] = dictionary.map((d) => ({
    id: d.id,
    type: 'dictionary' as const,
    title: d.standardVal,
    subtitle: d.category,
    url: '/dictionary',
  }))

  return c.json({
    success: true,
    data: {
      servers: serverResults,
      dataCenters: dcResults,
      organizations: orgResults,
      dictionary: dictResults,
    },
  })
})

export default searchRoutes
