import { useTranslation } from 'react-i18next'

export function IntegrityScore() {
  const { t } = useTranslation('dictionary')

  return (
    <div className="relative bg-surface-container-low h-48 overflow-hidden group">
      <div className="absolute inset-0 bg-surface-container-lowest" />
      <div className="absolute inset-0 opacity-20">
        <div className="grid grid-cols-12 grid-rows-8 h-full w-full gap-px">
          {Array.from({ length: 96 }).map((_, i) => (
            <div
              key={i}
              className="bg-primary/10"
            />
          ))}
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-base via-base/40 to-transparent p-6 flex flex-col justify-end">
        <h5 className="text-primary font-headline text-xs font-bold uppercase tracking-widest mb-1">
          {t('integrityScore')}
        </h5>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold text-white">99.2%</span>
          <span className="material-symbols-outlined text-primary text-sm">verified</span>
        </div>
      </div>
    </div>
  )
}
