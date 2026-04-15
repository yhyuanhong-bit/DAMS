import type { Server } from '@/types'

interface RawDataPreviewProps {
  readonly server: Server
}

export function RawDataPreview({ server }: RawDataPreviewProps) {
  const rawData = {
    asset_id: server.serialNumber,
    metadata: {
      manufacturer: server.brand,
      ingest_timestamp: server.createdAt,
      firmware_rev: 'V4.2.1-GOLD',
      bios_locked: true,
    },
    physical: {
      form_factor: '1U-BLADE',
      psu_count: 2,
      psu_wattage: 1200,
      thermal_threshold: 85.5,
    },
    tags: server.tags,
  }

  return (
    <div className="col-span-1 md:col-span-2 bg-[var(--color-surface-lowest)] p-6 border border-[var(--color-outline-variant)]/20 relative">
      <div className="flex justify-between items-center mb-4">
        <p className="text-[10px] font-bold text-[var(--color-outline-variant)] uppercase tracking-widest">
          Raw Ingest Schema / JSON Preview
        </p>
        <span className="text-[9px] font-mono text-[var(--color-outline-variant)]">
          UPLOAD_ID: 0x88F22-ALPHA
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
