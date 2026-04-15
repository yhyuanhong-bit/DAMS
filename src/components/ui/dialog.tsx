import { type ReactNode, forwardRef } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger

interface DialogContentProps extends DialogPrimitive.DialogContentProps {
  readonly children: ReactNode
}

export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[var(--color-base)]/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          ref={ref}
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2',
            'bg-[var(--color-surface)]/70 backdrop-blur-[24px]',
            'border border-[var(--color-outline-variant)]/15',
            'shadow-[0_8px_32px_rgba(0,0,0,0.4)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
            className,
          )}
          {...props}
        >
          {/* Corner brackets */}
          <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-[var(--color-primary)]" />
          <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-[var(--color-primary)]" />
          <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-[var(--color-primary)]" />
          <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-[var(--color-primary)]" />

          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    )
  },
)

DialogContent.displayName = 'DialogContent'

interface DialogHeaderProps {
  readonly className?: string
  readonly children: ReactNode
}

export function DialogHeader({ className, children }: DialogHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between px-8 pt-8 pb-4 border-b border-[var(--color-outline-variant)]/10',
        className,
      )}
    >
      {children}
    </div>
  )
}

interface DialogTitleProps extends DialogPrimitive.DialogTitleProps {
  readonly children: ReactNode
}

export const DialogTitle = forwardRef<HTMLHeadingElement, DialogTitleProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <DialogPrimitive.Title
        ref={ref}
        className={cn(
          'font-headline text-lg font-bold tracking-tight text-[var(--color-on-surface)] uppercase',
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Title>
    )
  },
)

DialogTitle.displayName = 'DialogTitle'

interface DialogFooterProps {
  readonly className?: string
  readonly children: ReactNode
}

export function DialogFooter({ className, children }: DialogFooterProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-end gap-3 px-8 pb-8 pt-4 border-t border-[var(--color-outline-variant)]/10',
        className,
      )}
    >
      {children}
    </div>
  )
}

export const DialogClose = DialogPrimitive.Close

interface DialogBodyProps {
  readonly className?: string
  readonly children: ReactNode
}

export function DialogBody({ className, children }: DialogBodyProps) {
  return (
    <div className={cn('px-8 py-6 max-h-[60vh] overflow-y-auto', className)}>
      {children}
    </div>
  )
}
