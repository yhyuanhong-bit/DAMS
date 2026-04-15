import { useTranslation } from 'react-i18next'

interface Suggestion {
  readonly id: string
  readonly detected: string
  readonly matchPercent: number
  readonly target: string
}

interface AiSuggestionCardsProps {
  readonly suggestions: readonly Suggestion[]
}

export function AiSuggestionCards({ suggestions }: AiSuggestionCardsProps) {
  const { t } = useTranslation('import')

  return (
    <div className="w-80 space-y-6 shrink-0 animate-wipe-in-v" style={{ animationDelay: '0.3s' }}>
      <div className="bg-surface-container p-6 border-b-4 border-secondary">
        <div className="flex items-center space-x-2 mb-4">
          <span
            className="material-symbols-outlined text-secondary"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            auto_fix_high
          </span>
          <h3 className="font-headline font-bold text-xs tracking-[0.2em] uppercase">
            {t('aliasMappingAi')}
          </h3>
        </div>
        <p className="text-xs text-outline mb-6 font-body">
          {t('aiDescription', { count: 52 })}
        </p>
        <div className="space-y-4">
          {suggestions.map((sug) => (
            <div
              key={sug.id}
              className="bg-surface-container-highest p-4 border border-outline-variant/20 hover:border-secondary/50 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-mono text-outline">
                  {t('detected')}: &quot;{sug.detected}&quot;
                </span>
                <span className="text-[10px] font-bold text-secondary">
                  {sug.matchPercent}% {t('match')}
                </span>
              </div>
              <p className="text-xs font-bold text-on-surface">{t('mapTo')}: {sug.target}</p>
              <div className="mt-3 flex space-x-2">
                <button className="flex-1 bg-secondary text-on-secondary py-1 text-[9px] font-bold uppercase">
                  {t('approve')}
                </button>
                <button className="flex-1 border border-outline/30 py-1 text-[9px] font-bold uppercase hover:bg-surface">
                  {t('ignore')}
                </button>
              </div>
            </div>
          ))}
        </div>
        <button className="w-full mt-6 py-3 border border-secondary text-secondary font-headline font-bold text-[10px] tracking-widest hover:bg-secondary hover:text-on-secondary transition-all">
          {t('resolveAllAutoMatches')}
        </button>
      </div>
      <HealthMetrics />
    </div>
  )
}

function HealthMetrics() {
  const { t } = useTranslation('import')

  return (
    <div className="bg-surface-container-low p-6 border border-outline-variant/10">
      <h4 className="text-[10px] font-headline tracking-[0.2em] text-outline mb-4 uppercase">
        {t('ingestionHealth')}
      </h4>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-body">{t('schemaIntegrity')}</span>
          <span className="text-[11px] text-primary-container font-mono">100%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-body">{t('aliasConvergence')}</span>
          <span className="text-[11px] text-secondary font-mono">84%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-body">{t('dataFreshness')}</span>
          <span className="text-[11px] text-outline font-mono">2h ago</span>
        </div>
      </div>
    </div>
  )
}
