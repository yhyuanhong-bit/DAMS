import { useTranslation } from 'react-i18next'

interface DictStatsRowProps {
  readonly totalMappings: number
  readonly pendingRequests: number
  readonly avgConfidence: number
  readonly recentAdditions: number
}

export function DictStatsRow({
  totalMappings,
  pendingRequests,
  avgConfidence,
  recentAdditions,
}: DictStatsRowProps) {
  const { t } = useTranslation('dictionary')

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
      <div className="bg-surface-container-low p-6 border-l-2 border-primary-container">
        <p className="text-outline font-label text-[10px] uppercase tracking-widest mb-2">
          {t('totalMappings')}
        </p>
        <div className="flex items-end justify-between">
          <span className="text-3xl font-headline font-bold text-on-surface">
            {totalMappings.toLocaleString()}
          </span>
          <span className="text-primary text-xs font-mono">{t('today')}</span>
        </div>
      </div>
      <div className="bg-surface-container-low p-6 border-l-2 border-secondary">
        <p className="text-outline font-label text-[10px] uppercase tracking-widest mb-2">
          {t('pendingRequests')}
        </p>
        <div className="flex items-end justify-between">
          <span className="text-3xl font-headline font-bold text-on-surface">
            {pendingRequests.toLocaleString()}
          </span>
          <span className="text-secondary text-xs font-mono">{t('highPriority')}</span>
        </div>
      </div>
      <div className="bg-surface-container-low p-6 border-l-2 border-outline-variant">
        <p className="text-outline font-label text-[10px] uppercase tracking-widest mb-2">
          {t('avgConfidence')}
        </p>
        <div className="flex items-end justify-between">
          <span className="text-3xl font-headline font-bold text-on-surface">
            {avgConfidence}%
          </span>
          <div className="w-16 h-1 bg-outline-variant relative">
            <div
              className="absolute inset-0 bg-primary"
              style={{ width: `${avgConfidence}%` }}
            />
          </div>
        </div>
      </div>
      <div className="bg-surface-container-low p-6 border-l-2 border-primary-container">
        <p className="text-outline font-label text-[10px] uppercase tracking-widest mb-2">
          {t('recentAdditions')}
        </p>
        <div className="flex items-end justify-between">
          <span className="text-3xl font-headline font-bold text-on-surface">
            {recentAdditions}
          </span>
          <span className="text-outline text-xs font-mono">{t('lastHour')}</span>
        </div>
      </div>
    </div>
  )
}
