import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { AssetHero } from './asset-hero'
import { SpecCards } from './spec-cards'
import { RawDataPreview } from './raw-data-preview'
import { LifecycleTimeline } from './lifecycle-timeline'
import { GeolocationCard } from './geolocation-card'
import type { Server } from '@/types'

interface AssetDetailPageProps {
  readonly assetId: string
}

function isStale(updatedAt: string): boolean {
  const updated = new Date(updatedAt)
  const ninetyDaysAgo = new Date()
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)
  return updated < ninetyDaysAgo
}

function getDaysSinceUpdate(updatedAt: string): number {
  const updated = new Date(updatedAt)
  const now = new Date()
  return Math.floor((now.getTime() - updated.getTime()) / (1000 * 60 * 60 * 24))
}

export function AssetDetailPage({ assetId }: AssetDetailPageProps) {
  const { t } = useTranslation('inventory')
  const { t: tCommon } = useTranslation('common')
  const queryClient = useQueryClient()
  const { data: serverData, isLoading: serverLoading } = useQuery({
    queryKey: qk.servers.detail(assetId),
    queryFn: () => api.get<{ success: boolean; data: Server }>(`/api/servers/${assetId}`),
  })

  const touchMutation = useMutation({
    mutationFn: (sn: string) =>
      api.put<{ success: boolean; data: Server }>(`/api/servers/${sn}/touch`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.servers.all })
    },
  })

  const server = serverData?.data
  const events = server?.lifecycleEvents ?? []

  if (serverLoading || !server) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="text-sm text-[var(--color-outline)] uppercase tracking-widest">
          {tCommon('loadingAssetData')}
        </span>
      </div>
    )
  }

  const stale = isStale(server.updatedAt)
  const daysSince = getDaysSinceUpdate(server.updatedAt)

  return (
    <div className="p-8">
      {stale && (
        <div className="mb-6 flex items-center gap-3 bg-[var(--color-secondary-container)] px-5 py-4 border-l-4 border-[var(--color-secondary)]">
          <span className="material-symbols-outlined text-[var(--color-secondary)]">warning</span>
          <p className="text-sm text-[var(--color-on-secondary-container)] flex-1">
            {t('staleBanner', { days: daysSince })}
          </p>
          <button
            type="button"
            disabled={touchMutation.isPending}
            onClick={() => touchMutation.mutate(server.sn)}
            className="px-4 py-2 bg-[var(--color-secondary)] text-[var(--color-on-secondary)] text-[10px] font-bold uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {touchMutation.isPending ? '...' : t('markAsCurrent')}
          </button>
        </div>
      )}

      <AssetHero server={server} />

      <div className="grid grid-cols-12 gap-4">
        <SpecCards server={server} />
        <LifecycleTimeline events={events} />

        {/* Raw data preview spans full width under specs */}
        <div className="col-span-12 lg:col-span-8">
          <RawDataPreview server={server} />
        </div>
      </div>

      <GeolocationCard server={server} />
    </div>
  )
}
