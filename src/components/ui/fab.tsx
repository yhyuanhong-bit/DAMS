import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface FabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly icon: string
}

export const Fab = forwardRef<HTMLButtonElement, FabProps>(
  ({ className, icon, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center',
          'bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]',
          'hover:brightness-110 active:brightness-90 transition-all duration-150',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
          'shadow-[0_4px_16px_rgba(0,229,255,0.25)]',
          className,
        )}
        {...props}
      >
        <span className="material-symbols-outlined text-[24px]">{icon}</span>
      </button>
    )
  },
)

Fab.displayName = 'Fab'
