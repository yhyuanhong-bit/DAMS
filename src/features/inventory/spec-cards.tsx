import { Progress } from '@/components/ui/progress'
import type { Server } from '@/types'

interface SpecCardsProps {
  readonly server: Server
}

export function SpecCards({ server }: SpecCardsProps) {
  const specs = [
    {
      category: 'Hardware Profile / CPU',
      title: server.cpu,
      detail: `${server.cpuCores} Cores @ Base Clock`,
      utilization: 42,
      utilizationLabel: 'Current Utilization: 42% Active',
      bgIcon: 'memory',
    },
    {
      category: 'Hardware Profile / Memory',
      title: `${server.memoryGb >= 1024 ? `${(server.memoryGb / 1024).toFixed(1)} TB` : `${server.memoryGb} GB`} DDR5`,
      detail: `${Math.ceil(server.memoryGb / 64)} x 64GB RDIMM ECC Registered`,
      utilization: 78,
      utilizationLabel: 'Capacity Used: 78.4% Allocated',
      bgIcon: 'developer_board',
    },
    {
      category: 'Hardware Profile / Storage',
      title: `${server.storageTb} TB ${server.storageType}`,
      detail: `Enterprise Storage (RAID 10)`,
      utilization: 15,
      utilizationLabel: `Available space: ${(server.storageTb * 0.85).toFixed(1)} TB`,
      bgIcon: 'database',
    },
    {
      category: 'Hardware Profile / Network',
      title: '2 x 100GbE QSFP28',
      detail: 'Intel Ethernet Controller E810-CQDA2',
      utilization: 50,
      utilizationLabel: 'Primary: Online | Secondary: Standby',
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
