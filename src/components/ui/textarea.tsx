import { type TextareaHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly label?: string
  readonly error?: string
  readonly mono?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, mono, id, ...props }, ref) => {
    const textareaId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={textareaId}
            className="text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest pl-1"
          >
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          className={cn(
            'w-full bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-3 py-2',
            'text-sm text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)]',
            'focus:border-[var(--color-primary-fixed)] focus:outline-none transition-colors',
            'disabled:opacity-40 disabled:cursor-not-allowed',
            'resize-y min-h-[80px]',
            mono && 'font-mono text-xs',
            error && 'border-[var(--color-error)]',
            className,
          )}
          {...props}
        />
        {error ? (
          <span className="text-[10px] text-[var(--color-error)]">{error}</span>
        ) : null}
      </div>
    )
  },
)

Textarea.displayName = 'Textarea'
