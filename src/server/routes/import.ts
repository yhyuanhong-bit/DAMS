import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
import { requirePermission } from '../lib/rbac.js'
import { sanitizeSN, fuzzyMatch, clearFuseCache } from '../lib/normalization.js'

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

  // Enrich rows with existing server data for upsert preview
  const enrichedRows = await Promise.all(
    rows.map(async (row) => {
      const existingServer = await prisma.server.findUnique({
        where: { sn: row.assetId.toUpperCase() },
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

      const changedFields: string[] = []
      if (existingServer) {
        const resolvedBrand = row.correctedValue ?? row.sourceAlias
        if (existingServer.brand !== resolvedBrand) changedFields.push('brand')
        if (row.location && row.location !== existingServer.sn) changedFields.push('location')
      }

      return {
        ...row,
        existingServer: existingServer ?? null,
        changedFields,
      }
    }),
  )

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

importRoutes.post('/upload', requirePermission('canImport'), async (c) => {
  const { userId } = getUser(c)
  const body = await c.req.json<{
    batchId?: string
    rows?: readonly UploadRow[]
  }>()

  if (!body.rows || !Array.isArray(body.rows) || body.rows.length === 0) {
    return c.json({ success: false, error: 'rows array is required and must not be empty' }, 400)
  }

  const batchId = body.batchId ?? `BATCH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Date.now()).slice(-3)}`

  // Load full dictionary for fuzzy matching
  const dictEntries = await prisma.dictionary.findMany()

  // Clear fuse cache to pick up any recent dictionary changes
  clearFuseCache()

  const created = await Promise.all(
    body.rows.map(async (row) => {
      // Step 1: Sanitize serial number
      const sanitizedSN = sanitizeSN(row.assetId)

      // Step 2: Fuzzy match brand against Dictionary(category=Brand)
      const brandInput = row.brand ?? row.sourceAlias
      const brandMatch = fuzzyMatch(brandInput, 'Brand', dictEntries)

      // Step 3: Fuzzy match org/dept
      const orgMatch = row.org ? fuzzyMatch(row.org, 'Dept', dictEntries) : null

      // Step 4: Fuzzy match location
      const locationMatch = row.location ? fuzzyMatch(row.location, 'Country', dictEntries) : null

      // Step 5: Determine overall row status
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

      // Step 6: Check if server with this SN already exists (for upsert preview)
      const existingServer = await prisma.server.findUnique({
        where: { sn: sanitizedSN.toUpperCase() },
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

      // Compute changed fields if existing
      const changedFields: string[] = []
      if (existingServer) {
        const resolvedBrand = correctedValue ?? brandInput
        if (existingServer.brand !== resolvedBrand) changedFields.push('brand')
        if (row.model && existingServer.model !== row.model) changedFields.push('model')
        if (row.ip && existingServer.mgmtIp !== row.ip) changedFields.push('mgmtIp')
        const resolvedLocation = locationMatch?.standardVal ?? row.location
        if (resolvedLocation && resolvedLocation !== existingServer.sn) changedFields.push('location')
      }

      // Build hardware data from row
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

      const hasHardwareData = hwEntries.length > 0

      // Step 7: Create StagingRow
      const stagingRow = await prisma.stagingRow.create({
        data: {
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
          hardwareData: hasHardwareData ? Object.fromEntries(hwEntries) : undefined,
          committed: false,
        },
      })

      // Attach upsert metadata (non-persisted, returned in response only)
      const enrichedRow = {
        ...stagingRow,
        existingServer: existingServer ?? null,
        changedFields,
      }

      // Step 8: Auto-create AliasRequest for medium-confidence matches
      for (const match of matches) {
        if (match.status === 'action_required' && match.confidence >= 0.60 && match.standardVal) {
          await prisma.aliasRequest.create({
            data: {
              proposedAlias: match.original,
              targetStandard: match.standardVal,
              confidence: match.confidence,
              requestor: 'SYSTEM_AUTOMATOR',
              region: 'GLOBAL',
              status: 'pending',
            },
          })
        }
      }

      return enrichedRow
    }),
  )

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

importRoutes.post('/commit', requirePermission('canImport'), async (c) => {
  const { userId } = getUser(c)
  const body = await c.req.json<{ batchId?: string }>()

  if (!body.batchId) {
    return c.json({ success: false, error: 'batchId is required' }, 400)
  }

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
      const hw = (row.hardwareData ?? {}) as Record<string, unknown>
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
