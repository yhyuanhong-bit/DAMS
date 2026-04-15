import { useTranslation } from 'react-i18next'
import { exportToCSV, todayStamp } from '@/lib/export'
import type { AnomalyDataPoint } from '@/types'

interface AnomalyChartProps {
  readonly data: readonly AnomalyDataPoint[]
}

export function AnomalyChart({ data }: AnomalyChartProps) {
  const { t } = useTranslation('dashboard')

  const maxCount = data.length > 0 ? Math.max(...data.map((d) => d.count)) : 1
  const barData = data.length > 0
    ? data.map((d) => ({
        height: Math.max(5, (d.count / maxCount) * 100),
        count: d.count,
        time: new Date(d.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
        isHigh: d.count === maxCount,
      }))
    : Array.from({ length: 10 }, (_, i) => ({
        height: [40, 55, 30, 80, 95, 60, 45, 50, 35, 25][i],
        count: 0,
        time: '',
        isHigh: i === 4,
      }))

  const peakEvent = data.length > 0
    ? data.reduce((max, d) => (d.count > max.count ? d : max), data[0])
    : null

  return (
    <div className="bg-[var(--color-surface-low)] flex flex-col p-6 space-y-6">
      <div>
        <h3 className="text-sm font-headline font-bold text-[var(--color-on-surface)] uppercase tracking-wider">
          {t('anomalousDataTrend')}
        </h3>
        <p className="text-[10px] text-[var(--color-outline)] uppercase tracking-widest">
          {t('windowAnalytics')}
        </p>
      </div>

      <div className="flex-1 flex flex-col justify-end gap-2">
        <div className="flex items-baseline gap-1 h-48">
          {barData.map((bar, i) => (
            <div
              key={i}
              className={`flex-1 transition-colors ${
                bar.isHigh
                  ? 'bg-[var(--color-error)]/40 hover:bg-[var(--color-error)]'
                  : 'bg-[var(--color-surface-highest)] hover:bg-[var(--color-primary)]'
              }`}
              style={{ height: `${bar.height}%` }}
              title={bar.count > 0 ? `${bar.time}: ${bar.count} events` : undefined}
            />
          ))}
        </div>
        <div className="flex justify-between text-[8px] text-[var(--color-outline)] font-headline uppercase">
          {barData.length > 4 ? (
            <>
              <span>{barData[0].time || '00:00'}</span>
              <span>{barData[Math.floor(barData.length / 4)].time || '06:00'}</span>
              <span>{barData[Math.floor(barData.length / 2)].time || '12:00'}</span>
              <span>{barData[Math.floor((barData.length * 3) / 4)].time || '18:00'}</span>
              <span>{barData[barData.length - 1].time || '23:59'}</span>
            </>
          ) : (
            <>
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:59</span>
            </>
          )}
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-[var(--color-outline-variant)]/10">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-[var(--color-outline)] uppercase">{t('peakAnomaly')}</span>
          <span className="text-xs font-bold text-[var(--color-error)]">
            {peakEvent ? `${peakEvent.count} events` : '0 events'}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-[var(--color-outline)] uppercase">{t('baselineDrift')}</span>
          <span className="text-xs font-bold text-[var(--color-primary)]">{t('normal')}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            const rows = data.map((d) => ({
              Hour: new Date(d.timestamp).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              }),
              Count: d.count,
            }))
            exportToCSV(rows, `GIDC-Anomaly-Analysis-${todayStamp()}`)
          }}
          className="w-full py-2 bg-[var(--color-surface-highest)] text-xs font-headline font-bold uppercase tracking-[0.15em] border-b-2 border-[var(--color-primary-container)] hover:bg-[var(--color-primary-container)] hover:text-[var(--color-on-primary-container)] transition-all"
        >
          {t('exportAnalysis')}
        </button>
      </div>
    </div>
  )
}
