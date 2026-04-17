import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'

interface DcStagingCardProps {
  readonly name: string
  readonly location: string
  readonly completionPercent: number
  readonly dcId?: string
}

export function DcStagingCard({ name, location, completionPercent, dcId }: DcStagingCardProps) {
  const { t } = useTranslation('dataCenters')
  const { t: tCommon } = useTranslation('common')
  const queryClient = useQueryClient()
  const [showConfirm, setShowConfirm] = useState(false)

  const finalizeMutation = useMutation({
    mutationFn: () =>
      api.put<{ success: boolean }>(`/api/data-centers/${dcId}`, { status: 'operational' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.dataCenters.list() })
      setShowConfirm(false)
    },
  })

  return (
    <div className="col-span-4 bg-surface-container-low p-1 transition-all duration-300 hover:bg-surface-container-highest">
      <div className="bg-surface p-8 h-full flex flex-col border border-dashed border-primary/30">
        <div className="mb-8 opacity-60">
          <span className="bg-surface-container-highest text-outline text-[10px] font-bold px-3 py-1 uppercase tracking-widest mb-4 inline-block">
            {t('staging')}
          </span>
          <h3 className="text-2xl font-headline font-semibold text-white italic">{name}</h3>
          <p className="text-outline text-sm">{location}</p>
        </div>
        <div className="flex flex-col items-center justify-center flex-1 py-12">
          <span className="material-symbols-outlined text-4xl text-outline mb-4">
            construction
          </span>
          <p className="text-[10px] uppercase tracking-widest text-outline text-center">
            {t('provisioningInProgress')}
            <br />
            {t('complete', { percent: completionPercent })}
          </p>
        </div>
        {showConfirm ? (
          <div className="mt-auto flex flex-col gap-2 p-3 border border-primary/30 bg-surface-container-highest/50">
            <p className="text-xs text-on-surface font-bold text-center">
              {t('finalizeConfirm', { name })}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => finalizeMutation.mutate()}
                disabled={finalizeMutation.isPending}
                className="flex-1 py-2 bg-primary text-on-primary text-[10px] font-bold uppercase disabled:opacity-50"
              >
                {finalizeMutation.isPending ? t('finalizing') : tCommon('confirm')}
              </button>
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2 bg-surface-container-highest text-outline text-[10px] font-bold uppercase"
              >
                {tCommon('cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            className="mt-auto w-full py-3 bg-surface-container-highest transition-colors text-[10px] font-bold uppercase tracking-widest text-primary hover:bg-primary hover:text-on-primary"
          >
            {t('finalizeSetup')}
          </button>
        )}
      </div>
    </div>
  )
}
