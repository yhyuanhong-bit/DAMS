import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { DcHeader } from './dc-header'
import { DcCardFeatured } from './dc-card-featured'
import { DcCardCompact } from './dc-card-compact'
import { DcStagingCard } from './dc-staging-card'
import { DcMapHealth } from './dc-map-health'
import { GlobalTelemetry } from './global-telemetry'
import type { DataCenter } from '@/types'

export function DataCentersPage() {
  const { data } = useQuery({
    queryKey: qk.dataCenters.list(),
    queryFn: () =>
      api.get<{ success: boolean; data: readonly DataCenter[] }>('/api/data-centers'),
  })

  const dataCenters = data?.data ?? []

  // Pick the highest-traffic operational DC as featured
  const operational = dataCenters.filter((dc) => dc.status === 'operational')
  const featured = operational.length > 0
    ? operational.reduce((best, dc) => dc.networkLoad > best.networkLoad ? dc : best, operational[0])
    : null

  const compact = dataCenters.filter((dc) => dc !== featured && dc.status !== 'staging')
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
            activeUnits={featured.serverCount}
            factory={featured.factory}
            building={featured.building}
            floor={featured.floor}
            ownerUnit={featured.ownerOrg?.code ?? featured.ownerUnitCode}
            teamAvatars={[]}
            dataCenter={featured}
            dcId={featured.id}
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
            servers={String(dc.serverCount)}
            ownerUnit={dc.ownerOrg?.code ?? dc.ownerUnitCode}
            dataCenter={dc}
            dcId={dc.id}
          />
        ))}
        {staging.map((dc) => (
          <DcStagingCard
            key={dc.id}
            name={dc.name}
            location={dc.location}
            completionPercent={Math.round(dc.networkLoad * 100)}
            dcId={dc.id}
          />
        ))}
      </div>
      <GlobalTelemetry />
    </div>
  )
}
