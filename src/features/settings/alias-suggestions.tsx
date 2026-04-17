import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'

interface AliasSuggestion {
  readonly id: string
  readonly unmappedImport: string
  readonly confidence: number
  readonly suggestedAlias: string
}

interface AliasSuggestionsProps {
  readonly suggestions: readonly AliasSuggestion[]
}

export function AliasSuggestions({ suggestions }: AliasSuggestionsProps) {
  const { t } = useTranslation('settings')
  const queryClient = useQueryClient()

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      api.put<{ success: boolean }>(`/api/dictionary/requests/${id}`, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.requests() })
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
    },
  })

  return (
    <div className="col-span-12 bg-surface-container-low p-6 border-t-2 border-secondary">
      <div className="flex items-center gap-3 mb-6">
        <span
          className="material-symbols-outlined text-secondary"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          auto_awesome
        </span>
        <h2 className="font-headline font-bold text-sm tracking-widest uppercase text-on-surface">
          {t('aliasManagement')}
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suggestions.map((sug) => {
          const isPending = reviewMutation.isPending && reviewMutation.variables?.id === sug.id
          return (
            <div
              key={sug.id}
              className="bg-surface-container border border-outline-variant/10 p-4 relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 p-2 bg-secondary/10 text-secondary text-[8px] font-black uppercase tracking-tighter">
                {sug.confidence}%
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[10px] text-outline font-headline uppercase tracking-widest">
                  {t('unmappedImport')}
                </span>
                <span className="font-mono text-sm text-on-surface">
                  &quot;{sug.unmappedImport}&quot;
                </span>
                <span className="material-symbols-outlined text-outline text-sm my-1">
                  subdirectory_arrow_right
                </span>
                <span className="text-[10px] text-outline font-headline uppercase tracking-widest">
                  {t('suggestedAliasFor')}
                </span>
                <span className="font-bold text-sm text-primary">{sug.suggestedAlias}</span>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => reviewMutation.mutate({ id: sug.id, status: 'approved' })}
                  disabled={isPending}
                  className="flex-1 py-2 bg-secondary text-on-secondary text-[10px] font-black uppercase tracking-widest disabled:opacity-50 transition-opacity"
                >
                  {isPending && reviewMutation.variables?.status === 'approved' ? 'Approving...' : t('approve')}
                </button>
                <button
                  type="button"
                  onClick={() => reviewMutation.mutate({ id: sug.id, status: 'rejected' })}
                  disabled={isPending}
                  className="px-4 py-2 bg-surface-container-highest text-outline text-[10px] font-black uppercase tracking-widest disabled:opacity-50 transition-opacity"
                >
                  {isPending && reviewMutation.variables?.status === 'rejected' ? 'Ignoring...' : t('ignore')}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
