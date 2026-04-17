import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware } from '../middleware.js'

const dashboard = new Hono()

dashboard.use('/*', authMiddleware)

dashboard.get('/stats', async (c) => {
  const [totalDCs, totalServers, activeServers, standbyServers, downServers, anomalousEvents] =
    await Promise.all([
      prisma.dataCenter.count({ where: { deletedAt: null } }),
      prisma.server.count({ where: { deletedAt: null } }),
      prisma.server.count({ where: { deletedAt: null, status: 'active' } }),
      prisma.server.count({ where: { deletedAt: null, status: 'standby' } }),
      prisma.server.count({ where: { deletedAt: null, status: 'down' } }),
      prisma.auditLog.count({
        where: {
          action: { in: ['delete', 'reject'] },
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ])

  const dataAccuracy = totalServers > 0
    ? Math.round(((totalServers - downServers) / totalServers) * 100 * 10) / 10
    : 0

  return c.json({
    success: true,
    data: {
      totalDataCenters: totalDCs,
      totalServers,
      activeServers,
      standbyServers,
      downServers,
      dataAccuracyPercent: dataAccuracy,
      anomalousEvents,
    },
  })
})

dashboard.get('/anomalies', async (c) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const logs = await prisma.auditLog.findMany({
    where: { createdAt: { gte: since } },
    orderBy: { createdAt: 'asc' },
  })

  const hourlyMap = new Map<string, number>()
  for (const log of logs) {
    const hourKey = new Date(log.createdAt).toISOString().slice(0, 13) + ':00:00.000Z'
    hourlyMap.set(hourKey, (hourlyMap.get(hourKey) ?? 0) + 1)
  }

  const anomalies = Array.from(hourlyMap.entries()).map(([timestamp, count]) => ({
    timestamp,
    count,
  }))

  return c.json({ success: true, data: anomalies })
})

dashboard.get('/recent-imports', async (c) => {
  const batches = await prisma.stagingRow.groupBy({
    by: ['batchId'],
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: 10,
  })

  if (batches.length === 0) {
    return c.json({ success: true, data: [] })
  }

  const batchIds = batches.map((b) => b.batchId)
  // Single query for all rows across the top-10 batches — avoids N+1.
  const allRows = await prisma.stagingRow.findMany({
    where: { batchId: { in: batchIds } },
    select: { batchId: true, status: true, committed: true, createdAt: true },
  })

  const byBatch = new Map<string, typeof allRows>()
  for (const row of allRows) {
    const arr = byBatch.get(row.batchId) ?? []
    arr.push(row)
    byBatch.set(row.batchId, arr)
  }

  const results = batches.map((batch) => {
    const rows = byBatch.get(batch.batchId) ?? []
    const readyCount = rows.filter((r) => r.status === 'ready').length
    const correctedCount = rows.filter((r) => r.status === 'auto_corrected').length
    const actionCount = rows.filter((r) => r.status === 'action_required').length
    const committedCount = rows.filter((r) => r.committed).length
    const earliestDate = rows.length > 0
      ? rows.reduce((min, r) => (r.createdAt < min ? r.createdAt : min), rows[0].createdAt)
      : new Date()

    return {
      batchId: batch.batchId,
      totalRows: batch._count.id,
      ready: readyCount,
      autoCorrected: correctedCount,
      actionRequired: actionCount,
      committed: committedCount,
      createdAt: earliestDate.toISOString(),
    }
  })

  return c.json({ success: true, data: results })
})

dashboard.get('/org-distribution', async (c) => {
  const orgs = await prisma.organization.findMany({
    where: { level: { in: ['Group', 'SubGroup'] } },
    select: { code: true, name: true },
  })

  if (orgs.length === 0) {
    return c.json({ success: true, data: [] })
  }

  const orgCodes = orgs.map((o) => o.code)
  // Pull qualifying rows once; de-dupe per-org with a Set to match original OR semantics.
  const rows = await prisma.server.findMany({
    select: { sn: true, subGroup: true, businessGroup: true, uploaderUnitCode: true },
    where: {
      deletedAt: null,
      OR: [
        { subGroup: { in: orgCodes } },
        { businessGroup: { in: orgCodes } },
        { uploaderUnitCode: { in: orgCodes } },
      ],
    },
  })

  const snsByOrg = new Map<string, Set<string>>()
  for (const row of rows) {
    for (const code of [row.subGroup, row.businessGroup, row.uploaderUnitCode]) {
      if (!orgCodes.includes(code)) continue
      const set = snsByOrg.get(code) ?? new Set<string>()
      set.add(row.sn)
      snsByOrg.set(code, set)
    }
  }

  const distribution = orgs
    .map((org) => ({
      orgCode: org.code,
      orgName: org.name,
      serverCount: snsByOrg.get(org.code)?.size ?? 0,
    }))
    .filter((d) => d.serverCount > 0)

  return c.json({ success: true, data: distribution })
})

export default dashboard
