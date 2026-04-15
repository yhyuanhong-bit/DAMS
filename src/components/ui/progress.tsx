import * as ProgressPrimitive from '@radix-ui/react-progress'
import { cn } from '@/lib/utils'

interface ProgressProps {
  readonly value: number
  readonly max?: number
  readonly className?: string
  readonly variant?: 'primary' | 'warning' | 'critical'
}

const barColors: Record<string, string> = {
  primary: 'bg-[var(--color-primary-container)]',
  warning: 'bg-[var(--color-secondary-container)]',
  critical: 'bg-[var(--color-error)]',
}

const glowColors: Record<string, string> = {
  primary: 'shadow-[0_0_8px_var(--color-primary-container)]',
  warning: 'shadow-[0_0_8px_var(--color-secondary-container)]',
  critical: 'shadow-[0_0_8px_var(--color-error)]',
}

export function Progress({ value, max = 100, className, variant = 'primary' }: ProgressProps) {
  const percentage = Math.min(100, (value / max) * 100)

  return (
    <ProgressPrimitive.Root
      value={value}
      max={max}
      className={cn('relative h-1 w-full overflow-hidden bg-[var(--color-surface-highest)]', className)}
    >
      <ProgressPrimitive.Indicator
        className={cn(
          'h-full transition-transform duration-500 ease-out',
          barColors[variant],
          glowColors[variant],
        )}
        style={{ transform: `translateX(-${100 - percentage}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}
