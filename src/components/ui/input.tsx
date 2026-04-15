import { type InputHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label?: string
  readonly icon?: string
  readonly error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, icon, error, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="text-xs font-medium uppercase tracking-wider text-[var(--color-on-surface-variant)]"
          >
            {label}
          </label>
        ) : null}
        <div className="relative flex items-center">
          {icon ? (
            <span className="material-symbols-outlined absolute left-3 text-[18px] text-[var(--color-outline)]">
              {icon}
            </span>
          ) : null}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full bg-transparent border-b border-[var(--color-outline-variant)] px-3 py-2',
              'text-sm text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)]',
              'focus:border-[var(--color-primary-container)] focus:outline-none transition-colors',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              icon && 'pl-10',
              error && 'border-[var(--color-error)]',
              className,
            )}
            {...props}
          />
        </div>
        {error ? (
          <span className="text-xs text-[var(--color-error)]">{error}</span>
        ) : null}
      </div>
    )
  },
)

Input.displayName = 'Input'
