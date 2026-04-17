import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { sanitizeSN, fuzzyMatch, clearFuseCache } from '../lib/normalization.js'
import { importCommitSchema, importUploadSchema } from '../schemas.js'

const importRoutes = new Hono()

importRoutes.use('/*', authMiddleware)

importRoutes.get('/staging', async (c) => {
  const batchId = c.req.query('batchId')
  const status = c.req.query('status')

  const where: Record<string, unknown> = {}
  if (batchId) where.batchId = batchId
  if (status) where.status = status

  const rows = await prisma.stagingRow.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })

  // Batch-load matching servers in a single query to avoid N+1.
  const snSet = Array.from(new Set(rows.map((r) => r.assetId.toUpperCase())))
  const existingServers = await prisma.server.findMany({
    where: { sn: { in: snSet } },
    select: {
      sn: true,
      brand: true,
      model: true,
      status: true,
      mgmtIp: true,
      subGroup: true,
      businessGroup: true,
    },
  })
  const serverBySn = new Map(existingServers.map((s) => [s.sn, s]))

  const enrichedRows = rows.map((row) => {
    const existingServer = serverBySn.get(row.assetId.toUpperCase()) ?? null
    const changedFields: string[] = []
    if (existingServer) {
      const resolvedBrand = row.correctedValue ?? row.sourceAlias
      if (existingServer.brand !== resolvedBrand) changedFields.push('brand')
      if (row.location && row.location !== existingServer.sn) changedFields.push('location')
    }
    return { ...row, existingServer, changedFields }
  })

  return c.json({ success: true, data: enrichedRows })
})

interface UploadRow {
  readonly assetId: string
  readonly type: string
  readonly location: string
  readonly sourceAlias: string
  readonly brand?: string
  readonly model?: string
  readonly ip?: string
  readonly org?: string
  readonly memory?: string
  readonly storage?: string
  readonly cpuModel?: string
  readonly cpuCores?: string | number
  readonly cpuThreads?: string | number
  readonly cpuClockGhz?: string | number
  readonly memoryTotalTb?: string | number
  readonly memoryType?: string
  readonly memoryModules?: string
  readonly storageTotalTb?: string | number
  readonly storageType?: string
  readonly storageRaidConfig?: string
}

