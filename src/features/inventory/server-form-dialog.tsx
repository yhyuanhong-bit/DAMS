import { useState, useEffect, useCallback } from 'react'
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
import { useAuthStore } from '@/stores/auth-store'
import type { Server, DataCenter, DictEntry } from '@/types'

type DialogMode = 'create' | 'edit'

const SERVER_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'standby', label: 'Standby' },
  { value: 'down', label: 'Down' },
  { value: 'staging', label: 'Staging' },
] as const

const IP_PATTERN = /^(\d{1,3}\.){3}\d{1,3}$/

interface ServerFormState {
  readonly sn: string
  readonly assetTag: string
  readonly brand: string
  readonly model: string
  readonly mgmtIp: string
  readonly dataCenterId: string
  readonly subGroup: string
  readonly businessGroup: string
  readonly businessDivision: string
  readonly status: string
}

interface ServerFormErrors {
  readonly sn?: string
  readonly brand?: string
  readonly model?: string
  readonly mgmtIp?: string
}

const INITIAL_FORM: ServerFormState = {
  sn: '',
  assetTag: '',
  brand: '',
  model: '',
  mgmtIp: '',
  dataCenterId: '',
  subGroup: '',
  businessGroup: '',
  businessDivision: '',
  status: 'active',
}

function validateForm(form: ServerFormState): ServerFormErrors {
  const errors: Record<string, string> = {}

  if (!form.sn || form.sn.trim().length < 3) {
    errors.sn = 'Serial number is required (min 3 characters)'
  }
  if (!form.brand) {
    errors.brand = 'Brand is required'
  }
  if (!form.model || !form.model.trim()) {
    errors.model = 'Model is required'
  }
  if (form.mgmtIp && !IP_PATTERN.test(form.mgmtIp)) {
    errors.mgmtIp = 'Invalid IP format (e.g. 192.168.1.1)'
  }

  return errors
}

interface ServerFormDialogProps {
  readonly mode: DialogMode
  readonly server?: Server
  readonly trigger: React.ReactNode
  readonly onSuccess?: () => void
}

export function ServerFormDialog({ mode, server, trigger, onSuccess }: ServerFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<ServerFormState>(INITIAL_FORM)
  const [errors, setErrors] = useState<ServerFormErrors>({})
  const [apiError, setApiError] = useState('')
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)

  const { data: dcData } = useQuery({
    queryKey: ['data-centers'],
    queryFn: () => api.get<{ success: boolean; data: readonly DataCenter[] }>('/api/data-centers'),
    enabled: open,
  })

  const { data: brandData } = useQuery({
    queryKey: ['dictionary', 'Brand'],
    queryFn: () => api.get<{ success: boolean; data: readonly DictEntry[] }>('/api/dictionary?category=Brand'),
    enabled: open,
  })

  const dataCenters = dcData?.data ?? []
  const brands = brandData?.data ?? []

  const dcOptions = dataCenters.map((dc) => ({ value: dc.id, label: `${dc.name} (${dc.location})` }))
  const brandOptions = brands.map((b) => ({ value: b.standardVal, label: b.standardVal }))

  useEffect(() => {
    if (open && mode === 'edit' && server) {
      setForm({
        sn: server.sn,
        assetTag: server.assetTag ?? '',
        brand: server.brand,
        model: server.model,
        mgmtIp: server.mgmtIp ?? '',
        dataCenterId: server.dataCenterId ?? '',
        subGroup: server.subGroup,
        businessGroup: server.businessGroup,
        businessDivision: server.businessDivision,
        status: server.status,
      })
    } else if (open && mode === 'create') {
      setForm(INITIAL_FORM)
    }
    setErrors({})
    setApiError('')
  }, [open, mode, server])

  const updateField = useCallback((field: keyof ServerFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }, [])

  const mutation = useMutation({
    mutationFn: (data: ServerFormState) => {
      const payload = {
        ...data,
        sn: data.sn.toUpperCase(),
        assetTag: data.assetTag || null,
        mgmtIp: data.mgmtIp || null,
        dataCenterId: data.dataCenterId || null,
        uploaderUnitCode: user?.orgCode ?? 'UNKNOWN',
      }

      return mode === 'create'
        ? api.post<{ success: boolean; data: Server }>('/api/servers', payload)
        : api.put<{ success: boolean; data: Server }>(`/api/servers/${server?.sn}`, payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['servers'] })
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
              {mode === 'create' ? 'Register New Server' : `Edit Server ${server?.sn}`}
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
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Serial Number"
                  value={form.sn}
                  onChange={(e) => updateField('sn', e.target.value.toUpperCase())}
                  placeholder="SN-XXXXXX"
                  disabled={mode === 'edit'}
                  error={errors.sn}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label="Asset Tag"
                  value={form.assetTag}
                  onChange={(e) => updateField('assetTag', e.target.value)}
                  placeholder="Optional"
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Select
                  label="Brand"
                  value={form.brand}
                  onChange={(e) => updateField('brand', e.target.value)}
                  options={brandOptions}
                  placeholder="Select brand..."
                  error={errors.brand}
                />
                <Input
                  label="Model"
                  value={form.model}
                  onChange={(e) => updateField('model', e.target.value)}
                  placeholder="e.g. PowerEdge R740"
                  error={errors.model}
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Management IP"
                  value={form.mgmtIp}
                  onChange={(e) => updateField('mgmtIp', e.target.value)}
                  placeholder="192.168.x.x"
                  error={errors.mgmtIp}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Select
                  label="Data Center"
                  value={form.dataCenterId}
                  onChange={(e) => updateField('dataCenterId', e.target.value)}
                  options={dcOptions}
                  placeholder="Select DC..."
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <Input
                  label="Sub Group"
                  value={form.subGroup}
                  onChange={(e) => updateField('subGroup', e.target.value)}
                  placeholder="Sub group"
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label="Business Group"
                  value={form.businessGroup}
                  onChange={(e) => updateField('businessGroup', e.target.value)}
                  placeholder="Business group"
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label="Business Division"
                  value={form.businessDivision}
                  onChange={(e) => updateField('businessDivision', e.target.value)}
                  placeholder="Division"
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <Select
                label="Status"
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                options={[...SERVER_STATUS_OPTIONS]}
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
                Cancel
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
                ? 'Saving...'
                : mode === 'create'
                  ? 'Register Server'
                  : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
