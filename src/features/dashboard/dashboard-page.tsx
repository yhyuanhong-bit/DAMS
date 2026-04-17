import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { KpiCards } from './kpi-cards'
import { PendingActions } from './pending-actions'
import { WorldMap } from './world-map'
import { AnomalyChart } from './anomaly-chart'
import { RecentImportsTable } from './recent-imports-table'
import { SubsidiaryDistribution } from './subsidiary-distribution'
import type { DashboardStats, AnomalyDataPoint, RecentImport, OrgDistribution } from '@/types'

export function DashboardPage() {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const [fabOpen, setFabOpen] = useState(false)
  const { data: statsData } = useQuery({
    queryKey: qk.dashboard.stats(),
    queryFn: () => api.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats'),
  })

  const { data: anomalyData } = useQuery({
    queryKey: qk.dashboard.anomalies(),
    queryFn: () =>
      api.get<{ success: boolean; data: readonly AnomalyDataPoint[] }>('/api/dashboard/anomalies'),
  })

  const { data: importsData } = useQuery({
    queryKey: qk.dashboard.recentImports(),
    queryFn: () =>
      api.get<{ success: boolean; data: readonly RecentImport[] }>('/api/dashboard/recent-imports'),
  })

  const { data: orgData } = useQuery({
    queryKey: qk.dashboard.orgDistribution(),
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

      <PendingActions />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <WorldMap />
        <AnomalyChart data={anomalies} />
      </div>

      <RecentImportsTable imports={imports} />

      <SubsidiaryDistribution data={orgDistribution} />

      {/* Speed-dial FAB */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col-reverse items-center gap-3">
        <button
          onClick={() => setFabOpen((p) => !p)}
          className="flex h-14 w-14 items-center justify-center bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)] hover:brightness-110 active:brightness-90 transition-all duration-150 shadow-[0_4px_16px_rgba(0,229,255,0.25)]"
        >
          <span
            className="material-symbols-outlined text-[24px] transition-transform duration-200"
            style={{ transform: fabOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}
          >
            add
          </span>
        </button>
        {fabOpen && (
          <>
            <button
              onClick={() => { setFabOpen(false); void navigate({ to: '/inventory' }) }}
              className="flex items-center gap-2 px-4 py-2 bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)]/30 text-[var(--color-on-surface)] text-xs font-bold uppercase tracking-wider hover:bg-[var(--color-primary-container)] hover:text-[var(--color-on-primary-container)] transition-colors shadow-lg"
            >
              <span className="material-symbols-outlined text-sm">dns</span>
              New Server
            </button>
            <button
              onClick={() => { setFabOpen(false); void navigate({ to: '/import' }) }}
              className="flex items-center gap-2 px-4 py-2 bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)]/30 text-[var(--color-on-surface)] text-xs font-bold uppercase tracking-wider hover:bg-[var(--color-primary-container)] hover:text-[var(--color-on-primary-container)] transition-colors shadow-lg"
            >
              <span className="material-symbols-outlined text-sm">upload</span>
              Import Data
            </button>
          </>
        )}
      </div>
    </div>
  )
}
