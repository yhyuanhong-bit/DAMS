import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { AssetHero } from './asset-hero'
import { SpecCards } from './spec-cards'
import { RawDataPreview } from './raw-data-preview'
import { LifecycleTimeline } from './lifecycle-timeline'
import { GeolocationCard } from './geolocation-card'
import type { Server, LifecycleEvent } from '@/types'

interface AssetDetailPageProps {
  readonly assetId: string
}

export function AssetDetailPage({ assetId }: AssetDetailPageProps) {
  const { data: serverData, isLoading: serverLoading } = useQuery({
    queryKey: ['server', assetId],
    queryFn: () => api.get<{ success: boolean; data: Server }>(`/api/servers/${assetId}`),
  })

  const { data: lifecycleData } = useQuery({
    queryKey: ['server', assetId, 'lifecycle'],
    queryFn: () =>
      api.get<{ success: boolean; data: readonly LifecycleEvent[] }>(
        `/api/servers/${assetId}/lifecycle`,
      ),
    enabled: !!serverData,
  })

  const server = serverData?.data
  const events = lifecycleData?.data ?? []

  if (serverLoading || !server) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="text-sm text-[var(--color-outline)] uppercase tracking-widest">
          Loading asset data...
        </span>
      </div>
    )
  }

  return (
    <div className="p-8">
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
