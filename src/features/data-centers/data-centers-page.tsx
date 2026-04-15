import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { DcHeader } from './dc-header'
import { DcCardFeatured } from './dc-card-featured'
import { DcCardCompact } from './dc-card-compact'
import { DcStagingCard } from './dc-staging-card'
import { DcMapHealth } from './dc-map-health'
import { GlobalTelemetry } from './global-telemetry'

interface DataCenterItem {
  readonly id: string
  readonly name: string
  readonly status: string
  readonly location: string
  readonly activeUnits: number
  readonly factory: string
  readonly building?: string
  readonly floor?: string
  readonly ownerUnit: string
  readonly servers?: string
  readonly teamAvatars?: readonly string[]
  readonly completionPercent?: number
  readonly featured: boolean
}

export function DataCentersPage() {
  const { data } = useQuery({
    queryKey: ['data-centers'],
    queryFn: () =>
      api.get<{ success: boolean; data: readonly DataCenterItem[] }>('/api/data-centers'),
  })

  const dataCenters = data?.data ?? []
  const featured = dataCenters.find((dc) => dc.featured)
  const compact = dataCenters.filter((dc) => !dc.featured && dc.status !== 'staging')
  const staging = dataCenters.filter((dc) => dc.status === 'staging')

  return (
    <div className="p-12 max-w-7xl animate-wipe-in-v">
      <DcHeader />
      <div className="grid grid-cols-12 gap-8 stagger-children">
        {featured && (
          <DcCardFeatured
            name={featured.name}
            location={featured.location}
            status={featured.status}
            activeUnits={featured.activeUnits}
            factory={featured.factory}
            building={featured.building ?? ''}
            floor={featured.floor ?? ''}
            ownerUnit={featured.ownerUnit}
            teamAvatars={featured.teamAvatars ?? []}
          />
        )}
        <DcMapHealth />
        {compact.map((dc) => (
          <DcCardCompact
            key={dc.id}
            name={dc.name}
            location={dc.location}
            status={dc.status}
            factory={dc.factory}
            servers={dc.servers ?? String(dc.activeUnits)}
            ownerUnit={dc.ownerUnit}
          />
        ))}
        {staging.map((dc) => (
          <DcStagingCard
            key={dc.id}
            name={dc.name}
            location={dc.location}
            completionPercent={dc.completionPercent ?? 0}
          />
        ))}
      </div>
      <GlobalTelemetry />
    </div>
  )
}
