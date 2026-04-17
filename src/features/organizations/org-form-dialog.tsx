import { useState, useEffect, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
import type { OrgNode } from '@/types'

type DialogMode = 'create' | 'edit'

function useOrgLevelOptions() {
  const { t } = useTranslation('organizations')
  return [
    { value: 'Group', label: t('levelGroup') },
    { value: 'SubGroup', label: t('levelSubGroup') },
    { value: 'BG', label: t('levelBG') },
    { value: 'BU', label: t('levelBU') },
  ]
}

interface OrgFormState {
  readonly name: string
  readonly code: string
  readonly level: string
  readonly parentId: string
}

interface OrgFormErrors {
  readonly name?: string
  readonly code?: string
  readonly level?: string
}

const INITIAL_FORM: OrgFormState = {
  name: '',
  code: '',
  level: 'Group',
  parentId: '',
}

function createValidateForm(t: (key: string) => string) {
  return function validateForm(form: OrgFormState): OrgFormErrors {
    const errors: Record<string, string> = {}

    if (!form.name.trim()) {
      errors.name = t('errorNameRequired')
    }
    if (!form.code.trim()) {
      errors.code = t('errorCodeRequired')
    }
    if (!form.level) {
      errors.level = t('errorLevelRequired')
    }

    return errors
  }
}

interface OrgFlat {
  readonly value: string
  readonly label: string
}

function flattenOrgs(nodes: readonly OrgNode[], excludeId?: string): readonly OrgFlat[] {
  const result: OrgFlat[] = []
  function walk(list: readonly OrgNode[], depth: number) {
    for (const node of list) {
      if (node.id === excludeId) continue
      const prefix = depth > 0 ? '\u00A0'.repeat(depth * 2) + '└ ' : ''
      result.push({ value: node.id, label: `${prefix}${node.name} (${node.code})` })
      if (node.children) {
        walk(node.children, depth + 1)
      }
    }
  }
  walk(nodes, 0)
  return result
}

interface OrgFormDialogProps {
  readonly mode: DialogMode
  readonly org?: OrgNode
  readonly trigger: React.ReactNode
  readonly onSuccess?: () => void
}

export function OrgFormDialog({ mode, org, trigger, onSuccess }: OrgFormDialogProps) {
  const { t } = useTranslation('organizations')
  const { t: tCommon } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<OrgFormState>(INITIAL_FORM)
  const [errors, setErrors] = useState<OrgFormErrors>({})
  const [apiError, setApiError] = useState('')
  const queryClient = useQueryClient()
  const orgLevelOptions = useOrgLevelOptions()
  const validateForm = createValidateForm(t)

  const { data: orgData } = useQuery({
    queryKey: qk.organizations.list(),
    queryFn: () => api.get<{ success: boolean; data: readonly OrgNode[] }>('/api/organizations'),
    enabled: open,
  })

  const parentOptions = orgData?.data ? flattenOrgs(orgData.data, org?.id) : []

  useEffect(() => {
    if (open && mode === 'edit' && org) {
      setForm({
        name: org.name,
        code: org.code,
        level: org.level,
        parentId: org.parentId ?? '',
      })
    } else if (open && mode === 'create') {
      setForm(INITIAL_FORM)
    }
    setErrors({})
    setApiError('')
  }, [open, mode, org])

  const updateField = useCallback((field: keyof OrgFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }, [])

  const mutation = useMutation({
    mutationFn: (data: OrgFormState) => {
      const payload = {
        name: data.name,
        code: data.code.toUpperCase(),
        level: data.level,
        parentId: data.parentId || null,
      }

      return mode === 'create'
        ? api.post<{ success: boolean; data: OrgNode }>('/api/organizations', payload)
        : api.put<{ success: boolean; data: OrgNode }>(`/api/organizations/${org?.id}`, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.organizations.list() })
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
              {mode === 'create' ? t('newOrganization') : t('editOrganization', { name: org?.name })}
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
              <Input
                label={t('orgName')}
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder={t('orgNamePlaceholder')}
                error={errors.name}
                className="bg-[var(--color-surface-lowest)]"
              />

              <Input
                label={t('orgCode')}
                value={form.code}
                onChange={(e) => updateField('code', e.target.value.toUpperCase())}
                placeholder={t('orgCodePlaceholder')}
                error={errors.code}
                className="bg-[var(--color-surface-lowest)] font-mono"
              />

              <Select
                label={t('orgLevel')}
                value={form.level}
                onChange={(e) => updateField('level', e.target.value)}
                options={[...orgLevelOptions]}
                error={errors.level}
              />

              <Select
                label={t('parentOrganization')}
                value={form.parentId}
                onChange={(e) => updateField('parentId', e.target.value)}
                options={[...parentOptions]}
                placeholder={t('noParent')}
              />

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
                  ? t('createOrganization')
                  : t('saveChanges')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
