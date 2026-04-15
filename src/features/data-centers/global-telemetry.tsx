import { useTranslation } from 'react-i18next'

export function GlobalTelemetry() {
  const { t } = useTranslation('dataCenters')

  return (
    <footer className="mt-16 flex justify-between items-center py-8 border-t border-outline-variant/10">
      <div className="flex items-center space-x-12">
        <div className="flex flex-col">
          <span className="text-[10px] text-outline uppercase tracking-widest mb-1">
            {t('globalLoad')}
          </span>
          <span className="font-headline text-primary font-bold">0.842 T/s</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] text-outline uppercase tracking-widest mb-1">
            {t('activeClusters')}
          </span>
          <span className="font-headline text-white font-bold">1,024</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] text-outline uppercase tracking-widest mb-1">
            {t('systemUptime')}
          </span>
          <span className="font-headline text-white font-bold">99.999%</span>
        </div>
      </div>
      <div className="text-[10px] text-outline-variant flex items-center space-x-4">
        <span>SECURITY_PROTO_8.0</span>
        <span className="w-2 h-2 bg-primary animate-titan-pulse" />
        <span>ENCRYPTED_LINK_ACTIVE</span>
      </div>
    </footer>
  )
}