importRoutes.post('/upload', requirePermission('canImport'), zValidator('json', importUploadSchema), async (c) => {
  const { userId } = getUser(c)
  const validated = c.req.valid('json')
  const body = { batchId: validated.batchId, rows: validated.rows as unknown as readonly UploadRow[] }

  const batchId = body.batchId ?? `BATCH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Date.now()).slice(-3)}`

  // Load full dictionary once for fuzzy matching
  const dictEntries = await prisma.dictionary.findMany()
  clearFuseCache()

  // Pre-compute all derived values for each row (no DB I/O).
  interface PreparedRow {
    readonly stagingData: {
      batchId: string
      assetId: string
      type: string
      location: string
      sourceAlias: string
      status: string
      correctedValue: string | null
      originalValue: string | null
      matchConfidence: number | null
      suggestedMatch: string | null
      hardwareData: Record<string, string | number> | undefined
      committed: false
    }
    readonly aliasRequests: Array<{
      proposedAlias: string
      targetStandard: string
      confidence: number
      requestor: string
      region: string
      status: string
    }>
  }

  // Chunked processing: yield to the event loop every CHUNK_SIZE rows so a
  // large upload doesn't block other API requests for seconds. Proper queue
  // (BullMQ/pg-boss) is a future improvement — tracked in docs/audit/FIX-PLAN.md.
  const CHUNK_SIZE = 500
  const prepared: PreparedRow[] = []
  for (let i = 0; i < body.rows.length; i += CHUNK_SIZE) {
    const chunk = body.rows.slice(i, i + CHUNK_SIZE)
    for (const row of chunk) {
    const sanitizedSN = sanitizeSN(row.assetId)
    const brandInput = row.brand ?? row.sourceAlias
    const brandMatch = fuzzyMatch(brandInput, 'Brand', dictEntries)
    const orgMatch = row.org ? fuzzyMatch(row.org, 'Dept', dictEntries) : null
    const locationMatch = row.location ? fuzzyMatch(row.location, 'Country', dictEntries) : null

    const matches = [brandMatch, orgMatch, locationMatch].filter(Boolean) as Array<{
      status: string
      confidence: number
      standardVal: string | null
      original: string
    }>

    const hasActionRequired = matches.some((m) => m.status === 'action_required')
    const hasAutoCorrected = matches.some((m) => m.status === 'auto_corrected')

    let overallStatus: string
    let correctedValue: string | null = null
    let originalValue: string | null = null
    let matchConfidence: number | null = null
    let suggestedMatch: string | null = null

    if (hasActionRequired) {
      overallStatus = 'action_required'
      const actionMatch = matches.find((m) => m.status === 'action_required')
      if (actionMatch) {
        originalValue = actionMatch.original
        matchConfidence = actionMatch.confidence
        suggestedMatch = actionMatch.standardVal
      }
    } else if (hasAutoCorrected) {
      overallStatus = 'auto_corrected'
      const autoMatch = matches.find((m) => m.status === 'auto_corrected')
      if (autoMatch) {
        correctedValue = autoMatch.standardVal
        originalValue = autoMatch.original
        matchConfidence = autoMatch.confidence
      }
    } else {
      overallStatus = 'ready'
      matchConfidence = brandMatch.confidence
    }

    const hwEntries: Array<[string, string | number]> = []
    if (row.cpuModel) hwEntries.push(['cpuModel', String(row.cpuModel)])
    if (row.cpuCores) hwEntries.push(['cpuCores', Number(row.cpuCores)])
    if (row.cpuThreads) hwEntries.push(['cpuThreads', Number(row.cpuThreads)])
    if (row.cpuClockGhz) hwEntries.push(['cpuClockGhz', Number(row.cpuClockGhz)])
    if (row.memoryTotalTb) hwEntries.push(['memoryTotalTb', Number(row.memoryTotalTb)])
    if (row.memoryType) hwEntries.push(['memoryType', String(row.memoryType)])
    if (row.memoryModules) hwEntries.push(['memoryModules', String(row.memoryModules)])
    if (row.storageTotalTb) hwEntries.push(['storageTotalTb', Number(row.storageTotalTb)])
    if (row.storageType) hwEntries.push(['storageType', String(row.storageType)])
    if (row.storageRaidConfig) hwEntries.push(['storageRaidConfig', String(row.storageRaidConfig)])

    const aliasRequests = matches
      .filter((m) => m.status === 'action_required' && m.confidence >= 0.6 && m.standardVal)
      .map((m) => ({
        proposedAlias: m.original,
        targetStandard: m.standardVal as string,
        confidence: m.confidence,
        requestor: 'SYSTEM_AUTOMATOR',
        region: 'GLOBAL',
        status: 'pending',
      }))

    prepared.push({
      stagingData: {
        batchId,
        assetId: sanitizedSN,
        type: row.type || 'Server',
        location: locationMatch?.standardVal ?? row.location,
        sourceAlias: brandInput,
        status: overallStatus,
        correctedValue,
        originalValue,
        matchConfidence,
        suggestedMatch,
        hardwareData: hwEntries.length > 0 ? Object.fromEntries(hwEntries) : undefined,
        committed: false,
      },
      aliasRequests,
    })
    }
    // Yield to the event loop between chunks so other requests can proceed
    // during a large upload. Using setImmediate (not setTimeout 0) for minimal
    // latency and to land after I/O callbacks.
    if (i + CHUNK_SIZE < body.rows.length) {
      await new Promise<void>((resolve) => setImmediate(resolve))
    }
  }

  // Batch-insert staging rows and alias requests in a single transaction.
  const aliasRequestsFlat = prepared.flatMap((p) => p.aliasRequests)
  await prisma.$transaction([
    prisma.stagingRow.createMany({ data: prepared.map((p) => p.stagingData) }),
    ...(aliasRequestsFlat.length > 0
      ? [prisma.aliasRequest.createMany({ data: aliasRequestsFlat })]
      : []),
  ])

  // Fetch the rows we just inserted for response summary.
  const created = await prisma.stagingRow.findMany({
    where: { batchId },
    orderBy: { createdAt: 'asc' },
  })

  await prisma.auditLog.create({
    data: {
      action: 'import',
      entity: 'staging',
      actor: userId,
      detail: `Upload batch ${batchId}: ${created.length} rows staged`,
      metadata: {
        batchId,
        totalRows: created.length,
        ready: created.filter((r) => r.status === 'ready').length,
        autoCorrected: created.filter((r) => r.status === 'auto_corrected').length,
        actionRequired: created.filter((r) => r.status === 'action_required').length,
      },
    },
  })

  return c.json({
    success: true,
    data: {
      batchId,
      totalRows: created.length,
      ready: created.filter((r) => r.status === 'ready').length,
      autoCorrected: created.filter((r) => r.status === 'auto_corrected').length,
      actionRequired: created.filter((r) => r.status === 'action_required').length,
    },
  }, 201)
})

