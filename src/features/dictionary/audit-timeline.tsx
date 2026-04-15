import { useTranslation } from 'react-i18next'

interface TimelineEvent {
  readonly id: string
  readonly text: string
  readonly highlight: string
  readonly color: string
  readonly time: string
  readonly user: string
}

interface AuditTimelineProps {
  readonly events: readonly TimelineEvent[]
}

const COLOR_MAP: Record<string, { border: string; dot: string; text: string }> = {
  primary: {
    border: 'border-primary',
    dot: 'bg-primary',
    text: 'text-primary',
  },
  secondary: {
    border: 'border-secondary',
    dot: 'bg-secondary',
    text: 'text-secondary',
  },
  outline: {
    border: 'border-outline-variant',
    dot: 'bg-outline-variant',
    text: 'text-outline',
  },
}

export function AuditTimeline({ events }: AuditTimelineProps) {
  const { t } = useTranslation('dictionary')

  return (
    <div className="bg-surface-container-low p-6 flex-1">
      <div className="flex justify-between items-center mb-6">
        <h4 className="font-headline text-xs font-bold uppercase tracking-[0.2em] text-primary">
          {t('auditTimeline')}
        </h4>
        <span className="material-symbols-outlined text-outline text-sm">history</span>
      </div>
      <div className="space-y-6 relative before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1px] before:bg-outline-variant/30">
        {events.map((evt) => {
          const colors = COLOR_MAP[evt.color] ?? COLOR_MAP.outline
          return (
            <div key={evt.id} className="relative pl-6 flex flex-col gap-1">
              <span
                className={`absolute left-0 top-1 w-4 h-4 bg-base border ${colors.border} flex items-center justify-center`}
              >
                <span className={`w-1.5 h-1.5 ${colors.dot}`} />
              </span>
              <p className="text-xs text-on-surface">
                {evt.text} <span className={colors.text}>{evt.highlight}</span>
              </p>
              <p className="text-[10px] text-outline font-mono">
                {evt.time} - {evt.user}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
