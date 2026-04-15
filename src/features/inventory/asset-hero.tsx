import { Badge } from '@/components/ui/badge'
import type { Server } from '@/types'

interface AssetHeroProps {
  readonly server: Server
}

function getStatusLabel(status: Server['status']): string {
  switch (status) {
    case 'active':
      return 'OPERATIONAL'
    case 'maintenance':
      return 'MAINTENANCE'
    case 'inactive':
      return 'OFFLINE'
    case 'decommissioned':
      return 'DECOMMISSIONED'
    case 'staging':
      return 'STAGING'
    case 'pending':
      return 'PENDING'
  }
}

export function AssetHero({ server }: AssetHeroProps) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Badge variant="operational">NODE-CLUSTER-{server.rack}</Badge>
          <span className="text-[10px] border border-[var(--color-outline-variant)] text-[var(--color-outline-variant)] px-2 py-0.5 font-bold tracking-widest uppercase">
            DC-{server.dataCenterName}
          </span>
        </div>
        <h1 className="text-5xl font-headline font-bold tracking-tighter text-[var(--color-on-surface)] flex items-center gap-4">
          {server.serialNumber}
          <span className="bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs px-3 py-1 font-black uppercase tracking-[0.2em] self-center">
            {getStatusLabel(server.status)}
          </span>
        </h1>
        <p className="text-[var(--color-outline)] mt-2 font-medium tracking-wide">
          {server.brand} {server.model} | Rack {server.rack} | Position {server.rackUnit}
        </p>
      </div>

      <div className="flex gap-3">
        <button className="bg-[var(--color-surface-highest)] hover:bg-[var(--color-on-surface)] hover:text-[var(--color-surface)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 border border-[var(--color-outline-variant)]/30">
          <span className="material-symbols-outlined text-sm">print</span>
          Export Technical Sheet
        </button>
        <button className="bg-[var(--color-surface-highest)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-on-secondary)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 border border-[var(--color-outline-variant)]/30">
          <span className="material-symbols-outlined text-sm">build</span>
          Initiate Maintenance
        </button>
        <button className="bg-[var(--color-error-container)] text-[var(--color-on-error-container)] hover:bg-[var(--color-error)] hover:text-[var(--color-on-error)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">dangerous</span>
          Mark for Decommission
        </button>
      </div>
    </div>
  )
}
