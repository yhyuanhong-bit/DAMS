import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { Server } from '@/types'

interface AssetHeroProps {
  readonly server: Server
}

export function AssetHero({ server }: AssetHeroProps) {
  const { t } = useTranslation('inventory')

  function getStatusLabel(status: Server['status']): string {
    switch (status) {
      case 'active':
        return t('operational')
      case 'maintenance':
        return t('maintenance')
      case 'down':
        return t('offline')
      case 'decommissioned':
        return t('decommissioned')
      case 'staging':
        return t('staging')
      case 'standby':
        return t('standby')
    }
  }

  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Badge variant="operational">NODE-{server.businessGroup}</Badge>
          <span className="text-[10px] border border-[var(--color-outline-variant)] text-[var(--color-outline-variant)] px-2 py-0.5 font-bold tracking-widest uppercase">
            {server.dataCenter?.name ?? 'N/A'}
          </span>
        </div>
        <h1 className="text-5xl font-headline font-bold tracking-tighter text-[var(--color-on-surface)] flex items-center gap-4">
          {server.sn}
          <span className="bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs px-3 py-1 font-black uppercase tracking-[0.2em] self-center">
            {getStatusLabel(server.status)}
          </span>
        </h1>
        <p className="text-[var(--color-outline)] mt-2 font-medium tracking-wide">
          {server.brand} {server.model} | {server.assetTag ?? 'No Asset Tag'} | {server.mgmtIp ?? 'No IP'}
        </p>
      </div>

      <div className="flex gap-3">
        <button className="bg-[var(--color-surface-highest)] hover:bg-[var(--color-on-surface)] hover:text-[var(--color-surface)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 border border-[var(--color-outline-variant)]/30">
          <span className="material-symbols-outlined text-sm">print</span>
          {t('exportTechnical')}
        </button>
        <button className="bg-[var(--color-surface-highest)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-on-secondary)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 border border-[var(--color-outline-variant)]/30">
          <span className="material-symbols-outlined text-sm">build</span>
          {t('initiateMaintenance')}
        </button>
        <button className="bg-[var(--color-error-container)] text-[var(--color-on-error-container)] hover:bg-[var(--color-error)] hover:text-[var(--color-on-error)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">dangerous</span>
          {t('markDecommission')}
        </button>
      </div>
    </div>
  )
}
