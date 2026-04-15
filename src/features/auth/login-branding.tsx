import { useTranslation } from 'react-i18next'

export function LoginBranding() {
  const { t } = useTranslation('auth')
  const { t: tc } = useTranslation('common')

  return (
    <div className="hidden lg:flex flex-col col-span-5 pr-12 space-y-8">
      <div>
        <h1 className="font-headline text-5xl font-extrabold tracking-widest text-[var(--color-primary-fixed)] leading-tight uppercase">
          TITAN CONTROL
        </h1>
        <p className="font-headline text-xl text-[var(--color-outline-variant)] tracking-[0.2em] font-medium mt-2">
          {t('loginSubtitle')}
        </p>
      </div>

      <div className="space-y-4 border-l-2 border-[var(--color-primary)]/20 pl-6">
        {[
          { label: 'Satellite Node: 77-Alpha-9' },
          { label: 'Encryption: AES-256-GCM' },
          { label: 'Active Protocols: TITAN V2.0.4' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-4">
            <div className="w-2 h-2 bg-[var(--color-primary)] shadow-[0_0_10px_rgba(0,229,255,0.8)]" />
            <span className="font-label text-xs uppercase tracking-widest text-[var(--color-outline)]">
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <div className="flex gap-4">
        <div className="bg-[var(--color-surface-low)] px-4 py-2 border-l border-[var(--color-primary)]/30">
          <p className="text-[10px] text-[var(--color-outline-variant)] uppercase tracking-tighter">{tc('uptime')}</p>
          <p className="font-headline text-sm text-[var(--color-on-surface)]">99.999%</p>
        </div>
        <div className="bg-[var(--color-surface-low)] px-4 py-2 border-l border-[var(--color-primary)]/30">
          <p className="text-[10px] text-[var(--color-outline-variant)] uppercase tracking-tighter">{tc('latency')}</p>
          <p className="font-headline text-sm text-[var(--color-on-surface)]">4.2ms</p>
        </div>
      </div>
    </div>
  )
}