importRoutes.put('/staging/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()

  const existing = await prisma.stagingRow.findUnique({ where: { id } })
  if (!existing) {
    return c.json({ success: false, error: 'Staging row not found' }, 404)
  }

  const row = await prisma.stagingRow.update({
    where: { id },
    data: {
      ...(body.correctedValue !== undefined ? { correctedValue: body.correctedValue } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.matchConfidence !== undefined ? { matchConfidence: body.matchConfidence } : {}),
    },
  })

  return c.json({ success: true, data: row })
})

importRoutes.post('/commit', requirePermission('canImport'), zValidator('json', importCommitSchema), async (c) => {
  const { userId } = getUser(c)
  const body = c.req.valid('json')

  const rows = await prisma.stagingRow.findMany({
    where: {
      batchId: body.batchId,
      committed: false,
      status: { in: ['ready', 'auto_corrected'] },
    },
  })

  if (rows.length === 0) {
    return c.json({ success: false, error: 'No committable rows found for this batch' }, 400)
  }

  let committed = 0
  let skipped = 0
  const errors: string[] = []

  for (const row of rows) {
    try {
      const sn = row.assetId.toUpperCase()
      const brand = row.correctedValue ?? row.sourceAlias

      // Extract hardware data from staging row
      interface HardwareData {
        cpuModel?: string | number | null
        cpuCores?: string | number | null
        cpuThreads?: string | number | null
        cpuClockGhz?: string | number | null
        memoryTotalTb?: string | number | null
        memoryType?: string | number | null
        memoryModules?: string | number | null
        storageTotalTb?: string | number | null
        storageType?: string | number | null
        storageRaidConfig?: string | number | null
      }
      const hw: HardwareData = (row.hardwareData ?? {}) as HardwareData
      const hwFields = {
        ...(hw.cpuModel != null ? { cpuModel: String(hw.cpuModel) } : {}),
        ...(hw.cpuCores != null ? { cpuCores: Number(hw.cpuCores) } : {}),
        ...(hw.cpuThreads != null ? { cpuThreads: Number(hw.cpuThreads) } : {}),
        ...(hw.cpuClockGhz != null ? { cpuClockGhz: Number(hw.cpuClockGhz) } : {}),
        ...(hw.memoryTotalTb != null ? { memoryTotalTb: Number(hw.memoryTotalTb) } : {}),
        ...(hw.memoryType != null ? { memoryType: String(hw.memoryType) } : {}),
        ...(hw.memoryModules != null ? { memoryModules: String(hw.memoryModules) } : {}),
        ...(hw.storageTotalTb != null ? { storageTotalTb: Number(hw.storageTotalTb) } : {}),
        ...(hw.storageType != null ? { storageType: String(hw.storageType) } : {}),
        ...(hw.storageRaidConfig != null ? { storageRaidConfig: String(hw.storageRaidConfig) } : {}),
      }

      await prisma.server.upsert({
        where: { sn },
        create: {
          sn,
          brand,
          model: 'Imported',
          subGroup: 'CENTRAL-IT',
          businessGroup: 'CLOUD-INFRA',
          businessDivision: 'HOSTING',
          uploaderUnitCode: 'HOSTING',
          status: 'active',
          ...hwFields,
          originalData: {
            batchId: body.batchId,
            sourceAlias: row.sourceAlias,
            correctedValue: row.correctedValue,
            matchConfidence: row.matchConfidence,
          },
        },
        update: {
          brand,
          ...hwFields,
          originalData: {
            batchId: body.batchId,
            sourceAlias: row.sourceAlias,
            correctedValue: row.correctedValue,
            matchConfidence: row.matchConfidence,
          },
        },
      })

      await prisma.lifecycleEvent.create({
        data: {
          serverId: sn,
          event: row.status === 'auto_corrected' ? 'Asset Import (Auto-Corrected)' : 'Asset Import',
          actor: userId,
          detail: row.correctedValue
            ? `Imported with correction: "${row.sourceAlias}" -> "${row.correctedValue}" (confidence: ${row.matchConfidence})`
            : `Imported from batch ${body.batchId}`,
        },
      })

      await prisma.stagingRow.update({
        where: { id: row.id },
        data: { committed: true },
      })

      committed++
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      errors.push(`Row ${row.assetId}: ${message}`)
    }
  }

  const actionRequiredRows = await prisma.stagingRow.count({
    where: {
      batchId: body.batchId,
      committed: false,
      status: 'action_required',
    },
  })
  skipped = actionRequiredRows

  await prisma.auditLog.create({
    data: {
      action: 'commit',
      entity: 'staging',
      actor: userId,
      detail: `Committed batch ${body.batchId}: ${committed} committed, ${skipped} skipped, ${errors.length} errors`,
      metadata: { batchId: body.batchId, committed, skipped, errors: errors.length },
    },
  })

  return c.json({
    success: true,
    data: { committed, skipped, errors: errors.length, errorDetails: errors },
  })
})

export default importRoutes
