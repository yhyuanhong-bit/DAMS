import { useTranslation } from 'react-i18next'
import type { DictEntry } from '@/types'

interface IntegrityScoreProps {
  readonly entries?: readonly DictEntry[]
}

export function IntegrityScore({ entries }: IntegrityScoreProps) {
  const { t } = useTranslation('dictionary')

  const total = entries?.length ?? 0
  const withAlias = entries?.filter((e) => e.aliasVals.length > 0).length ?? 0
  const score = total > 0 ? ((withAlias / total) * 100).toFixed(1) : '0.0'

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
          <span className="text-2xl font-bold text-white">{score}%</span>
          <span className="material-symbols-outlined text-primary text-sm">verified</span>
        </div>
      </div>
    </div>
  )
}
