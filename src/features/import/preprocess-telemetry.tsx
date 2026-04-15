import { useTranslation } from 'react-i18next'

interface PreprocessTelemetryProps {
  readonly validationProgress: number
  readonly passCount: number
  readonly autoCount: number
  readonly waitCount: number
  readonly totalRows: number
}

export function PreprocessTelemetry({
  validationProgress,
  passCount,
  autoCount,
  waitCount,
  totalRows,
}: PreprocessTelemetryProps) {
  const { t } = useTranslation('import')

  return (
    <div className="col-span-4 bg-surface-container p-6 flex flex-col justify-between border border-outline-variant/10 animate-wipe-in-v" style={{ animationDelay: '0.1s' }}>
      <div>
        <div className="flex justify-between items-start mb-4">
          <span className="text-[10px] font-headline tracking-[0.2em] text-outline">
            {t('systemStatus')}
          </span>
          <span className="flex h-2 w-2 bg-primary-container animate-titan-pulse" />
        </div>
        <h3 className="font-headline font-bold text-lg leading-tight">
          {t('preprocessingTelemetry')}
        </h3>
        <p className="text-xs text-outline mt-2 font-body">
          {t('analyzingRows', { count: totalRows.toLocaleString() })}
        </p>
      </div>
      <div className="space-y-4">
        <div className="flex justify-between text-[10px] font-headline tracking-widest">
          <span>{t('validationProgress')}</span>
          <span className="text-primary">{validationProgress}%</span>
        </div>
        <div className="h-1 w-full bg-surface-container-highest">
          <div
            className="h-full bg-primary"
            style={{ width: `${validationProgress}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-surface-container-highest p-2 text-center">
            <p className="text-[10px] text-outline uppercase">{t('pass')}</p>
            <p className="text-sm font-bold text-primary-container">
              {passCount.toLocaleString()}
            </p>
          </div>
          <div className="bg-surface-container-highest p-2 text-center">
            <p className="text-[10px] text-outline uppercase">{t('auto')}</p>
            <p className="text-sm font-bold text-secondary">{autoCount}</p>
          </div>
          <div className="bg-surface-container-highest p-2 text-center border-b-2 border-secondary">
            <p className="text-[10px] text-outline uppercase">{t('wait')}</p>
            <p className="text-sm font-bold text-secondary">{waitCount}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
