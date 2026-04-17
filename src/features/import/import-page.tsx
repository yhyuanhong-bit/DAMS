import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { UploadZone } from './upload-zone'
import { PreprocessTelemetry } from './preprocess-telemetry'
import { StagingTable } from './staging-table'
import { AiSuggestionCards } from './ai-suggestion-cards'
import type { StagingRow } from '@/types'

interface UploadSummary {
  readonly batchId: string
  readonly totalRows: number
  readonly ready: number
  readonly autoCorrected: number
  readonly actionRequired: number
}

export function ImportPage() {
  const { t } = useTranslation('import')
  const [currentBatchId, setCurrentBatchId] = useState<string | null>(null)

  const { data } = useQuery({
    queryKey: qk.import.staging(currentBatchId),
    queryFn: () => {
      const params = currentBatchId ? `?batchId=${currentBatchId}` : ''
      return api.get<{ success: boolean; data: readonly StagingRow[] }>(`/api/import/staging${params}`)
    },
  })

  const stagingRows = data?.data ?? []

  const readyCount = stagingRows.filter((r) => r.status === 'ready').length
  const autoCount = stagingRows.filter((r) => r.status === 'auto_corrected').length
  const waitCount = stagingRows.filter((r) => r.status === 'action_required').length
  const totalRows = stagingRows.length
  const validationProgress = totalRows > 0 ? Math.round(((readyCount + autoCount) / totalRows) * 100) : 0

  const handleUploadComplete = useCallback((summary: UploadSummary) => {
    setCurrentBatchId(summary.batchId)
  }, [])

  // Narrow existingServer shape so String() usage below is type-safe.
  interface ExistingServerShape {
    readonly sn?: string
    readonly brand?: string
    readonly model?: string
    readonly status?: string
    readonly mgmtIp?: string | null
    readonly subGroup?: string
    readonly businessGroup?: string
  }

  // Map staging rows to expected format for StagingTable
  const formattedRows = stagingRows.map((row) => {
    const rawRow = row as StagingRow & {
      readonly existingServer?: ExistingServerShape | null
      readonly changedFields?: readonly string[]
    }
    return {
      id: row.id,
      assetId: row.assetId,
      type: row.type,
      location: row.location,
      sourceAlias: row.sourceAlias,
      correctedAlias: row.correctedValue ?? undefined,
      matchPercent: row.matchConfidence ? Math.round(row.matchConfidence * 100) : undefined,
      status: row.status === 'auto_corrected' ? 'auto-corrected' as const : row.status === 'action_required' ? 'action-required' as const : 'ready' as const,
      batchId: row.batchId,
      suggestedMatch: row.suggestedMatch ?? null,
      existingServer: rawRow.existingServer ? {
        sn: rawRow.existingServer.sn ?? '',
        brand: rawRow.existingServer.brand ?? '',
        model: rawRow.existingServer.model ?? '',
        status: rawRow.existingServer.status ?? '',
        mgmtIp: rawRow.existingServer.mgmtIp ?? null,
        subGroup: rawRow.existingServer.subGroup ?? '',
        businessGroup: rawRow.existingServer.businessGroup ?? '',
      } : null,
      changedFields: rawRow.changedFields ?? [],
    }
  })

  // Build suggestions from action_required rows that have suggestedMatch
  const suggestions = stagingRows
    .filter((r) => r.status === 'action_required' && r.suggestedMatch)
    .map((r) => ({
      id: r.id,
      detected: r.sourceAlias,
      matchPercent: r.matchConfidence ? Math.round(r.matchConfidence * 100) : 30,
      target: r.suggestedMatch!,
    }))

  return (
    <div className="p-8 flex gap-8 animate-wipe-in-v">
      <div className="flex-1 space-y-8">
        <section>
          <h2 className="text-3xl font-black font-headline tracking-tighter text-primary">
            {t('dataStagingIngestion')}
          </h2>
          <p className="text-outline text-sm mt-1 max-w-2xl font-body">
            {t('uploadDescription')}
          </p>
        </section>
        <div className="grid grid-cols-12 gap-6">
          <UploadZone onUploadComplete={handleUploadComplete} />
          <PreprocessTelemetry
            validationProgress={validationProgress}
            passCount={readyCount}
            autoCount={autoCount}
            waitCount={waitCount}
            totalRows={totalRows}
          />
        </div>
        <StagingTable rows={formattedRows} batchId={currentBatchId ?? undefined} />
      </div>
      <AiSuggestionCards suggestions={suggestions} stagingRows={stagingRows} />
    </div>
  )
}
