import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { Fab } from '@/components/ui/fab'
import { KpiCards } from './kpi-cards'
import { WorldMap } from './world-map'
import { AnomalyChart } from './anomaly-chart'
import { RecentImportsTable } from './recent-imports-table'
import { SubsidiaryDistribution } from './subsidiary-distribution'
import type { DashboardStats, AnomalyDataPoint, RecentImport, OrgDistribution } from '@/types'

export function DashboardPage() {
  const { t } = useTranslation('common')
  const { data: statsData } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => api.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats'),
  })

  const { data: anomalyData } = useQuery({
    queryKey: ['dashboard', 'anomalies'],
    queryFn: () =>
      api.get<{ success: boolean; data: readonly AnomalyDataPoint[] }>('/api/dashboard/anomalies'),
  })

  const { data: importsData } = useQuery({
    queryKey: ['dashboard', 'recent-imports'],
    queryFn: () =>
      api.get<{ success: boolean; data: readonly RecentImport[] }>('/api/dashboard/recent-imports'),
  })

  const { data: orgData } = useQuery({
    queryKey: ['dashboard', 'org-distribution'],
    queryFn: () =>
      api.get<{ success: boolean; data: readonly OrgDistribution[] }>(
        '/api/dashboard/org-distribution',
      ),
  })

  const stats = statsData?.data
  const anomalies = anomalyData?.data ?? []
  const imports = importsData?.data ?? []
  const orgDistribution = orgData?.data ?? []

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="text-sm text-[var(--color-outline)] uppercase tracking-widest">
          {t('loadingTelemetry')}
        </span>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-8 max-w-[1600px]">
      <KpiCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <WorldMap />
        <AnomalyChart data={anomalies} />
      </div>

      <RecentImportsTable imports={imports} />

      <SubsidiaryDistribution data={orgDistribution} />

      <Fab icon="add" />
    </div>
  )
}
