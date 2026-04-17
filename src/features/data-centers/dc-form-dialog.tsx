import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
import type { DataCenter, OrgNode } from '@/types'

type DialogMode = 'create' | 'edit'

interface DcFormState {
  readonly name: string
  readonly location: string
  readonly country: string
  readonly factory: string
  readonly building: string
  readonly floor: string
  readonly ownerUnitCode: string
  readonly status: string
}

interface DcFormErrors {
  readonly name?: string
  readonly location?: string
  readonly country?: string
  readonly ownerUnitCode?: string
}

const INITIAL_FORM: DcFormState = {
  name: '',
  location: '',
  country: '',
  factory: '',
  building: '',
  floor: '',
  ownerUnitCode: '',
  status: 'operational',
}

function createValidateForm(t: (key: string) => string) {
  return function validateForm(form: DcFormState): DcFormErrors {
    const errors: Record<string, string> = {}

    if (!form.name.trim()) {
      errors.name = t('errorNameRequired')
    }
    if (!form.location.trim()) {
      errors.location = t('errorLocationRequired')
    }
    if (!form.country.trim()) {
      errors.country = t('errorCountryRequired')
    }
    if (!form.ownerUnitCode) {
      errors.ownerUnitCode = t('errorOwnerRequired')
    }

    return errors
  }
}

function flattenOrgs(nodes: readonly OrgNode[]): readonly { value: string; label: string }[] {
  const result: { value: string; label: string }[] = []
  function walk(list: readonly OrgNode[], depth: number) {
    for (const node of list) {
      const prefix = depth > 0 ? '\u00A0'.repeat(depth * 2) + '└ ' : ''
      result.push({ value: node.code, label: `${prefix}${node.name} (${node.code})` })
      if (node.children) {
        walk(node.children, depth + 1)
      }
    }
  }
  walk(nodes, 0)
  return result
}

interface DcFormDialogProps {
  readonly mode: DialogMode
  readonly dataCenter?: DataCenter
  readonly trigger: React.ReactNode
  readonly onSuccess?: () => void
}

export function DcFormDialog({ mode, dataCenter, trigger, onSuccess }: DcFormDialogProps) {
  const { t } = useTranslation('dataCenters')
  const { t: tCommon } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<DcFormState>(INITIAL_FORM)
  const [errors, setErrors] = useState<DcFormErrors>({})
  const [apiError, setApiError] = useState('')
  const queryClient = useQueryClient()
  const validateForm = createValidateForm(t)

  const dcStatusOptions = [
    { value: 'operational', label: t('operational') },
    { value: 'maintenance', label: t('maintenance') },
    { value: 'staging', label: t('staging') },
  ]

  const { data: orgData } = useQuery({
    queryKey: qk.organizations.list(),
    queryFn: () => api.get<{ success: boolean; data: readonly OrgNode[] }>('/api/organizations'),
    enabled: open,
  })

  const orgOptions = orgData?.data ? flattenOrgs(orgData.data) : []

  useEffect(() => {
    if (open && mode === 'edit' && dataCenter) {
      setForm({
        name: dataCenter.name,
        location: dataCenter.location,
        country: dataCenter.country,
        factory: dataCenter.factory,
        building: dataCenter.building,
        floor: dataCenter.floor,
        ownerUnitCode: dataCenter.ownerUnitCode,
        status: dataCenter.status,
      })
    } else if (open && mode === 'create') {
      setForm(INITIAL_FORM)
    }
    setErrors({})
    setApiError('')
  }, [open, mode, dataCenter])

  const updateField = useCallback((field: keyof DcFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }, [])

  const mutation = useMutation({
    mutationFn: (data: DcFormState) => {
      const payload = {
        ...data,
        factory: data.factory || null,
        building: data.building || null,
        floor: data.floor || null,
      }

      return mode === 'create'
        ? api.post<{ success: boolean; data: DataCenter }>('/api/data-centers', payload)
        : api.put<{ success: boolean; data: DataCenter }>(`/api/data-centers/${dataCenter?.id}`, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.dataCenters.list() })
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
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {mode === 'create' ? t('createDc') : t('editDcTitle', { name: dataCenter?.name })}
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
                label={t('name')}
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder={t('namePlaceholder')}
                error={errors.name}
                className="bg-[var(--color-surface-lowest)]"
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label={t('location')}
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder={t('locationPlaceholder')}
                  error={errors.location}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('country')}
                  value={form.country}
                  onChange={(e) => updateField('country', e.target.value)}
                  placeholder={t('countryPlaceholder')}
                  error={errors.country}
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <Input
                  label={t('factory')}
                  value={form.factory}
                  onChange={(e) => updateField('factory', e.target.value)}
                  placeholder={t('factoryPlaceholder')}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('building')}
                  value={form.building}
                  onChange={(e) => updateField('building', e.target.value)}
                  placeholder={t('buildingPlaceholder')}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('floor')}
                  value={form.floor}
                  onChange={(e) => updateField('floor', e.target.value)}
                  placeholder={t('floorPlaceholder')}
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <Select
                label={t('ownerUnit')}
                value={form.ownerUnitCode}
                onChange={(e) => updateField('ownerUnitCode', e.target.value)}
                options={[...orgOptions]}
                placeholder={t('ownerUnitSelect')}
                error={errors.ownerUnitCode}
              />

              <Select
                label={t('status')}
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                options={dcStatusOptions}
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
                  ? t('createDcBtn')
                  : t('saveChanges')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
