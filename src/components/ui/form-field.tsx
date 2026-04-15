import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface FormFieldProps {
  readonly label: string
  readonly error?: string
  readonly required?: boolean
  readonly className?: string
  readonly children: ReactNode
}

export function FormField({ label, error, required, className, children }: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label className="text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest pl-1">
        {label}
        {required ? (
          <span className="text-[var(--color-error)] ml-0.5">*</span>
        ) : null}
      </label>
      {children}
      {error ? (
        <span className="text-[10px] text-[var(--color-error)]">{error}</span>
      ) : null}
    </div>
  )
}
