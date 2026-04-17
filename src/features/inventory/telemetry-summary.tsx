import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { Progress } from '@/components/ui/progress'
import type { DashboardStats } from '@/types'

export function TelemetrySummary() {
  const { t } = useTranslation('inventory')

  const { data: statsData } = useQuery({
    queryKey: qk.dashboard.stats(),
    queryFn: () => api.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats'),
  })

  const stats = statsData?.data
  const totalServers = stats?.totalServers ?? 0
  const sanitizedCount = stats?.activeServers ?? 0

  const cards = [
    {
      label: t('powerDraw'),
      value: '14.2',
      unit: 'MW',
      progress: 65,
      progressVariant: 'primary' as const,
    },
    {
      label: t('networkLoad'),
      value: '840',
      unit: 'Gbps',
      progress: 42,
      progressVariant: 'warning' as const,
    },
    {
      label: t('sanitizedEntries'),
      value: sanitizedCount.toLocaleString(),
      unit: null,
      isPrimary: true,
      subtitle: `${totalServers.toLocaleString()} ${t('smartSanitizerActive')}`,
    },
    {
      label: t('globalLatency'),
      value: '12',
      unit: 'ms',
      subtitle: t('stdDeviation', { value: '0.4ms' }),
    },
  ]

  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-[var(--color-surface-lowest)] border border-[var(--color-outline-variant)]/10 p-4"
        >
          <div className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase mb-2">
            {card.label}
          </div>
          <div
            className={`text-2xl font-black font-headline ${card.isPrimary ? 'text-[var(--color-primary)]' : 'text-[var(--color-on-surface)]'}`}
          >
            {card.value}
            {card.unit ? (
              <span className="text-xs font-normal text-[var(--color-outline)] ml-1">
                {card.unit}
              </span>
            ) : null}
          </div>
          {card.progress !== undefined ? (
            <div className="mt-2">
              <Progress value={card.progress} variant={card.progressVariant} />
            </div>
          ) : null}
          {card.subtitle ? (
            <div className="mt-1 text-[8px] font-mono text-[var(--color-outline)] uppercase">
              {card.subtitle}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}
