import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import type { DataCenter } from '@/types'

interface RegionMarker {
  readonly name: string
  readonly status: 'online' | 'maintenance'
  readonly x: string
  readonly y: string
}

const COUNTRY_COORDS: Record<string, { x: number; y: number }> = {
  'US': { x: 20, y: 35 },
  'USA': { x: 20, y: 35 },
  'United States': { x: 20, y: 35 },
  'CA': { x: 18, y: 28 },
  'Canada': { x: 18, y: 28 },
  'TW': { x: 78, y: 45 },
  'Taiwan': { x: 78, y: 45 },
  'JP': { x: 82, y: 38 },
  'Japan': { x: 82, y: 38 },
  'CN': { x: 73, y: 40 },
  'China': { x: 73, y: 40 },
  'DE': { x: 50, y: 30 },
  'Germany': { x: 50, y: 30 },
  'GB': { x: 47, y: 28 },
  'United Kingdom': { x: 47, y: 28 },
  'FR': { x: 48, y: 32 },
  'France': { x: 48, y: 32 },
  'SG': { x: 74, y: 58 },
  'Singapore': { x: 74, y: 58 },
  'AU': { x: 82, y: 72 },
  'Australia': { x: 82, y: 72 },
  'IN': { x: 68, y: 48 },
  'India': { x: 68, y: 48 },
  'BR': { x: 32, y: 65 },
  'Brazil': { x: 32, y: 65 },
  'KR': { x: 80, y: 38 },
  'South Korea': { x: 80, y: 38 },
  'NL': { x: 49, y: 29 },
  'Netherlands': { x: 49, y: 29 },
}

function dcToMarker(dc: DataCenter, idx: number): RegionMarker {
  const coords = COUNTRY_COORDS[dc.country] ?? { x: 50 + idx * 5, y: 50 }
  return {
    name: dc.name,
    status: dc.status === 'operational' ? 'online' : 'maintenance',
    x: `${coords.x}%`,
    y: `${coords.y}%`,
  }
}

export function WorldMap() {
  const { t } = useTranslation('dashboard')
  const [viewMode, setViewMode] = useState<'satellite' | 'vector'>('vector')

  const { data: dcData } = useQuery({
    queryKey: ['data-centers'],
    queryFn: () => api.get<{ success: boolean; data: readonly DataCenter[] }>('/api/data-centers'),
  })

  const REGIONS: readonly RegionMarker[] = useMemo(() => {
    const dcs = dcData?.data ?? []
    if (dcs.length === 0) {
      return [
        { name: 'NA_EAST_01', status: 'online' as const, x: '25%', y: '35%' },
        { name: 'EU_WEST_04', status: 'online' as const, x: '48%', y: '30%' },
        { name: 'APAC_SOUTH_02', status: 'maintenance' as const, x: '75%', y: '55%' },
      ]
    }
    return dcs.map((dc, i) => dcToMarker(dc, i))
  }, [dcData])

  return (
    <div className="lg:col-span-2 bg-[var(--color-surface-low)] min-h-[500px] flex flex-col overflow-hidden group">
      <div className="p-6 flex justify-between items-center border-b border-[var(--color-outline-variant)]/10">
        <div>
          <h3 className="text-sm font-headline font-bold text-[var(--color-on-surface)] uppercase tracking-wider">
            {t('globalAssetDistribution')}
          </h3>
          <p className="text-[10px] text-[var(--color-outline)] uppercase tracking-widest">
            {t('realTimeNodeTelemetry')}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('satellite')}
            className={`px-3 py-1 text-[10px] font-bold uppercase tracking-tighter transition-colors ${
              viewMode === 'satellite'
                ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                : 'bg-[var(--color-surface-highest)] hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)]'
            }`}
          >
            {t('satellite')}
          </button>
          <button
            onClick={() => setViewMode('vector')}
            className={`px-3 py-1 text-[10px] font-bold uppercase tracking-tighter transition-colors ${
              viewMode === 'vector'
                ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                : 'bg-[var(--color-surface-highest)] hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)]'
            }`}
          >
            {t('vector')}
          </button>
        </div>
      </div>

      <div className="flex-1 relative bg-[var(--color-surface-lowest)] opacity-80 group-hover:opacity-100 transition-all duration-700">
        {/* SVG world map */}
        <svg
          viewBox="0 0 800 400"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Grid lines */}
          {Array.from({ length: 9 }, (_, i) => (
            <line
              key={`h-${i}`}
              x1="0"
              y1={(i + 1) * 40}
              x2="800"
              y2={(i + 1) * 40}
              stroke="var(--color-outline-variant)"
              strokeOpacity="0.1"
            />
          ))}
          {Array.from({ length: 19 }, (_, i) => (
            <line
              key={`v-${i}`}
              x1={(i + 1) * 40}
              y1="0"
              x2={(i + 1) * 40}
              y2="400"
              stroke="var(--color-outline-variant)"
              strokeOpacity="0.1"
            />
          ))}
          {/* Simplified continent shapes */}
          <ellipse cx="200" cy="160" rx="80" ry="60" fill="var(--color-surface-highest)" opacity="0.4" />
          <ellipse cx="400" cy="140" rx="60" ry="50" fill="var(--color-surface-highest)" opacity="0.4" />
          <ellipse cx="420" cy="240" rx="30" ry="50" fill="var(--color-surface-highest)" opacity="0.4" />
          <ellipse cx="600" cy="170" rx="90" ry="55" fill="var(--color-surface-highest)" opacity="0.4" />
          <ellipse cx="650" cy="300" rx="40" ry="25" fill="var(--color-surface-highest)" opacity="0.4" />
        </svg>

        {/* Region pulse markers */}
        {REGIONS.map((region) => (
          <div
            key={region.name}
            className="absolute"
            style={{ left: region.x, top: region.y, transform: 'translate(-50%, -50%)' }}
          >
            <div
              className={`w-3 h-3 rounded-full animate-titan-pulse ${
                region.status === 'online'
                  ? 'bg-[var(--color-primary)]'
                  : 'bg-[var(--color-secondary)]'
              }`}
            />
          </div>
        ))}

        {/* Legend overlay */}
        <div className="absolute top-4 left-4 bg-[var(--color-surface)]/80 p-3 backdrop-blur-sm border-l-2 border-[var(--color-primary)]">
          <p className="text-[9px] font-headline text-[var(--color-primary)] uppercase mb-1">{t('activeRegions')}</p>
          <div className="space-y-1">
            {REGIONS.map((region) => (
              <div key={region.name} className="flex items-center gap-2">
                <div
                  className={`w-1.5 h-1.5 rounded-full animate-titan-pulse ${
                    region.status === 'online'
                      ? 'bg-[var(--color-primary)]'
                      : 'bg-[var(--color-secondary)]'
                  }`}
                />
                <span
                  className={`text-[10px] ${
                    region.status === 'online'
                      ? 'text-[var(--color-on-surface)]'
                      : 'text-[var(--color-secondary)]'
                  }`}
                >
                  {region.name} ({region.status === 'online' ? t('online') : t('maint')})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
