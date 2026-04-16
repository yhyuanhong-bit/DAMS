import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Progress } from '@/components/ui/progress'
import type { DashboardStats } from '@/types'
import { formatNumber } from '@/lib/utils'

interface KpiCardsProps {
  readonly stats: DashboardStats
}

interface KpiCard {
  readonly label: string
  readonly value: string
  readonly subtitle?: string
  readonly subtitleColor?: string
  readonly icon: string
  readonly iconColor: string
  readonly borderColor: string
  readonly showProgress?: boolean
  readonly valueColor?: string
  readonly to?: string
}

export function KpiCards({ stats }: KpiCardsProps) {
  const { t } = useTranslation('dashboard')

  const cards: readonly KpiCard[] = [
    {
      label: t('totalDataCenters'),
      value: formatNumber(stats.totalDataCenters),
      subtitle: t('globalExpansion'),
      subtitleColor: 'text-[var(--color-primary-container)]',
      icon: 'hub',
      iconColor: 'text-[var(--color-primary)]',
      borderColor: 'border-[var(--color-primary)]',
      to: '/data-centers',
    },
    {
      label: t('activeServers'),
      value: formatNumber(stats.activeServers),
      subtitle: t('optimalClusterHealth'),
      subtitleColor: 'text-[var(--color-primary-container)]',
      icon: 'dns',
      iconColor: 'text-[var(--color-primary)]',
      borderColor: 'border-[var(--color-primary)]',
      to: '/inventory',
    },
    {
      label: t('dataAccuracyIndex'),
      value: `${stats.dataAccuracyPercent}%`,
      icon: 'verified',
      iconColor: 'text-[var(--color-secondary)]',
      borderColor: 'border-[var(--color-secondary)]',
      showProgress: true,
    },
    {
      label: t('anomalousEvents'),
      value: String(stats.anomalousEvents),
      subtitle: t('criticalTriageRequired'),
      subtitleColor: 'text-[var(--color-error)]',
      icon: 'warning',
      iconColor: 'text-[var(--color-error)]',
      borderColor: 'border-[var(--color-error)]',
      valueColor: 'text-[var(--color-error)]',
      to: '/dictionary',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 stagger-children">
      {cards.map((card) => {
        const content = (
          <>
            <div className="flex justify-between items-start">
              <p className="text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)]">
                {card.label}
              </p>
              <span className={`material-symbols-outlined ${card.iconColor}`}>{card.icon}</span>
            </div>
            <div className="mt-4">
              <h2
                className={`text-4xl font-headline font-bold tracking-tighter ${card.valueColor ?? 'text-[var(--color-on-surface)]'}`}
              >
                {card.value}
              </h2>
              {card.showProgress ? (
                <div className="flex items-center gap-2 mt-1">
                  <Progress value={stats.dataAccuracyPercent} variant="warning" />
                </div>
              ) : card.subtitle ? (
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-[10px] font-bold font-headline uppercase ${card.subtitleColor}`}>
                    {card.subtitle}
                  </span>
                </div>
              ) : null}
            </div>
          </>
        )

        const baseClass = `bg-[var(--color-surface-low)] p-6 flex flex-col justify-between border-l-4 ${card.borderColor} animate-wipe-in-v`

        return card.to ? (
          <Link
            key={card.label}
            to={card.to}
            className={`${baseClass} hover:bg-[var(--color-surface-highest)] transition-colors`}
          >
            {content}
          </Link>
        ) : (
          <div key={card.label} className={baseClass}>
            {content}
          </div>
        )
      })}
    </div>
  )
}
