import { useState, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import type { StagingRow } from '@/types'

interface Suggestion {
  readonly id: string
  readonly detected: string
  readonly matchPercent: number
  readonly target: string
}

interface HealthMetricsData {
  readonly schemaIntegrity: number
  readonly aliasConvergence: number
  readonly dataFreshness: string
}

interface AiSuggestionCardsProps {
  readonly suggestions: readonly Suggestion[]
  readonly stagingRows?: readonly StagingRow[]
}

function computeHealthMetrics(rows: readonly StagingRow[]): HealthMetricsData {
  const total = rows.length
  if (total === 0) {
    return { schemaIntegrity: 0, aliasConvergence: 0, dataFreshness: 'N/A' }
  }

  const readyCount = rows.filter((r) => r.status === 'ready').length
  const autoCount = rows.filter((r) => r.status === 'auto_corrected').length

  const schemaIntegrity = Math.round((readyCount / total) * 100)
  const aliasConvergence = Math.round(((readyCount + autoCount) / total) * 100)

  const mostRecent = rows.reduce((latest, row) => {
    const rowDate = new Date(row.createdAt).getTime()
    return rowDate > latest ? rowDate : latest
  }, 0)

  let dataFreshness = 'N/A'
  if (mostRecent > 0) {
    const diffMs = Date.now() - mostRecent
    const diffMinutes = Math.floor(diffMs / 60000)
    if (diffMinutes < 1) {
      dataFreshness = 'justNow'
    } else if (diffMinutes < 60) {
      dataFreshness = `${diffMinutes}m ago`
    } else {
      const diffHours = Math.floor(diffMinutes / 60)
      dataFreshness = `${diffHours}h ago`
    }
  }

  return { schemaIntegrity, aliasConvergence, dataFreshness }
}

export function AiSuggestionCards({ suggestions, stagingRows = [] }: AiSuggestionCardsProps) {
  const { t } = useTranslation('import')
  const queryClient = useQueryClient()
  const [ignoredIds, setIgnoredIds] = useState<ReadonlySet<string>>(new Set())
  const [isResolvingAll, setIsResolvingAll] = useState(false)

  const approveMutation = useMutation({
    mutationFn: (suggestion: Suggestion) =>
      api.put<{ success: boolean }>(`/api/import/staging/${suggestion.id}`, {
        status: 'auto_corrected',
        correctedValue: suggestion.target,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
    },
  })

  const handleApprove = useCallback(
    (suggestion: Suggestion) => {
      approveMutation.mutate(suggestion)
    },
    [approveMutation],
  )

  const handleIgnore = useCallback((id: string) => {
    setIgnoredIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }, [])

  const handleResolveAll = useCallback(async () => {
    setIsResolvingAll(true)
    try {
      const visibleSuggestions = suggestions.filter((s) => !ignoredIds.has(s.id))
      await Promise.all(
        visibleSuggestions.map((suggestion) =>
          api.put<{ success: boolean }>(`/api/import/staging/${suggestion.id}`, {
            status: 'auto_corrected',
            correctedValue: suggestion.target,
          }),
        ),
      )
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
    } finally {
      setIsResolvingAll(false)
    }
  }, [suggestions, ignoredIds, queryClient])

  const visibleSuggestions = suggestions.filter((s) => !ignoredIds.has(s.id))
  const healthMetrics = computeHealthMetrics(stagingRows)

  return (
    <div className="w-80 space-y-6 shrink-0 animate-wipe-in-v" style={{ animationDelay: '0.3s' }}>
      <div className="bg-surface-container p-6 border-b-4 border-secondary">
        <div className="flex items-center space-x-2 mb-4">
          <span
            className="material-symbols-outlined text-secondary"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            auto_fix_high
          </span>
          <h3 className="font-headline font-bold text-xs tracking-[0.2em] uppercase">
            {t('aliasMappingAi')}
          </h3>
        </div>
        <p className="text-xs text-outline mb-6 font-body">
          {t('aiDescription', { count: visibleSuggestions.length })}
        </p>
        <div className="space-y-4">
          {visibleSuggestions.map((sug) => (
            <div
              key={sug.id}
              className="bg-surface-container-highest p-4 border border-outline-variant/20 hover:border-secondary/50 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-mono text-outline">
                  {t('detected')}: &quot;{sug.detected}&quot;
                </span>
                <span className="text-[10px] font-bold text-secondary">
                  {sug.matchPercent}% {t('match')}
                </span>
              </div>
              <p className="text-xs font-bold text-on-surface">{t('mapTo')}: {sug.target}</p>
              <div className="mt-3 flex space-x-2">
                <button
                  onClick={() => handleApprove(sug)}
                  disabled={approveMutation.isPending}
                  className="flex-1 bg-secondary text-on-secondary py-1 text-[9px] font-bold uppercase disabled:opacity-50"
                >
                  {t('approve')}
                </button>
                <button
                  onClick={() => handleIgnore(sug.id)}
                  className="flex-1 border border-outline/30 py-1 text-[9px] font-bold uppercase hover:bg-surface"
                >
                  {t('ignore')}
                </button>
              </div>
            </div>
          ))}
        </div>
        {visibleSuggestions.length > 0 && (
          <button
            onClick={() => { void handleResolveAll() }}
            disabled={isResolvingAll}
            className="w-full mt-6 py-3 border border-secondary text-secondary font-headline font-bold text-[10px] tracking-widest hover:bg-secondary hover:text-on-secondary transition-all disabled:opacity-50"
          >
            {isResolvingAll ? '...' : t('resolveAllAutoMatches')}
          </button>
        )}
      </div>
      <HealthMetrics data={healthMetrics} />
    </div>
  )
}

function HealthMetrics({ data }: { readonly data: HealthMetricsData }) {
  const { t } = useTranslation('import')

  return (
    <div className="bg-surface-container-low p-6 border border-outline-variant/10">
      <h4 className="text-[10px] font-headline tracking-[0.2em] text-outline mb-4 uppercase">
        {t('ingestionHealth')}
      </h4>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-body">{t('schemaIntegrity')}</span>
          <span className="text-[11px] text-primary-container font-mono">{data.schemaIntegrity}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-body">{t('aliasConvergence')}</span>
          <span className="text-[11px] text-secondary font-mono">{data.aliasConvergence}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-body">{t('dataFreshness')}</span>
          <span className="text-[11px] text-outline font-mono">{data.dataFreshness === 'justNow' ? t('justNow') : data.dataFreshness}</span>
        </div>
      </div>
    </div>
  )
}
