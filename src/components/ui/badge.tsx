import { cn } from '@/lib/utils'

type BadgeVariant = 'operational' | 'warning' | 'critical' | 'info'

interface BadgeProps {
  readonly variant?: BadgeVariant
  readonly children: React.ReactNode
  readonly className?: string
}

const variantStyles: Record<BadgeVariant, string> = {
  operational:
    'bg-[var(--color-primary-container)]/15 text-[var(--color-primary)] border-[var(--color-primary-container)]/30',
  warning:
    'bg-[var(--color-secondary-container)]/15 text-[var(--color-secondary)] border-[var(--color-secondary-container)]/30',
  critical:
    'bg-[var(--color-error-container)]/15 text-[var(--color-error)] border-[var(--color-error-container)]/30',
  info:
    'bg-[var(--color-surface-highest)]/50 text-[var(--color-on-surface-variant)] border-[var(--color-outline-variant)]/30',
}

export function Badge({ variant = 'info', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest border',
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
