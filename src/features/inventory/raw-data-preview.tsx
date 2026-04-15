import { useTranslation } from 'react-i18next'
import type { Server } from '@/types'

interface RawDataPreviewProps {
  readonly server: Server
}

export function RawDataPreview({ server }: RawDataPreviewProps) {
  const { t } = useTranslation('inventory')

  const rawData = server.originalData ?? {
    sn: server.sn,
    metadata: {
      brand: server.brand,
      model: server.model,
      ingest_timestamp: server.createdAt,
      sanitized: server.sanitized,
    },
    hardware: {
      cpu: server.cpuModel,
      cpu_cores: server.cpuCores,
      memory_tb: server.memoryTotalTb,
      memory_type: server.memoryType,
      storage_tb: server.storageTotalTb,
      storage_type: server.storageType,
      raid: server.storageRaidConfig,
    },
    network: server.networkInterfaces,
    org: {
      sub_group: server.subGroup,
      business_group: server.businessGroup,
      business_division: server.businessDivision,
    },
  }

  return (
    <div className="col-span-1 md:col-span-2 bg-[var(--color-surface-lowest)] p-6 border border-[var(--color-outline-variant)]/20 relative">
      <div className="flex justify-between items-center mb-4">
        <p className="text-[10px] font-bold text-[var(--color-outline-variant)] uppercase tracking-widest">
          {t('rawIngest')}
        </p>
        <span className="text-[9px] font-mono text-[var(--color-outline-variant)]">
          SN: {server.sn}
        </span>
      </div>
      <div
        className="p-4 font-mono text-xs text-[var(--color-on-surface-variant)] leading-relaxed border-l border-[var(--color-primary-container)]/30 overflow-x-auto"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0, 229, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 229, 255, 0.03) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <pre>
          <code>{JSON.stringify(rawData, null, 2)}</code>
        </pre>
      </div>
    </div>
  )
}
