import { Link, useMatchRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui-store'

interface NavItem {
  readonly label: string
  readonly icon: string
  readonly to: string
}

interface NavGroup {
  readonly title: string
  readonly items: readonly NavItem[]
}

function useNavGroups(): readonly NavGroup[] {
  const { t } = useTranslation('sidebar')

  return [
    {
      title: t('overview'),
      items: [{ label: t('dashboard'), icon: 'dashboard', to: '/' }],
    },
    {
      title: t('assets'),
      items: [
        { label: t('inventory'), icon: 'dns', to: '/inventory' },
        { label: t('dataCenters'), icon: 'domain', to: '/data-centers' },
      ],
    },
    {
      title: t('governance'),
      items: [
        { label: t('organizations'), icon: 'account_tree', to: '/organizations' },
        { label: t('dictionary'), icon: 'book', to: '/dictionary' },
        { label: t('importData'), icon: 'upload_file', to: '/import' },
      ],
    },
    {
      title: t('admin'),
      items: [{ label: t('settings'), icon: 'settings', to: '/settings' }],
    },
  ]
}

function NavLink({ item, collapsed }: { readonly item: NavItem; readonly collapsed: boolean }) {
  const matchRoute = useMatchRoute()
  const isActive = item.to === '/'
    ? matchRoute({ to: '/' }) !== false
    : matchRoute({ to: item.to, fuzzy: true }) !== false

  return (
    <Link
      to={item.to}
      className={cn(
        'flex items-center gap-3 px-3 py-2 text-sm transition-colors duration-150',
        'hover:bg-[var(--color-surface-high)]',
        isActive
          ? 'text-[var(--color-primary)] bg-[var(--color-surface-high)] border-l-2 border-[var(--color-primary-container)]'
          : 'text-[var(--color-on-surface-variant)] border-l-2 border-transparent',
        collapsed && 'justify-center px-0',
      )}
      title={collapsed ? item.label : undefined}
    >
      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
      {collapsed ? null : <span className="truncate">{item.label}</span>}
    </Link>
  )
}

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const groups = useNavGroups()

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col h-full bg-[var(--color-surface-low)] border-r border-[var(--color-outline-variant)]/10',
        'transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <div className={cn('flex items-center gap-3 px-4 h-14 border-b border-[var(--color-outline-variant)]/10', collapsed && 'justify-center px-0')}>
        <span className="material-symbols-outlined text-[var(--color-primary-container)] text-[28px]">
          hub
        </span>
        {collapsed ? null : (
          <span className="font-headline text-sm font-semibold tracking-wide text-[var(--color-primary)]">
            TITAN CTRL
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {groups.map((group) => (
          <div key={group.title} className="mb-2">
            {collapsed ? (
              <div className="mx-auto my-3 h-px w-8 bg-[var(--color-outline-variant)]/20" />
            ) : (
              <div className="px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--color-outline)]">
                {group.title}
              </div>
            )}
            {group.items.map((item) => (
              <NavLink key={item.to} item={item} collapsed={collapsed} />
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--color-outline-variant)]/10 p-2">
        <button
          onClick={useUiStore.getState().toggleSidebar}
          className="flex w-full items-center justify-center p-2 text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors"
          aria-label="Toggle sidebar"
        >
          <span className="material-symbols-outlined text-[20px]">
            {collapsed ? 'chevron_right' : 'chevron_left'}
          </span>
        </button>
      </div>
    </aside>
  )
}
