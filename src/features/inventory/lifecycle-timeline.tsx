import { cn } from '@/lib/utils'
import type { LifecycleEvent } from '@/types'

interface LifecycleTimelineProps {
  readonly events: readonly LifecycleEvent[]
}

function getEventColor(index: number, type: LifecycleEvent['type']): string {
  if (index === 0) return 'border-[var(--color-primary)]'
  if (type === 'maintenance') return 'border-[var(--color-secondary)]'
  return 'border-[var(--color-outline)]'
}

function getDotColor(index: number, type: LifecycleEvent['type']): string {
  if (index === 0) return 'bg-[var(--color-primary)]'
  if (type === 'maintenance') return 'bg-[var(--color-secondary)]'
  return 'bg-[var(--color-outline)]'
}

function getTimestampColor(index: number, type: LifecycleEvent['type']): string {
  if (index === 0) return 'text-[var(--color-primary)]'
  if (type === 'maintenance') return 'text-[var(--color-secondary)]'
  return 'text-[var(--color-outline)]'
}

function formatEventDate(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  if (isToday) {
    return `Today - ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}`
  }
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} - ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}`
}

export function LifecycleTimeline({ events }: LifecycleTimelineProps) {
  return (
    <div className="col-span-12 lg:col-span-4 bg-[var(--color-surface-low)] p-8">
      <h2 className="text-xl font-headline font-bold mb-8 uppercase tracking-tight flex items-center gap-2">
        <span className="material-symbols-outlined text-[var(--color-primary)]">history</span>
        Audit &amp; Lifecycle Log
      </h2>

      <div className="space-y-8 relative">
        {/* Vertical line */}
        <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-[var(--color-outline-variant)]/20" />

        {events.map((event, index) => {
          const [title, ...descParts] = event.description.split(' \u2014 ')
          const desc = descParts.join(' \u2014 ') || title

          return (
            <div key={event.id} className="relative pl-10">
              <div
                className={cn(
                  'absolute left-0 top-1 w-6 h-6 bg-[var(--color-surface-highest)] border-2 flex items-center justify-center',
                  getEventColor(index, event.type),
                )}
              >
                <span className={cn('w-1.5 h-1.5', getDotColor(index, event.type))} />
              </div>
              <p className={cn('text-[10px] font-bold mb-1 uppercase', getTimestampColor(index, event.type))}>
                {formatEventDate(event.performedAt)}
              </p>
              <p className="text-sm font-semibold text-[var(--color-on-surface)]">{title}</p>
              {descParts.length > 0 ? (
                <p className="text-xs text-[var(--color-outline)] mt-1">{desc}</p>
              ) : null}
              <p className="text-[9px] text-[var(--color-outline-variant)] mt-2 uppercase tracking-widest">
                {event.performedBy.includes('(') ? `Admin: ${event.performedBy}` : `Triggered by: ${event.performedBy}`}
              </p>
            </div>
          )
        })}
      </div>

      <button className="w-full mt-12 py-3 border border-[var(--color-outline-variant)]/30 text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-[var(--color-surface-highest)] transition-all">
        View Full Lifecycle Archive
      </button>
    </div>
  )
}
