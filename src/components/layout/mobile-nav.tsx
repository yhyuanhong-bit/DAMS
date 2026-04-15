import { Link, useMatchRoute } from '@tanstack/react-router'
import { cn } from '@/lib/utils'

const MOBILE_TABS = [
  { icon: 'dashboard', to: '/', label: 'Dashboard' },
  { icon: 'dns', to: '/inventory', label: 'Inventory' },
  { icon: 'domain', to: '/data-centers', label: 'DC' },
  { icon: 'account_tree', to: '/organizations', label: 'Orgs' },
  { icon: 'settings', to: '/settings', label: 'Settings' },
] as const

export function MobileNav() {
  const matchRoute = useMatchRoute()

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
            <span className="text-[9px] font-medium">{tab.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
