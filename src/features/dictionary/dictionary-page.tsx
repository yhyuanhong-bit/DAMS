import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Fab } from '@/components/ui/fab'
import { DictStatsRow } from './dict-stats-row'
import { AliasRequestTable } from './alias-request-table'
import { ErrorHeatmap } from './error-heatmap'
import { AuditTimeline } from './audit-timeline'
import { IntegrityScore } from './integrity-score'

interface DictData {
  readonly stats: {
    readonly totalMappings: number
    readonly pendingRequests: number
    readonly avgConfidence: number
    readonly recentAdditions: number
  }
  readonly requests: readonly {
    readonly id: string
    readonly proposedAlias: string
    readonly region: string
    readonly requestor: string
    readonly targetStandard: string
    readonly confidence: number
    readonly lowConfidence?: boolean
  }[]
  readonly errors: readonly {
    readonly type: string
    readonly percentage: number
  }[]
  readonly timeline: readonly {
    readonly id: string
    readonly text: string
    readonly highlight: string
    readonly color: string
    readonly time: string
    readonly user: string
  }[]
}

export function DictionaryPage() {
  const { data } = useQuery({
    queryKey: ['dictionary'],
    queryFn: () => api.get<{ success: boolean; data: DictData }>('/api/dictionary'),
  })

  const dictData = data?.data
  if (!dictData) return null

  return (
    <section className="flex-1 overflow-y-auto p-8 animate-wipe-in-v">
      <DictStatsRow
        totalMappings={dictData.stats.totalMappings}
        pendingRequests={dictData.stats.pendingRequests}
        avgConfidence={dictData.stats.avgConfidence}
        recentAdditions={dictData.stats.recentAdditions}
      />
      <div className="flex flex-col lg:flex-row gap-8">
        <AliasRequestTable requests={dictData.requests} />
        <div className="lg:w-1/3 flex flex-col gap-6">
          <ErrorHeatmap errors={dictData.errors} />
          <AuditTimeline events={dictData.timeline} />
          <IntegrityScore />
        </div>
      </div>
      <Fab icon="add" title="Manual Mapping" />
    </section>
  )
}
