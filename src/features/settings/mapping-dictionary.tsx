import { useState, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { DictFormDialog } from '@/features/dictionary/dict-form-dialog'
import type { DictEntry } from '@/types'

interface MappingEntry {
  readonly id: string
  readonly sourceString: string
  readonly canonicalName: string
  readonly type: string
  readonly autoMap: boolean
}

interface MappingDictionaryProps {
  readonly mappings: readonly MappingEntry[]
}

const CATEGORY_MAP: Record<string, string> = {
  Brands: 'Brand',
  Departments: 'Department',
  Units: 'Unit',
}

export function MappingDictionary({ mappings }: MappingDictionaryProps) {
  const { t } = useTranslation('settings')
  const queryClient = useQueryClient()
  const tabs = [
    { key: 'Brands', label: t('brands') },
    { key: 'Departments', label: t('departments') },
    { key: 'Units', label: t('units') },
  ] as const
  const [activeTab, setActiveTab] = useState<string>('Brands')
  const [optimisticToggles, setOptimisticToggles] = useState<ReadonlyMap<string, boolean>>(new Map())

  const toggleAutoMapMutation = useMutation({
    mutationFn: ({ id, autoMap }: { id: string; autoMap: boolean }) =>
      api.put<{ success: boolean }>(`/api/dictionary/${id}`, { autoMap }),
    onSuccess: (_data, variables) => {
      setOptimisticToggles((prev) => {
        const next = new Map(prev)
        next.delete(variables.id)
        return next
      })
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
    },
    onError: (_error, variables) => {
      setOptimisticToggles((prev) => {
        const next = new Map(prev)
        next.delete(variables.id)
        return next
      })
    },
  })

  const handleToggleAutoMap = useCallback(
    (entry: MappingEntry) => {
      const newValue = !entry.autoMap
      setOptimisticToggles((prev) => {
        const next = new Map(prev)
        next.set(entry.id, newValue)
        return next
      })
      toggleAutoMapMutation.mutate({ id: entry.id, autoMap: newValue })
    },
    [toggleAutoMapMutation],
  )

  const getAutoMapValue = useCallback(
    (entry: MappingEntry): boolean => {
      const optimistic = optimisticToggles.get(entry.id)
      return optimistic !== undefined ? optimistic : entry.autoMap
    },
    [optimisticToggles],
  )

  const filteredCategory = CATEGORY_MAP[activeTab]
  const filteredMappings = filteredCategory
    ? mappings.filter((m) => m.type === filteredCategory)
    : mappings

  return (
    <div className="col-span-12 lg:col-span-8 space-y-6">
      <div className="bg-surface-container-low p-1">
        <div className="bg-surface-container-highest p-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h2 className="font-headline font-bold text-sm tracking-widest uppercase text-on-surface">
              {t('mappingDictionary')}
            </h2>
            <div className="flex gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase ${activeTab === tab.key ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container text-outline'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <DictFormDialog
            mode="create"
            trigger={
              <button type="button" className="text-primary-container flex items-center gap-2 hover:brightness-110">
                <span className="material-symbols-outlined text-sm">add_circle</span>
                <span className="text-[10px] font-headline font-bold tracking-widest uppercase">
                  {t('newMapping')}
                </span>
              </button>
            }
          />
        </div>
        <div className="p-6">
          <table className="w-full text-left border-separate border-spacing-y-1">
            <thead>
              <tr className="bg-surface-container-low text-[10px] font-headline tracking-widest uppercase text-outline">
                <th className="px-4 py-3 font-medium">{t('sourceString')}</th>
                <th className="px-4 py-3 font-medium">{t('canonicalName')}</th>
                <th className="px-4 py-3 font-medium">{t('type')}</th>
                <th className="px-4 py-3 font-medium">{t('autoMap')}</th>
                <th className="px-4 py-3 font-medium text-right">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="font-body text-xs">
              {filteredMappings.map((entry) => {
                const autoMapValue = getAutoMapValue(entry)
                return (
                  <tr
                    key={entry.id}
                    className="bg-surface hover:bg-surface-container transition-colors group"
                  >
                    <td className="px-4 py-4 font-mono text-secondary">
                      &quot;{entry.sourceString}&quot;
                    </td>
                    <td className="px-4 py-4 font-bold text-on-surface">{entry.canonicalName}</td>
                    <td className="px-4 py-4 text-outline">{entry.type}</td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggleAutoMap(entry)}
                        className={`w-8 h-4 border flex items-center px-0.5 transition-colors ${autoMapValue ? 'bg-primary-container/20 border-primary-container' : 'bg-surface-container-highest border-outline/30 justify-end'}`}
                      >
                        <div
                          className={`w-3 h-3 transition-colors ${autoMapValue ? 'bg-primary-container' : 'bg-outline/50'}`}
                        />
                      </button>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <DictFormDialog
                        mode="edit"
                        entry={{
                          id: entry.id,
                          category: entry.type,
                          standardVal: entry.canonicalName,
                          aliasVals: entry.sourceString.split(', ').filter(Boolean),
                          autoMap: autoMapValue,
                          createdAt: '',
                          updatedAt: '',
                        } satisfies DictEntry}
                        trigger={
                          <button type="button">
                            <span className="material-symbols-outlined text-outline group-hover:text-primary cursor-pointer text-lg">
                              more_vert
                            </span>
                          </button>
                        }
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
