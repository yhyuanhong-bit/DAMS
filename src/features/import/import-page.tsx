import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { UploadZone } from './upload-zone'
import { PreprocessTelemetry } from './preprocess-telemetry'
import { StagingTable } from './staging-table'
import { AiSuggestionCards } from './ai-suggestion-cards'

interface ImportData {
  readonly telemetry: {
    readonly validationProgress: number
    readonly passCount: number
    readonly autoCount: number
    readonly waitCount: number
    readonly totalRows: number
  }
  readonly stagingRows: readonly {
    readonly id: string
    readonly assetId: string
    readonly type: string
    readonly location: string
    readonly sourceAlias: string
    readonly correctedAlias?: string
    readonly matchPercent?: number
    readonly status: 'ready' | 'auto-corrected' | 'action-required'
  }[]
  readonly suggestions: readonly {
    readonly id: string
    readonly detected: string
    readonly matchPercent: number
    readonly target: string
  }[]
}

export function ImportPage() {
  const { data } = useQuery({
    queryKey: ['import'],
    queryFn: () => api.get<{ success: boolean; data: ImportData }>('/api/import'),
  })

  const importData = data?.data
  if (!importData) return null

  return (
    <div className="p-8 flex gap-8 animate-wipe-in-v">
      <div className="flex-1 space-y-8">
        <section>
          <h2 className="text-3xl font-black font-headline tracking-tighter text-primary">
            DATA STAGING &amp; INGESTION
          </h2>
          <p className="text-outline text-sm mt-1 max-w-2xl font-body">
            Upload raw asset telemetry. System will perform fuzzy-logic mapping and auto-correction
            before committing to the primary inventory.
          </p>
        </section>
        <div className="grid grid-cols-12 gap-6">
          <UploadZone />
          <PreprocessTelemetry
            validationProgress={importData.telemetry.validationProgress}
            passCount={importData.telemetry.passCount}
            autoCount={importData.telemetry.autoCount}
            waitCount={importData.telemetry.waitCount}
            totalRows={importData.telemetry.totalRows}
          />
        </div>
        <StagingTable rows={importData.stagingRows} />
      </div>
      <AiSuggestionCards suggestions={importData.suggestions} />
    </div>
  )
}
