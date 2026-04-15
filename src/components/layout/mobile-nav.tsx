import { Link, useMatchRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

interface MobileTab {
  readonly icon: string
  readonly to: string
  readonly labelKey: string
}

const MOBILE_TABS: readonly MobileTab[] = [
  { icon: 'dashboard', to: '/', labelKey: 'dashboard' },
  { icon: 'dns', to: '/inventory', labelKey: 'inventory' },
  { icon: 'domain', to: '/data-centers', labelKey: 'dataCenters' },
  { icon: 'account_tree', to: '/organizations', labelKey: 'organizations' },
  { icon: 'settings', to: '/settings', labelKey: 'settings' },
]

export function MobileNav() {
  const matchRoute = useMatchRoute()
  const { t } = useTranslation('sidebar')

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-[var(--color-outline-variant)]/10 bg-[var(--color-surface-low)]">
      {MOBILE_TABS.map((tab) => {
        const isActive = tab.to === '/'
          ? matchRoute({ to: '/' }) !== false
          : matchRoute({ to: tab.to, fuzzy: true }) !== false

        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={cn(
              'flex flex-col items-center gap-0.5 px-3 py-1 transition-colors',
              isActive
                ? 'text-[var(--color-primary)]'
                : 'text-[var(--color-outline)]',
            )}
          >
            <span className="material-symbols-outlined text-[20px]">{tab.icon}</span>
            <span className="text-[9px] font-medium">{t(tab.labelKey)}</span>
          </Link>
        )
      })}
    </nav>
  )
}
