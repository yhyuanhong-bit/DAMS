import { useTranslation } from 'react-i18next'

export function DcMapHealth() {
  const { t } = useTranslation('dataCenters')

  return (
    <div className="col-span-4 bg-surface-container-low p-1 transition-all duration-300 hover:bg-surface-container-highest">
      <div className="bg-surface p-8 h-full flex flex-col border border-outline-variant/10">
        <div className="flex-1 mb-8 overflow-hidden relative">
          <div className="absolute inset-0 bg-primary/5 mix-blend-overlay z-10 pointer-events-none" />
          <div className="w-full h-full min-h-[160px] bg-surface-container-lowest flex items-center justify-center">
            <div className="relative w-full h-full p-4">
              <div className="absolute inset-0 opacity-20">
                <div className="grid grid-cols-8 grid-rows-6 h-full w-full gap-px">
                  {Array.from({ length: 48 }).map((_, i) => (
                    <div
                      key={i}
                      className="bg-outline-variant/20"
                    />
                  ))}
                </div>
              </div>
              <div className="absolute top-1/4 left-1/3 w-2 h-2 bg-primary-container animate-titan-pulse" />
              <div className="absolute top-1/2 left-2/3 w-2 h-2 bg-secondary animate-titan-pulse" style={{ animationDelay: '0.5s' }} />
              <div className="absolute top-3/4 left-1/2 w-2 h-2 bg-primary-container animate-titan-pulse" style={{ animationDelay: '1s' }} />
            </div>
          </div>
          <div className="absolute bottom-4 left-4 z-20">
            <p className="text-xs text-primary font-bold uppercase tracking-widest bg-surface/80 p-2 backdrop-blur-sm">
              {t('globalNodeView')}
            </p>
          </div>
        </div>
        <div>
          <h4 className="text-white font-headline font-bold mb-4 uppercase tracking-tighter">
            {t('systemHealth')}
          </h4>
          <div className="space-y-3">
            <div className="flex justify-between text-[10px] uppercase tracking-widest">
              <span className="text-outline">{t('thermalEfficiency')}</span>
              <span className="text-primary">98.2%</span>
            </div>
            <div className="w-full h-[2px] bg-surface-container-highest">
              <div
                className="h-full bg-primary"
                style={{ width: '98.2%', boxShadow: '0 0 8px rgba(195,245,255,0.5)' }}
              />
            </div>
            <div className="flex justify-between text-[10px] uppercase tracking-widest mt-4">
              <span className="text-outline">{t('networkLoad')}</span>
              <span className="text-secondary">74.1%</span>
            </div>
            <div className="w-full h-[2px] bg-surface-container-highest">
              <div
                className="h-full bg-secondary"
                style={{ width: '74.1%', boxShadow: '0 0 8px rgba(255,183,122,0.5)' }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
