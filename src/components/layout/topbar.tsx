import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui-store'
import { useAuthStore } from '@/stores/auth-store'
import { useNotificationStore } from '@/stores/notification-store'
import { NotificationDropdown } from './notification-dropdown'
import { CommandPalette } from './command-palette'

const LANGUAGES = [
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'en', label: 'English' },
] as const

export function Topbar() {
  const { i18n, t } = useTranslation('common')
  const user = useAuthStore((s) => s.user)
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const setSidebarMobileOpen = useUiStore((s) => s.setSidebarMobileOpen)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const cycleLang = () => {
    const currentIndex = LANGUAGES.findIndex((l) => l.code === i18n.language)
    const nextIndex = (currentIndex + 1) % LANGUAGES.length
    void i18n.changeLanguage(LANGUAGES[nextIndex].code)
  }

  // Seed sample notifications on first mount
  useEffect(() => {
    const store = useNotificationStore.getState()
    if (store.notifications.length > 0) return
    const seeds = [
      { id: 'n1', title: t('anomalyDetected'), message: 'Unusual network pattern in APAC_SOUTH_02 data center.', type: 'warning' as const, read: false, createdAt: new Date(Date.now() - 300_000).toISOString() },
      { id: 'n2', title: t('aliasApproved'), message: 'Brand alias "HPE" mapped to "Hewlett Packard Enterprise" approved.', type: 'success' as const, read: false, createdAt: new Date(Date.now() - 1_800_000).toISOString() },
      { id: 'n3', title: t('importComplete'), message: 'Batch import of 142 servers finished with 3 corrections.', type: 'info' as const, read: false, createdAt: new Date(Date.now() - 3_600_000).toISOString() },
      { id: 'n4', title: t('systemUpdate'), message: 'GIDC Inventory platform updated to v1.2.0.', type: 'info' as const, read: true, createdAt: new Date(Date.now() - 86_400_000).toISOString() },
    ]
    for (const seed of seeds) {
      store.addNotification(seed)
    }
    // Correct unread count: addNotification increments for each, but some are read
    const readCount = seeds.filter((s) => s.read).length
    for (let i = 0; i < readCount; i++) {
      // markAsRead decrements unreadCount by 1, but the notification is already read so find it
      const readNotif = seeds.find((s) => s.read)
      if (readNotif) useNotificationStore.getState().markAsRead(readNotif.id)
    }
    // Seed is mount-only; on language switch the store already has items and bails at the guard above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const currentLang = LANGUAGES.find((l) => l.code === i18n.language)

  return (
    <header className="flex h-14 items-center justify-between border-b border-[var(--color-outline-variant)]/10 bg-[var(--color-surface-low)] px-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarMobileOpen(true)}
          className="md:hidden p-2 text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]"
          aria-label={t('openMenu')}
        >
          <span className="material-symbols-outlined">menu</span>
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden md:flex items-center gap-2 text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">search</span>
          <span className="text-sm">{t('search')}</span>
          <kbd className="ml-2 px-1.5 py-0.5 text-[10px] border border-[var(--color-outline-variant)]/30 text-[var(--color-outline)]">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={cycleLang}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs',
            'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-high)] transition-colors',
          )}
          title={t('switchLanguage')}
        >
          <span className="material-symbols-outlined text-[16px]">translate</span>
          <span>{currentLang?.label}</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2 text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors"
            aria-label={t('notifications')}
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {unreadCount > 0 ? (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center bg-[var(--color-error)] text-[9px] font-bold text-white px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : null}
          </button>
          <NotificationDropdown open={notifOpen} onClose={() => setNotifOpen(false)} />
        </div>

        {user ? (
          <div className="flex items-center gap-2 ml-2 pl-2 border-l border-[var(--color-outline-variant)]/20">
            <div className="flex h-8 w-8 items-center justify-center bg-[var(--color-surface-highest)] text-xs font-semibold text-[var(--color-primary)]">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden lg:block">
              <div className="text-xs font-medium text-[var(--color-on-surface)]">
                {user.displayName}
              </div>
              <div className="text-[10px] text-[var(--color-outline)] uppercase">
                {user.role}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <CommandPalette open={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
    </header>
  )
}
