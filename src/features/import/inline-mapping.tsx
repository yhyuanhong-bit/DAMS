import { useState, useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import type { DictEntry } from '@/types'

interface InlineMappingProps {
  readonly rowId: string
  readonly unmatchedValue: string
  readonly suggestedMatch: string | null
  readonly onClose: () => void
}

interface AutocompleteOption {
  readonly id: string
  readonly category: string
  readonly standardVal: string
}

export function InlineMapping({ rowId, unmatchedValue, suggestedMatch, onClose }: InlineMappingProps) {
  const { t } = useTranslation('import')
  const queryClient = useQueryClient()
  const [standardValue, setStandardValue] = useState(suggestedMatch ?? '')
  const [category, setCategory] = useState('Brand')
  const [showDropdown, setShowDropdown] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const { data: dictData } = useQuery({
    queryKey: qk.dictionary.all,
    queryFn: () => api.get<{ success: boolean; data: readonly DictEntry[] }>('/api/dictionary'),
  })

  const dictEntries = dictData?.data ?? []

  const filteredOptions: readonly AutocompleteOption[] = dictEntries
    .filter((entry) => {
      if (!standardValue.trim()) return true
      return entry.standardVal.toLowerCase().includes(standardValue.toLowerCase())
    })
    .slice(0, 8)
    .map((entry) => ({
      id: entry.id,
      category: entry.category,
      standardVal: entry.standardVal,
    }))

  const createAliasMutation = useMutation({
    mutationFn: async () => {
      if (!standardValue.trim()) {
        throw new Error(t('standardValueRequired'))
      }

      // Check if a dictionary entry exists for this standard value
      const existingEntry = dictEntries.find(
        (e) => e.standardVal.toLowerCase() === standardValue.toLowerCase(),
      )

      if (existingEntry) {
        // Add the unmatched value as an alias to existing entry
        const updatedAliases = [...existingEntry.aliasVals, unmatchedValue]
        await api.put(`/api/dictionary/${existingEntry.id}`, {
          aliasVals: updatedAliases,
        })
      } else {
        // Create new dictionary entry with the unmatched value as an alias
        await api.post('/api/dictionary', {
          category,
          standardVal: standardValue,
          aliasVals: [unmatchedValue],
          autoMap: true,
        })
      }

      // Update the staging row to auto_corrected
      await api.put(`/api/import/staging/${rowId}`, {
        status: 'auto_corrected',
        correctedValue: standardValue,
        matchConfidence: 1.0,
      })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
      onClose()
    },
    onError: (err: Error) => {
      setError(err.message)
    },
  })

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSelect = (option: AutocompleteOption) => {
    setStandardValue(option.standardVal)
    setCategory(option.category)
    setShowDropdown(false)
  }

  const handleSubmit = () => {
    setError('')
    if (!standardValue.trim()) {
      setError(t('standardValueRequired'))
      return
    }
    createAliasMutation.mutate()
  }

  return (
    <tr className="bg-surface-container-highest/50">
      <td colSpan={6} className="p-0">
        <div className="px-4 py-3 border-l-2 border-primary-container animate-wipe-in-v">
          <div className="flex items-start gap-4">
            {/* Unmatched value display */}
            <div className="flex-shrink-0">
              <span className="text-[10px] font-headline uppercase tracking-widest text-outline block mb-1">
                {t('unmatchedValue')}
              </span>
              <span className="text-xs font-mono font-bold text-error bg-error-container/10 px-2 py-1 inline-block">
                {unmatchedValue}
              </span>
            </div>

            <span className="material-symbols-outlined text-outline mt-5 text-sm">arrow_forward</span>

            {/* Standard value input with autocomplete */}
            <div className="flex-1 max-w-xs relative" ref={dropdownRef}>
              <span className="text-[10px] font-headline uppercase tracking-widest text-outline block mb-1">
                {t('mapToStandard')}
              </span>
              <input
                ref={inputRef}
                type="text"
                value={standardValue}
                onChange={(e) => {
                  setStandardValue(e.target.value)
                  setShowDropdown(true)
                  setError('')
                }}
                onFocus={() => setShowDropdown(true)}
                placeholder={t('typeOrSelect')}
                className="w-full bg-surface-container border-b border-outline/30 px-3 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none transition-colors"
              />

              {showDropdown && filteredOptions.length > 0 ? (
                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-surface-container-low border border-outline/20 shadow-lg max-h-40 overflow-y-auto">
                  {filteredOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelect(option)}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-container-highest transition-colors flex justify-between items-center"
                    >
                      <span className="font-medium">{option.standardVal}</span>
                      <span className="text-[9px] text-outline uppercase">{option.category}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Category selector (for new entries) */}
            <div className="flex-shrink-0">
              <span className="text-[10px] font-headline uppercase tracking-widest text-outline block mb-1">
                {t('categoryLabel')}
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="text-[10px] bg-surface-container border-b border-outline/30 px-2 py-1.5"
              >
                <option value="Brand">Brand</option>
                <option value="Country">Country</option>
                <option value="Dept">Dept</option>
                <option value="Status">Status</option>
                <option value="Unit">Unit</option>
              </select>
            </div>

            {/* Action buttons */}
            <div className="flex items-end gap-1 mt-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={createAliasMutation.isPending}
                className="bg-primary-container text-on-primary-container px-3 py-1.5 text-[10px] font-bold uppercase disabled:opacity-50 hover:brightness-110 transition-all"
              >
                {createAliasMutation.isPending ? t('applying') : t('applyMapping')}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-outline hover:text-on-surface px-2 py-1.5 text-[10px] uppercase transition-colors"
              >
                {t('cancelMapping')}
              </button>
            </div>
          </div>

          {error ? (
            <div className="mt-2 text-[10px] text-error bg-error-container/10 px-3 py-1 border-l-2 border-error">
              {error}
            </div>
          ) : null}
        </div>
      </td>
    </tr>
  )
}
