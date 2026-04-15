import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui-store'
import { useAuthStore } from '@/stores/auth-store'
import { useNotificationStore } from '@/stores/notification-store'

const LANGUAGES = [
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'en', label: 'English' },
] as const

export function Topbar() {
  const { i18n, t } = useTranslation()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const setSidebarMobileOpen = useUiStore((s) => s.setSidebarMobileOpen)
  const [searchValue, setSearchValue] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const performSearch = useCallback(
    (term: string) => {
      const trimmed = term.trim()
      if (trimmed) {
        navigate({ to: '/inventory', search: { search: trimmed } })
      }
    },
    [navigate],
  )

  const handleSearchChange = (value: string) => {
    setSearchValue(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      performSearch(value)
    }, 300)
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      performSearch(searchValue)
    }
    if (e.key === 'Escape') {
      setSearchOpen(false)
      setSearchValue('')
    }
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
        setTimeout(() => searchInputRef.current?.focus(), 0)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const cycleLang = () => {
    const currentIndex = LANGUAGES.findIndex((l) => l.code === i18n.language)
    const nextIndex = (currentIndex + 1) % LANGUAGES.length
    i18n.changeLanguage(LANGUAGES[nextIndex].code)
  }

  const currentLang = LANGUAGES.find((l) => l.code === i18n.language)

  return (
    <header className="flex h-14 items-center justify-between border-b border-[var(--color-outline-variant)]/10 bg-[var(--color-surface-low)] px-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarMobileOpen(true)}
          className="md:hidden p-2 text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]"
          aria-label="Open menu"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>

        {searchOpen ? (
          <div className="hidden md:flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[var(--color-primary)]">search</span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onBlur={() => {
                if (!searchValue.trim()) setSearchOpen(false)
              }}
              placeholder={t('search') + '...'}
              className="bg-transparent border-b border-[var(--color-primary)]/50 text-sm text-[var(--color-on-surface)] outline-none w-64 py-1 placeholder:text-[var(--color-outline)]"
            />
            <button
              type="button"
              onClick={() => { setSearchOpen(false); setSearchValue('') }}
              className="text-[var(--color-outline)] hover:text-[var(--color-on-surface)]"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSearchOpen(true)
              setTimeout(() => searchInputRef.current?.focus(), 0)
            }}
            className="hidden md:flex items-center gap-2 text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">search</span>
            <span className="text-sm">{t('search')}</span>
            <kbd className="ml-2 px-1.5 py-0.5 text-[10px] border border-[var(--color-outline-variant)]/30 text-[var(--color-outline)]">
              ⌘K
            </kbd>
          </button>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={cycleLang}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs',
            'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-high)] transition-colors',
          )}
          title="Switch language"
        >
          <span className="material-symbols-outlined text-[16px]">translate</span>
          <span>{currentLang?.label}</span>
        </button>

        <button
          className="relative p-2 text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors"
          aria-label="Notifications"
        >
          <span className="material-symbols-outlined text-[20px]">notifications</span>
          {unreadCount > 0 ? (
            <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center bg-[var(--color-error)] text-[9px] font-bold text-white px-1">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : null}
        </button>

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
    </header>
  )
}
