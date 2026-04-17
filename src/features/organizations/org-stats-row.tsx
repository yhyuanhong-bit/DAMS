import { useTranslation } from 'react-i18next'

interface OrgStatsRowProps {
  readonly totalUnits: number
  readonly globalCoverage: number | null
  readonly dataAccuracy: number | null
  readonly pendingTransfers: number | null
}

function formatPercent(v: number | null): string {
  return v == null ? '—' : `${v}%`
}

function formatPadded(v: number | null): string {
  return v == null ? '—' : String(v).padStart(2, '0')
}

export function OrgStatsRow({
  totalUnits,
  globalCoverage,
  dataAccuracy,
  pendingTransfers,
}: OrgStatsRowProps) {
  const { t } = useTranslation('organizations')

  return (
    <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-surface-container-low p-4 border-l-2 border-primary-container">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          {t('totalUnits')}
        </div>
        <div className="text-3xl font-headline font-bold text-primary mt-1">
          {totalUnits.toLocaleString()}
        </div>
        <div className="text-primary-fixed text-[10px] mt-1 flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">trending_up</span> {t('thisQuarter')}
        </div>
      </div>
      <div className="bg-surface-container-low p-4 border-l-2 border-outline-variant">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          {t('globalCoverage')}
        </div>
        <div className="text-3xl font-headline font-bold text-on-surface mt-1">
          {formatPercent(globalCoverage)}
        </div>
        <div className="text-outline text-[10px] mt-1">{t('activeTelemetryNodes')}</div>
      </div>
      <div className="bg-surface-container-low p-4 border-l-2 border-tertiary-container">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          {t('dataAccuracy')}
        </div>
        <div className="text-3xl font-headline font-bold text-tertiary mt-1">
          {formatPercent(dataAccuracy)}
        </div>
        <div className="text-tertiary-fixed-dim text-[10px] mt-1">{t('l1AuditVerified')}</div>
      </div>
      <div className="bg-surface-container-low p-4 border-l-2 border-secondary-container">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          {t('pendingTransfers')}
        </div>
        <div className="text-3xl font-headline font-bold text-secondary mt-1">
          {formatPadded(pendingTransfers)}
        </div>
        <div className="text-secondary-fixed text-[10px] mt-1">{t('actionRequired')}</div>
      </div>
    </section>
  )
}
