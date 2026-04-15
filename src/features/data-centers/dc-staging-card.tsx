import { useTranslation } from 'react-i18next'

interface DcStagingCardProps {
  readonly name: string
  readonly location: string
  readonly completionPercent: number
}

export function DcStagingCard({ name, location, completionPercent }: DcStagingCardProps) {
  const { t } = useTranslation('dataCenters')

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
        <button className="mt-auto w-full py-3 bg-surface-container-highest transition-colors text-[10px] font-bold uppercase tracking-widest text-primary">
          {t('finalizeSetup')}
        </button>
      </div>
    </div>
  )
}
