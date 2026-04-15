import { Hono } from 'hono'
import { prisma } from '../db.js'
import { authMiddleware, getUser } from '../middleware.js'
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

  return c.json({ success: true, data: rows })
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
}

importRoutes.post('/upload', async (c) => {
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
      // Step 1: Sanitize serial number (IP, memory, storage sanitized at commit time)
      const sanitizedSN = sanitizeSN(row.assetId)

      // Step 2: Fuzzy match brand against Dictionary(category=Brand)
      const brandInput = row.brand ?? row.sourceAlias
      const brandMatch = fuzzyMatch(brandInput, 'Brand', dictEntries)

      // Step 3: Fuzzy match org/dept against Dictionary(category=Dept)
      const orgMatch = row.org ? fuzzyMatch(row.org, 'Dept', dictEntries) : null

      // Step 4: Fuzzy match location against Dictionary(category=Country)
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

      // Step 6: Create StagingRow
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
          committed: false,
        },
      })

      // Step 7: Auto-create AliasRequest for medium-confidence matches (0.60 - 0.85)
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

      return stagingRow
    }),
  )

  await prisma.auditLog.create({
    data: {
      action: 'import',
      entity: 'server',
      actor: userId,
      detail: `Upload batch ${batchId}: ${created.length} rows staged`,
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

importRoutes.post('/commit', async (c) => {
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

      // Step 1: Upsert Server record by SN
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
          originalData: {
            batchId: body.batchId,
            sourceAlias: row.sourceAlias,
            correctedValue: row.correctedValue,
            matchConfidence: row.matchConfidence,
          },
        },
        update: {
          brand,
          originalData: {
            batchId: body.batchId,
            sourceAlias: row.sourceAlias,
            correctedValue: row.correctedValue,
            matchConfidence: row.matchConfidence,
          },
        },
      })

      // Step 2: Create LifecycleEvent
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

      // Step 3: Mark staging row as committed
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

  // Count skipped (action_required rows)
  const actionRequiredRows = await prisma.stagingRow.count({
    where: {
      batchId: body.batchId,
      committed: false,
      status: 'action_required',
    },
  })
  skipped = actionRequiredRows

  // Step 4: Audit log
  await prisma.auditLog.create({
    data: {
      action: 'import',
      entity: 'server',
      actor: userId,
      detail: `Committed batch ${body.batchId}: ${committed} committed, ${skipped} skipped, ${errors.length} errors`,
    },
  })

  return c.json({
    success: true,
    data: { committed, skipped, errors: errors.length, errorDetails: errors },
  })
})

export default importRoutes
