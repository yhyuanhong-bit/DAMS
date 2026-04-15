import { useTranslation } from 'react-i18next'

export function LoginFooter() {
  const { t } = useTranslation('auth')

  return (
    <footer className="relative z-10 w-full px-8 py-6 flex flex-col md:flex-row justify-between items-center border-t border-[var(--color-outline-variant)]/10 bg-[var(--color-surface)]/50 backdrop-blur-sm">
      <div className="flex items-center gap-8 mb-4 md:mb-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--color-primary)] animate-titan-pulse" />
          <span className="font-label text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-[0.2em]">
            {t('systemStatus')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[var(--color-outline)] text-sm">terminal</span>
          <span className="font-label text-[10px] text-[var(--color-outline-variant)] uppercase tracking-widest">
            {t('version')}
          </span>
        </div>
      </div>
      <div className="flex gap-6 items-center">
        <a
          href="#"
          className="font-label text-[10px] text-[var(--color-outline)] hover:text-[var(--color-primary)] uppercase tracking-widest transition-colors flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-xs">support_agent</span>
          {t('systemSupport')}
        </a>
      </div>
    </footer>
  )
}
