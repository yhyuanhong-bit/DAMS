import { useTranslation } from 'react-i18next'
import { Progress } from '@/components/ui/progress'
import type { Server } from '@/types'

interface SpecCardsProps {
  readonly server: Server
}

export function SpecCards({ server }: SpecCardsProps) {
  const { t } = useTranslation('inventory')

  const cpuUtil = server.cpuUtilization ?? 0
  const memUtil = server.memoryUtilization ?? 0
  const storageTb = server.storageTotalTb ?? 0
  const memTb = server.memoryTotalTb ?? 0

  const interfaces = server.networkInterfaces ?? []
  const networkSummary = interfaces.length > 0
    ? interfaces.map((n) => `${n.speed}`).join(' / ')
    : 'N/A'

  const specs = [
    {
      category: t('hardwareProfileCpu'),
      title: server.cpuModel ?? t('unknownCpu'),
      detail: `${server.cpuCores ?? 0} Cores / ${server.cpuThreads ?? 0} Threads @ ${server.cpuClockGhz ?? 0} GHz`,
      utilization: cpuUtil,
      utilizationLabel: t('currentUtilization', { percent: cpuUtil }),
      bgIcon: 'memory',
    },
    {
      category: t('hardwareProfileMemory'),
      title: `${memTb >= 1 ? `${memTb} TB` : `${Math.round(memTb * 1024)} GB`} ${server.memoryType ?? 'DDR'}`,
      detail: server.memoryModules ?? 'N/A',
      utilization: memUtil,
      utilizationLabel: t('capacityUsed', { percent: memUtil }),
      bgIcon: 'developer_board',
    },
    {
      category: t('hardwareProfileStorage'),
      title: `${storageTb} TB ${server.storageType ?? t('unknown')}`,
      detail: `${server.storageRaidConfig ?? 'N/A'} Configuration`,
      utilization: 15,
      utilizationLabel: t('availableSpace', { amount: (storageTb * 0.85).toFixed(1) }),
      bgIcon: 'database',
    },
    {
      category: t('hardwareProfileNetwork'),
      title: networkSummary,
      detail: interfaces.map((n) => `${n.name}: ${n.ip}`).join(' | ') || t('noInterfaces'),
      utilization: 50,
      utilizationLabel: t('primaryOnline'),
      bgIcon: 'hub',
      showDualBar: true,
    },
  ]

  return (
    <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
      {specs.map((spec) => (
        <div
          key={spec.category}
          className="bg-[var(--color-surface-low)] p-6 border-l-2 border-[var(--color-primary-container)] relative overflow-hidden group"
        >
          <div className="absolute right-[-10px] top-[-10px] opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-8xl">{spec.bgIcon}</span>
          </div>
          <p className="text-[10px] font-bold text-[var(--color-outline-variant)] uppercase tracking-widest mb-4">
            {spec.category}
          </p>
          <h3 className="text-2xl font-headline font-bold text-[var(--color-primary)] mb-1">
            {spec.title}
          </h3>
          <p className="text-sm text-[var(--color-on-surface-variant)]">{spec.detail}</p>
          <div className="mt-4">
            {spec.showDualBar ? (
              <div className="flex gap-1">
                <div className="h-1 w-full bg-[var(--color-primary-container)]" />
                <div className="h-1 w-full bg-[var(--color-surface-highest)]" />
              </div>
            ) : (
              <Progress value={spec.utilization} variant="primary" />
            )}
          </div>
          <p className="text-[10px] text-[var(--color-outline)] mt-2 uppercase tracking-tighter">
            {spec.utilizationLabel}
          </p>
        </div>
      ))}
    </div>
  )
}
