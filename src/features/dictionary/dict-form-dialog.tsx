import { useState, useEffect, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import type { DictEntry } from '@/types'

type DialogMode = 'create' | 'edit'

function useCategoryOptions() {
  const { t } = useTranslation('dictionary')
  return [
    { value: 'Country', label: t('categoryCountry') },
    { value: 'Brand', label: t('categoryBrand') },
    { value: 'Dept', label: t('categoryDepartment') },
    { value: 'Status', label: t('categoryStatus') },
    { value: 'Unit', label: t('categoryUnit') },
  ]
}

interface DictFormState {
  readonly category: string
  readonly standardVal: string
  readonly aliasText: string
  readonly autoMap: boolean
}

interface DictFormErrors {
  readonly category?: string
  readonly standardVal?: string
}

const INITIAL_FORM: DictFormState = {
  category: '',
  standardVal: '',
  aliasText: '',
  autoMap: true,
}

function createValidateForm(t: (key: string) => string) {
  return function validateForm(form: DictFormState): DictFormErrors {
    const errors: Record<string, string> = {}

    if (!form.category) {
      errors.category = t('errorCategoryRequired')
    }
    if (!form.standardVal.trim()) {
      errors.standardVal = t('errorStandardRequired')
    }

    return errors
  }
}

function parseAliases(text: string): readonly string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

interface DictFormDialogProps {
  readonly mode: DialogMode
  readonly entry?: DictEntry
  readonly trigger: React.ReactNode
  readonly onSuccess?: () => void
}

export function DictFormDialog({ mode, entry, trigger, onSuccess }: DictFormDialogProps) {
  const { t } = useTranslation('dictionary')
  const { t: tCommon } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<DictFormState>(INITIAL_FORM)
  const [errors, setErrors] = useState<DictFormErrors>({})
  const [apiError, setApiError] = useState('')
  const queryClient = useQueryClient()
  const categoryOptions = useCategoryOptions()
  const validateForm = createValidateForm(t)

  useEffect(() => {
    if (open && mode === 'edit' && entry) {
      setForm({
        category: entry.category,
        standardVal: entry.standardVal,
        aliasText: entry.aliasVals.join(', '),
        autoMap: entry.autoMap,
      })
    } else if (open && mode === 'create') {
      setForm(INITIAL_FORM)
    }
    setErrors({})
    setApiError('')
  }, [open, mode, entry])

  const updateField = useCallback((field: keyof DictFormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }, [])

  const mutation = useMutation({
    mutationFn: (data: DictFormState) => {
      const payload = {
        category: data.category,
        standardVal: data.standardVal,
        aliasVals: parseAliases(data.aliasText),
        autoMap: data.autoMap,
      }

      return mode === 'create'
        ? api.post<{ success: boolean; data: DictEntry }>('/api/dictionary', payload)
        : api.put<{ success: boolean; data: DictEntry }>(`/api/dictionary/${entry?.id}`, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
      setOpen(false)
      onSuccess?.()
    },
    onError: (err: Error) => {
      setApiError(err.message)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setApiError('')

    const validationErrors = validateForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    mutation.mutate(form)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {mode === 'create' ? t('newDictionaryEntry') : t('editEntry', { name: entry?.standardVal })}
            </DialogTitle>
            <DialogClose asChild>
              <button
                type="button"
                className="text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </DialogClose>
          </DialogHeader>

          <DialogBody>
            <div className="space-y-5">
              <Select
                label={t('categoryLabel')}
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                options={[...categoryOptions]}
                placeholder={t('selectCategory')}
                error={errors.category}
              />

              <Input
                label={t('standardValueLabel')}
                value={form.standardVal}
                onChange={(e) => updateField('standardVal', e.target.value)}
                placeholder={t('standardValuePlaceholder')}
                error={errors.standardVal}
                className="bg-[var(--color-surface-lowest)]"
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest pl-1">
                  {t('aliasValuesLabel')}
                </label>
                <input
                  type="text"
                  value={form.aliasText}
                  onChange={(e) => updateField('aliasText', e.target.value)}
                  placeholder={t('aliasValuesPlaceholder')}
                  className="w-full bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-3 py-2 text-sm text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:border-[var(--color-primary-fixed)] focus:outline-none transition-colors"
                />
                <span className="text-[10px] text-[var(--color-outline)]">
                  {t('aliasValuesHint')}
                </span>
              </div>

              {/* Auto-Map Toggle */}
              <div className="flex items-center justify-between py-2">
                <div>
                  <label className="text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest">
                    {t('autoMapLabel')}
                  </label>
                  <p className="text-[10px] text-[var(--color-outline)] mt-0.5">
                    {t('autoMapDescription')}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.autoMap}
                  onClick={() => updateField('autoMap', !form.autoMap)}
                  className={`relative inline-flex h-6 w-11 items-center transition-colors ${
                    form.autoMap
                      ? 'bg-[var(--color-primary-container)]'
                      : 'bg-[var(--color-surface-highest)]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform transition-transform ${
                      form.autoMap
                        ? 'translate-x-6 bg-[var(--color-on-primary-container)]'
                        : 'translate-x-1 bg-[var(--color-outline)]'
                    }`}
                  />
                </button>
              </div>

              {apiError ? (
                <div className="text-[10px] text-[var(--color-error)] bg-[var(--color-error-container)]/10 px-3 py-2 border-l-2 border-[var(--color-error)]">
                  {apiError}
                </div>
              ) : null}
            </div>
          </DialogBody>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary" size="sm">
                {tCommon('cancel')}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={mutation.isPending}
              icon={mutation.isPending ? 'hourglass_empty' : 'save'}
            >
              {mutation.isPending
                ? t('saving')
                : mode === 'create'
                  ? t('createEntry')
                  : t('saveChanges')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
