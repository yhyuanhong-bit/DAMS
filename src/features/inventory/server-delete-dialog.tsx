import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import type { Server } from '@/types'

interface ServerDeleteDialogProps {
  readonly server: Server
  readonly trigger: React.ReactNode
  readonly onSuccess?: () => void
}

export function ServerDeleteDialog({ server, trigger, onSuccess }: ServerDeleteDialogProps) {
  const { t } = useTranslation('inventory')
  const { t: tCommon } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [apiError, setApiError] = useState('')
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: () => api.delete<{ success: boolean }>(`/api/servers/${server.sn}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.servers.all })
      setOpen(false)
      onSuccess?.()
    },
    onError: (err: Error) => {
      setApiError(err.message)
    },
  })

  const handleConfirm = () => {
    setApiError('')
    mutation.mutate()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('confirmDecommission')}</DialogTitle>
          <DialogClose asChild>
            <button
              type="button"
              className="text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </DialogClose>
        </DialogHeader>

        <DialogBody>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[var(--color-error)] text-2xl mt-0.5">
                warning
              </span>
              <div>
                <p className="text-sm text-[var(--color-on-surface)]">
                  <Trans
                    i18nKey="decommissionBody"
                    ns="inventory"
                    values={{ sn: server.sn }}
                    components={{
                      1: <span className="font-mono font-bold text-[var(--color-primary)]" />,
                    }}
                  />
                </p>
                <p className="text-xs text-[var(--color-outline)] mt-2">
                  <Trans
                    i18nKey="decommissionDetail"
                    ns="inventory"
                    components={{
                      1: <span className="text-[var(--color-error)] font-bold" />,
                    }}
                  />
                </p>
              </div>
            </div>

            <div className="bg-[var(--color-error-container)]/10 border border-[var(--color-error)]/20 px-4 py-3">
              <p className="text-[10px] text-[var(--color-error)] uppercase tracking-widest font-bold">
                {t('markForDecommission')}
              </p>
              <p className="text-xs text-[var(--color-on-surface)] mt-1 font-mono">
                {server.sn} / {server.brand} {server.model}
              </p>
            </div>

            {apiError ? (
              <div className="text-[10px] text-[var(--color-error)] bg-[var(--color-error-container)]/10 px-3 py-2 border-l-2 border-[var(--color-error)]">
                {apiError}
              </div>
            ) : null}
          </div>
        </DialogBody>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary" size="sm">
              {tCommon('cancel')}
            </Button>
          </DialogClose>
          <Button
            type="button"
            size="sm"
            disabled={mutation.isPending}
            onClick={handleConfirm}
            className="bg-[var(--color-error-container)] text-[var(--color-on-error-container)] hover:brightness-110"
            icon={mutation.isPending ? 'hourglass_empty' : 'delete_forever'}
          >
            {mutation.isPending ? t('processing') : t('confirmDecommission')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
