import type { AnomalyDataPoint } from '@/types'

interface AnomalyChartProps {
  readonly data: readonly AnomalyDataPoint[]
}

const BAR_HEIGHTS = [40, 55, 30, 80, 95, 60, 45, 50, 35, 25]

export function AnomalyChart({ data: _data }: AnomalyChartProps) {
  return (
    <div className="bg-[var(--color-surface-low)] flex flex-col p-6 space-y-6">
      <div>
        <h3 className="text-sm font-headline font-bold text-[var(--color-on-surface)] uppercase tracking-wider">
          Anomalous Data Trend
        </h3>
        <p className="text-[10px] text-[var(--color-outline)] uppercase tracking-widest">
          24H Window Analytics
        </p>
      </div>

      <div className="flex-1 flex flex-col justify-end gap-2">
        <div className="flex items-baseline gap-1 h-48">
          {BAR_HEIGHTS.map((height, i) => (
            <div
              key={i}
              className={`flex-1 transition-colors ${
                i === 4
                  ? 'bg-[var(--color-error)]/40 hover:bg-[var(--color-error)]'
                  : 'bg-[var(--color-surface-highest)] hover:bg-[var(--color-primary)]'
              }`}
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[8px] text-[var(--color-outline)] font-headline uppercase">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>23:59</span>
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-[var(--color-outline-variant)]/10">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-[var(--color-outline)] uppercase">Peak Anomaly</span>
          <span className="text-xs font-bold text-[var(--color-error)]">0.42ms Drift</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-[var(--color-outline)] uppercase">Baseline Drift</span>
          <span className="text-xs font-bold text-[var(--color-primary)]">Normal</span>
        </div>
        <button className="w-full py-2 bg-[var(--color-surface-highest)] text-xs font-headline font-bold uppercase tracking-[0.15em] border-b-2 border-[var(--color-primary-container)] hover:bg-[var(--color-primary-container)] hover:text-[var(--color-on-primary-container)] transition-all">
          Export Analysis
        </button>
      </div>
    </div>
  )
}
