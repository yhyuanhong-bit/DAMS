import { type SelectHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface SelectOption {
  readonly value: string
  readonly label: string
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  readonly label?: string
  readonly error?: string
  readonly options: readonly SelectOption[]
  readonly placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, placeholder, id, value, ...props }, ref) => {
    const selectId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={selectId}
            className="text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest pl-1"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            value={value}
            className={cn(
              'w-full appearance-none bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-3 py-2 pr-8',
              'text-sm text-[var(--color-on-surface)]',
              'focus:border-[var(--color-primary-fixed)] focus:outline-none transition-colors',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              error && 'border-[var(--color-error)]',
              !value && 'text-[var(--color-outline)]',
              className,
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[16px] text-[var(--color-outline)] pointer-events-none">
            expand_more
          </span>
        </div>
        {error ? (
          <span className="text-[10px] text-[var(--color-error)]">{error}</span>
        ) : null}
      </div>
    )
  },
)

Select.displayName = 'Select'
