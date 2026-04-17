import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'

interface SearchResult {
  readonly id: string
  readonly type: 'server' | 'dataCenter' | 'organization' | 'dictionary'
  readonly title: string
  readonly subtitle: string
  readonly url: string
}

interface SearchResponse {
  readonly success: boolean
  readonly data: {
    readonly servers: readonly SearchResult[]
    readonly dataCenters: readonly SearchResult[]
    readonly organizations: readonly SearchResult[]
    readonly dictionary: readonly SearchResult[]
  }
}

interface CommandPaletteProps {
  readonly open: boolean
  readonly onClose: () => void
}

const TYPE_ICONS: Record<string, string> = {
  server: 'dns',
  dataCenter: 'domain',
  organization: 'account_tree',
  dictionary: 'book',
}

const TYPE_LABELS: Record<string, string> = {
  server: 'SERVERS',
  dataCenter: 'DATA CENTERS',
  organization: 'ORGANIZATIONS',
  dictionary: 'DICTIONARY',
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const { data, isLoading } = useQuery({
    queryKey: qk.search.query(debouncedQuery),
    queryFn: () => api.get<SearchResponse>(`/api/search?q=${encodeURIComponent(debouncedQuery)}`),
    enabled: debouncedQuery.length > 0,
  })

  // Build flat list of results grouped by category
  const allResults = useMemo<readonly SearchResult[]>(
    () =>
      data?.data
        ? [
            ...data.data.servers,
            ...data.data.dataCenters,
            ...data.data.organizations,
            ...data.data.dictionary,
          ]
        : [],
    [data?.data],
  )

  const groupedResults: readonly { readonly type: string; readonly items: readonly SearchResult[] }[] = data?.data
    ? [
        { type: 'server', items: data.data.servers },
        { type: 'dataCenter', items: data.data.dataCenters },
        { type: 'organization', items: data.data.organizations },
        { type: 'dictionary', items: data.data.dictionary },
      ].filter((g) => g.items.length > 0)
    : []

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value)
    setSelectedIndex(0)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(value)
    }, 300)
  }, [])

  const handleSelect = useCallback(
    (result: SearchResult) => {
      onClose()
      setQuery('')
      setDebouncedQuery('')
      void navigate({ to: result.url })
    },
    [navigate, onClose],
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.min(prev + 1, allResults.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.max(prev - 1, 0))
      } else if (e.key === 'Enter' && allResults[selectedIndex]) {
        e.preventDefault()
        handleSelect(allResults[selectedIndex])
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    },
    [allResults, selectedIndex, handleSelect, onClose],
  )

  useEffect(() => {
    if (open) {
      setQuery('')
      setDebouncedQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selected = listRef.current.querySelector('[data-selected="true"]')
      selected?.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex])

  if (!open) return null

  let flatIndex = -1

  return (
    <div className="fixed inset-0 z-[100]" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-[var(--color-base)]/80 backdrop-blur-sm" />

      {/* Palette */}
      <div
        className="absolute top-[15%] left-1/2 -translate-x-1/2 w-full max-w-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[var(--color-surface)]/70 backdrop-blur-[24px] border border-[var(--color-outline-variant)]/15 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          {/* Corner brackets */}
          <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-[var(--color-primary)]" />
          <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-[var(--color-primary)]" />
          <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-[var(--color-primary)]" />
          <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-[var(--color-primary)]" />

          {/* Search input */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--color-outline-variant)]/10">
            <span className="material-symbols-outlined text-[20px] text-[var(--color-primary)]">search</span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('searchPlaceholder')}
              className="flex-1 bg-transparent text-sm text-[var(--color-on-surface)] outline-none placeholder:text-[var(--color-outline)]"
            />
            <kbd className="px-1.5 py-0.5 text-[10px] border border-[var(--color-outline-variant)]/30 text-[var(--color-outline)]">
              ESC
            </kbd>
          </div>

          {/* Results */}
          <div ref={listRef} className="max-h-[50vh] overflow-y-auto">
            {isLoading && debouncedQuery ? (
              <div className="flex items-center justify-center py-8 text-[var(--color-outline)] text-sm">
                <span className="material-symbols-outlined text-[16px] mr-2 animate-spin">hourglass_empty</span>
                {t('loading')}
              </div>
            ) : groupedResults.length > 0 ? (
              <div className="py-2">
                {groupedResults.map((group) => (
                  <div key={group.type}>
                    <div className="px-5 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--color-outline)]">
                      {TYPE_LABELS[group.type]}
                    </div>
                    {group.items.map((result) => {
                      flatIndex++
                      const currentIndex = flatIndex
                      const isSelected = currentIndex === selectedIndex

                      return (
                        <button
                          key={`${result.type}-${result.id}`}
                          type="button"
                          data-selected={isSelected}
                          onClick={() => handleSelect(result)}
                          onMouseEnter={() => setSelectedIndex(currentIndex)}
                          className={`w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors ${
                            isSelected
                              ? 'bg-[var(--color-primary-container)]/10 text-[var(--color-on-surface)]'
                              : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-high)]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[18px] text-[var(--color-primary)]">
                            {TYPE_ICONS[result.type]}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{result.title}</div>
                            <div className="text-[11px] text-[var(--color-outline)] truncate">{result.subtitle}</div>
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--color-outline)] bg-[var(--color-surface-highest)]/50 px-1.5 py-0.5">
                            {result.type === 'dataCenter' ? 'DC' : result.type.toUpperCase().slice(0, 4)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            ) : debouncedQuery && !isLoading ? (
              <div className="flex flex-col items-center justify-center py-10 text-[var(--color-outline)]">
                <span className="material-symbols-outlined text-[32px] mb-2">search_off</span>
                <span className="text-sm">{t('noSearchResults')}</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-[var(--color-outline)]">
                <span className="material-symbols-outlined text-[32px] mb-2">manage_search</span>
                <span className="text-sm">{t('searchAllAssets')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
