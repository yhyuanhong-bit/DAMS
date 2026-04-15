import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { Fab } from '@/components/ui/fab'
import { DictStatsRow } from './dict-stats-row'
import { AliasRequestTable } from './alias-request-table'
import { ErrorHeatmap } from './error-heatmap'
import { AuditTimeline } from './audit-timeline'
import { IntegrityScore } from './integrity-score'
import type { DictEntry, AliasRequest, AuditLog } from '@/types'

export function DictionaryPage() {
  const { t } = useTranslation('dictionary')

  const { data: entriesData } = useQuery({
    queryKey: ['dictionary', 'entries'],
    queryFn: () => api.get<{ success: boolean; data: readonly DictEntry[] }>('/api/dictionary'),
  })

  const { data: requestsData } = useQuery({
    queryKey: ['dictionary', 'requests'],
    queryFn: () => api.get<{ success: boolean; data: readonly AliasRequest[] }>('/api/dictionary/requests'),
  })

  const { data: auditData } = useQuery({
    queryKey: ['dictionary', 'audit-log'],
    queryFn: () => api.get<{ success: boolean; data: readonly AuditLog[] }>('/api/dictionary/audit-log'),
  })

  const entries = entriesData?.data ?? []
  const requests = requestsData?.data ?? []
  const auditLogs = auditData?.data ?? []

  const pendingRequests = requests.filter((r) => r.status === 'pending')
  const totalAliases = entries.reduce((sum, e) => sum + e.aliasVals.length, 0)
  const avgConfidence = pendingRequests.length > 0
    ? Math.round(pendingRequests.reduce((sum, r) => sum + r.confidence * 100, 0) / pendingRequests.length)
    : 0

  // Build category distribution for error heatmap
  const categoryMap = new Map<string, number>()
  for (const entry of entries) {
    categoryMap.set(entry.category, (categoryMap.get(entry.category) ?? 0) + 1)
  }
  const totalEntries = entries.length || 1
  const errors = Array.from(categoryMap.entries()).map(([type, count]) => ({
    type,
    percentage: Math.round((count / totalEntries) * 100),
  }))

  // Build timeline from audit logs
  const timeline = auditLogs.slice(0, 10).map((log) => ({
    id: log.id,
    text: log.detail ?? log.action,
    highlight: log.entity,
    color: log.action === 'approve' ? 'primary' : log.action === 'reject' ? 'secondary' : 'outline',
    time: new Date(log.createdAt).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    }),
    user: log.actor,
  }))

  // Map requests to the expected format
  const formattedRequests = pendingRequests.map((r) => ({
    id: r.id,
    proposedAlias: r.proposedAlias,
    region: r.region,
    requestor: r.requestor,
    targetStandard: r.targetStandard,
    confidence: Math.round(r.confidence * 100),
  }))

  return (
    <section className="flex-1 overflow-y-auto p-8 animate-wipe-in-v">
      <DictStatsRow
        totalMappings={totalAliases}
        pendingRequests={pendingRequests.length}
        avgConfidence={avgConfidence}
        recentAdditions={entries.length}
      />
      <div className="flex flex-col lg:flex-row gap-8">
        <AliasRequestTable requests={formattedRequests} />
        <div className="lg:w-1/3 flex flex-col gap-6">
          <ErrorHeatmap errors={errors} />
          <AuditTimeline events={timeline} />
          <IntegrityScore />
        </div>
      </div>
      <Fab icon="add" title={t('manualMapping')} />
    </section>
  )
}
