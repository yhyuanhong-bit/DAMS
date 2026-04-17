import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { cn } from '@/lib/utils'
import type { DashboardStats, DataCenter, OrgNode } from '@/types'

interface InventoryFiltersProps {
  readonly selectedOrg: string | null
  readonly selectedStatus: string | null
  readonly selectedDc: string | null
  readonly stale: boolean
  readonly onOrgChange: (org: string | null) => void
  readonly onStatusChange: (status: string | null) => void
  readonly onDcChange: (dc: string | null) => void
  readonly onStaleChange: (stale: boolean) => void
  readonly onClear: () => void
}

function flattenOrgCodes(nodes: readonly OrgNode[]): readonly { code: string; name: string }[] {
  const result: { code: string; name: string }[] = []
  for (const node of nodes) {
    result.push({ code: node.code, name: node.name })
    if (node.children) {
      result.push(...flattenOrgCodes(node.children))
    }
  }
  return result
}

export function InventoryFilters({
  selectedOrg,
  selectedStatus,
  selectedDc,
  stale,
  onOrgChange,
  onStatusChange,
  onDcChange,
  onStaleChange,
  onClear,
}: InventoryFiltersProps) {
  const { t } = useTranslation('inventory')

  const { data: orgData } = useQuery({
    queryKey: qk.organizations.list(),
    queryFn: () => api.get<{ success: boolean; data: readonly OrgNode[] }>('/api/organizations'),
  })

  const { data: dcData } = useQuery({
    queryKey: qk.dataCenters.list(),
    queryFn: () => api.get<{ success: boolean; data: readonly DataCenter[] }>('/api/data-centers'),
  })

  const { data: statsData } = useQuery({
    queryKey: qk.dashboard.stats(),
    queryFn: () => api.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats'),
  })

  const dataAccuracy = statsData?.data?.dataAccuracyPercent ?? 98.2

  const organizations = orgData?.data ? flattenOrgCodes(orgData.data).filter((o) => o.code !== 'TITAN') : []
  const dataCenters = dcData?.data ?? []

  const STATUSES = [
    { value: 'active', label: t('operational') },
    { value: 'standby', label: t('standby') },
    { value: 'down', label: t('criticalFailure') },
    { value: 'maintenance', label: t('maintenance') },
  ] as const

  return (
    <div className="col-span-3 space-y-6">
      <div className="bg-[var(--color-surface-low)] p-6 space-y-8">
        {/* Organization */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-primary)] uppercase">
            {t('organization')}
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {organizations.map((org) => (
              <label key={org.code} className="flex items-center gap-3 cursor-pointer group">
                <div
                  className={cn(
                    'w-4 h-4 border group-hover:border-[var(--color-primary)] flex items-center justify-center',
                    selectedOrg === org.code
                      ? 'border-[var(--color-primary)]'
                      : 'border-[var(--color-outline)]',
                  )}
                  onClick={() => onOrgChange(selectedOrg === org.code ? null : org.code)}
                >
                  {selectedOrg === org.code ? (
                    <div className="w-2 h-2 bg-[var(--color-primary)]" />
                  ) : null}
                </div>
                <span
                  className={cn(
                    'text-xs font-mono',
                    selectedOrg === org.code
                      ? 'text-[var(--color-on-surface-variant)]'
                      : 'text-[var(--color-outline)]',
                  )}
                >
                  {org.code}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Location */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-primary)] uppercase">
            {t('location')}
          </h3>
          <select
            value={selectedDc ?? ''}
            onChange={(e) => onDcChange(e.target.value || null)}
            className="w-full bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline)]/30 text-xs font-mono py-2 focus:ring-0 focus:border-[var(--color-primary)] text-[var(--color-on-surface)]"
          >
            <option value="">{t('allDataCenters')}</option>
            {dataCenters.map((dc) => (
              <option key={dc.id} value={dc.id}>
                {dc.name}
              </option>
            ))}
          </select>
        </div>

        {/* Node Status */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-primary)] uppercase">
            {t('nodeStatus')}
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {STATUSES.map((status) => (
              <button
                key={status.value}
                onClick={() => onStatusChange(selectedStatus === status.value ? null : status.value)}
                className={cn(
                  'w-full text-left px-3 py-2 text-[10px] font-bold font-headline tracking-widest uppercase transition-colors',
                  selectedStatus === status.value
                    ? 'bg-[var(--color-primary-container)]/10 border-l-2 border-[var(--color-primary-container)] text-[var(--color-primary-container)]'
                    : 'hover:bg-[var(--color-surface-highest)] text-[var(--color-outline)]',
                )}
              >
                {status.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stale Data Filter */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-secondary)] uppercase">
            {t('dataFreshness')}
          </h3>
          <button
            onClick={() => onStaleChange(!stale)}
            className={cn(
              'w-full text-left px-3 py-2 text-[10px] font-bold font-headline tracking-widest uppercase transition-colors flex items-center gap-2',
              stale
                ? 'bg-[var(--color-secondary-container)]/10 border-l-2 border-[var(--color-secondary)] text-[var(--color-secondary)]'
                : 'hover:bg-[var(--color-surface-highest)] text-[var(--color-outline)]',
            )}
          >
            <span className="material-symbols-outlined text-sm">schedule</span>
            {t('staleDataOnly')}
          </button>
        </div>

        <button
          onClick={onClear}
          className="w-full py-3 bg-[var(--color-surface-highest)] text-[var(--color-on-surface)] text-[10px] font-bold font-headline tracking-widest uppercase border border-[var(--color-outline-variant)]/20 hover:border-[var(--color-primary)]/50 transition-all"
        >
          {t('clearAll')}
        </button>
      </div>

      {/* Health Monitor Card */}
      <div className="bg-[var(--color-surface-low)] p-6 border-t-2 border-[var(--color-secondary)]">
        <div className="flex justify-between items-start mb-4">
          <span className="text-[10px] font-bold font-headline tracking-widest text-[var(--color-secondary)] uppercase">
            {t('healthMonitor')}
          </span>
          <span className="material-symbols-outlined text-[var(--color-secondary)] text-lg">bolt</span>
        </div>
        <div className="text-3xl font-black font-headline tracking-tighter text-[var(--color-on-surface)]">
          {dataAccuracy.toFixed(1)}<span className="text-sm font-normal text-[var(--color-outline)] ml-1">%</span>
        </div>
        <p className="text-[10px] text-[var(--color-outline)] uppercase tracking-wider mt-1">
          {t('systemUptime')}
        </p>
      </div>
    </div>
  )
}
