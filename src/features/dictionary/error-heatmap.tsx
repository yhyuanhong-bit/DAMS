import { useTranslation } from 'react-i18next'

interface ErrorItem {
  readonly type: string
  readonly percentage: number
}

interface ErrorHeatmapProps {
  readonly errors: readonly ErrorItem[]
}

export function ErrorHeatmap({ errors }: ErrorHeatmapProps) {
  const { t } = useTranslation('dictionary')

  return (
    <div className="bg-surface-container-low p-6 flex flex-col gap-4">
      <h4 className="font-headline text-xs font-bold uppercase tracking-[0.2em] text-primary">
        {t('mostCommonErrors')}
      </h4>
      <div className="space-y-4">
        {errors.map((error) => (
          <div key={error.type} className="flex flex-col gap-1">
            <div className="flex justify-between text-[10px] font-mono uppercase">
              <span className="text-on-surface">{error.type}</span>
              <span className="text-outline">{error.percentage}%</span>
            </div>
            <div className="h-1 bg-surface-container w-full">
              <div
                className="h-full bg-primary"
                style={{ width: `${error.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
