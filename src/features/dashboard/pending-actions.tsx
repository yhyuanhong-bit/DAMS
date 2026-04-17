import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import type { AliasRequest, StagingRow, RecentImport } from '@/types'

interface ActionCard {
  readonly count: number
  readonly icon: string
  readonly label: string
  readonly borderColor: string
  readonly iconColor: string
  readonly to: string
  readonly search?: Record<string, string>
}

export function PendingActions() {
  const { t } = useTranslation('dashboard')

  const { data: requestsData } = useQuery({
    queryKey: qk.pendingActions.requests(),
    queryFn: () =>
      api.get<{ success: boolean; data: readonly AliasRequest[] }>('/api/dictionary/requests'),
  })

  const { data: stagingData } = useQuery({
    queryKey: qk.pendingActions.staging(),
    queryFn: () =>
      api.get<{ success: boolean; data: readonly StagingRow[]; meta?: { total?: number } }>(
        '/api/import/staging',
      ),
  })

  const { data: staleData } = useQuery({
    queryKey: qk.pendingActions.stale(),
    queryFn: () => api.get<{ success: boolean; data: { count: number } }>('/api/servers/stale'),
  })

  const { data: importsData } = useQuery({
    queryKey: qk.pendingActions.activeImports(),
    queryFn: () =>
      api.get<{ success: boolean; data: readonly RecentImport[] }>('/api/dashboard/recent-imports'),
  })

  const pendingRequests =
    requestsData?.data?.filter((r) => r.status === 'pending').length ?? 0
  const actionRequiredRows =
    stagingData?.data?.filter((r) => r.status === 'action_required').length ?? 0
  const staleCount = staleData?.data?.count ?? 0
  const activeImports =
    importsData?.data?.filter((r) => r.actionRequired > 0 || r.committed < r.totalRows).length ?? 0

  const cards: readonly ActionCard[] = [
    {
      count: pendingRequests,
      icon: 'assignment',
      label: t('pendingAliasApprovals'),
      borderColor: 'border-[var(--color-primary)]',
      iconColor: 'text-[var(--color-primary)]',
      to: '/dictionary',
      search: { tab: 'requests' },
    },
    {
      count: actionRequiredRows,
      icon: 'error_outline',
      label: t('importActionRequired'),
      borderColor: 'border-[var(--color-secondary)]',
      iconColor: 'text-[var(--color-secondary)]',
      to: '/import',
    },
    {
      count: staleCount,
      icon: 'update',
      label: t('staleAssets'),
      borderColor: 'border-[var(--color-error)]',
      iconColor: 'text-[var(--color-error)]',
      to: '/inventory',
      search: { stale: 'true' },
    },
    {
      count: activeImports,
      icon: 'download',
      label: t('activeImports'),
      borderColor: 'border-[var(--color-tertiary,var(--color-secondary))]',
      iconColor: 'text-[var(--color-tertiary,var(--color-secondary))]',
      to: '/import',
    },
  ]

  return (
    <div>
      <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase mb-4">
        {t('pendingActions')}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            search={card.search ?? {}}
            className={`bg-[var(--color-surface-low)] p-5 border-l-4 ${card.borderColor} hover:bg-[var(--color-surface-highest)] transition-colors group`}
          >
            <div className="flex justify-between items-start">
              <span className={`material-symbols-outlined ${card.iconColor} text-lg`}>
                {card.icon}
              </span>
              <span className="material-symbols-outlined text-sm text-[var(--color-outline)] opacity-0 group-hover:opacity-100 transition-opacity">
                arrow_forward
              </span>
            </div>
            <div className="mt-3">
              <h2 className="text-3xl font-headline font-bold tracking-tighter text-[var(--color-on-surface)]">
                {card.count}
              </h2>
              <p className="text-[10px] font-bold font-headline uppercase tracking-widest text-[var(--color-outline)] mt-1">
                {card.label}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
