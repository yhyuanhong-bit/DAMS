import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export function StatusBar() {
  const { t } = useTranslation('common')

  return (
    <footer
      className={cn(
        'hidden md:flex items-center justify-between h-7 px-4',
        'bg-[var(--color-surface-lowest)] border-t border-[var(--color-outline-variant)]/10',
        'text-[10px] font-mono text-[var(--color-outline)]',
      )}
    >
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1">
          <span className="inline-block h-1.5 w-1.5 bg-emerald-500 animate-titan-pulse" />
          {t('allSystemsOperational')}
        </span>
        <span>{t('uptime')} 99.97%</span>
        <span>{t('encryption')} AES-256</span>
      </div>
      <div className="flex items-center gap-4">
        <span>TITAN CTRL v1.0.0</span>
        <span>UTC {new Date().toISOString().slice(11, 19)}</span>
      </div>
    </footer>
  )
}
