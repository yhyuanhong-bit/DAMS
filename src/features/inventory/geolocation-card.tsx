import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { Server } from '@/types'

interface GeolocationCardProps {
  readonly server: Server
}

export function GeolocationCard({ server }: GeolocationCardProps) {
  const { t } = useTranslation('inventory')

  const dcName = server.dataCenter?.name ?? t('unknown')
  const dcLocation = server.dataCenter?.location ?? t('unknown')
  const dcBuilding = server.dataCenter?.building ?? ''
  const dcFloor = server.dataCenter?.floor ?? ''

  return (
    <div className="mt-8 bg-[var(--color-surface-low)] h-48 relative overflow-hidden flex items-center justify-center">
      {/* Background pattern overlay */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0, 229, 255, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 229, 255, 0.05) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 text-center">
        <p className="text-[10px] font-bold text-[var(--color-primary-container)] uppercase tracking-widest mb-2">
          {t('geolocation')}
        </p>
        <Link
          to="/data-centers"
          className="text-2xl font-headline font-bold text-[var(--color-on-surface)] tracking-tighter hover:text-[var(--color-primary)] transition-colors"
        >
          {dcName}
        </Link>
        <p className="text-xs text-[var(--color-outline)] mt-1">
          {dcLocation} {dcBuilding ? `-- ${dcBuilding}` : ''} {dcFloor ? `-- ${dcFloor}` : ''}
        </p>
      </div>

      <div className="absolute bottom-4 right-4 bg-[var(--color-primary)] text-[var(--color-on-primary)] px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
        {t('verified')}
      </div>
    </div>
  )
}
