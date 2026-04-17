import { useState, useEffect, useCallback, useMemo } from 'react'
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
import { useAuthStore } from '@/stores/auth-store'
import type { Server, DataCenter, DictEntry } from '@/types'

import { ServerFormHardwareSection } from './server-form-hardware-section'
import {
  INITIAL_HARDWARE,
  formatNetworkInterfaces,
  parseNetworkInterfaces,
  type HardwareFormState,
} from './server-form-utils'

type DialogMode = 'create' | 'edit'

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

interface ServerFormDialogProps {
  readonly mode: DialogMode
  readonly server?: Server
  readonly trigger: React.ReactNode
  readonly onSuccess?: () => void
}

export function ServerFormDialog({ mode, server, trigger, onSuccess }: ServerFormDialogProps) {
  const { t } = useTranslation('inventory')
  const { t: tCommon } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<ServerFormState>(INITIAL_FORM)
  const [hardware, setHardware] = useState<HardwareFormState>(INITIAL_HARDWARE)
  const [hwExpanded, setHwExpanded] = useState(false)
  const [errors, setErrors] = useState<ServerFormErrors>({})
  const [apiError, setApiError] = useState('')
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)

  const statusOptions = useMemo(() => [
    { value: 'active', label: t('active') },
    { value: 'standby', label: t('standby') },
    { value: 'down', label: t('down') },
    { value: 'staging', label: t('staging') },
  ], [t])

  function validateForm(formData: ServerFormState): ServerFormErrors {
    const validationErrors: Record<string, string> = {}

    if (!formData.sn || formData.sn.trim().length < 3) {
      validationErrors.sn = t('errorSnRequired')
    }
    if (!formData.brand) {
      validationErrors.brand = t('errorBrandRequired')
    }
    if (!formData.model || !formData.model.trim()) {
      validationErrors.model = t('errorModelRequired')
    }
    if (formData.mgmtIp && !IP_PATTERN.test(formData.mgmtIp)) {
      validationErrors.mgmtIp = t('errorInvalidIp')
    }

    return validationErrors
  }

  const { data: dcData } = useQuery({
    queryKey: qk.dataCenters.list(),
    queryFn: () => api.get<{ success: boolean; data: readonly DataCenter[] }>('/api/data-centers'),
    enabled: open,
  })

  const { data: brandData } = useQuery({
    queryKey: qk.dictionary.entries('Brand'),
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
      const hasHw = server.cpuModel || server.cpuCores || server.memoryTotalTb || server.storageTotalTb
      setHardware({
        cpuModel: server.cpuModel ?? '',
        cpuCores: server.cpuCores != null ? String(server.cpuCores) : '',
        cpuThreads: server.cpuThreads != null ? String(server.cpuThreads) : '',
        cpuClockGhz: server.cpuClockGhz != null ? String(server.cpuClockGhz) : '',
        memoryTotalTb: server.memoryTotalTb != null ? String(server.memoryTotalTb) : '',
        memoryType: server.memoryType ?? '',
        memoryModules: server.memoryModules ?? '',
        storageTotalTb: server.storageTotalTb != null ? String(server.storageTotalTb) : '',
        storageType: server.storageType ?? '',
        storageRaidConfig: server.storageRaidConfig ?? '',
        networkInterfaces: formatNetworkInterfaces(server.networkInterfaces),
      })
      setHwExpanded(Boolean(hasHw))
    } else if (open && mode === 'create') {
      setForm(INITIAL_FORM)
      setHardware(INITIAL_HARDWARE)
      setHwExpanded(false)
    }
    setErrors({})
    setApiError('')
  }, [open, mode, server])

  const updateField = useCallback((field: keyof ServerFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }, [])

  const updateHardwareField = useCallback((field: keyof HardwareFormState, value: string) => {
    setHardware((prev) => ({ ...prev, [field]: value }))
  }, [])

  const mutation = useMutation({
    mutationFn: (data: ServerFormState) => {
      const hwPayload = {
        cpuModel: hardware.cpuModel || null,
        cpuCores: hardware.cpuCores ? Number(hardware.cpuCores) : null,
        cpuThreads: hardware.cpuThreads ? Number(hardware.cpuThreads) : null,
        cpuClockGhz: hardware.cpuClockGhz ? Number(hardware.cpuClockGhz) : null,
        memoryTotalTb: hardware.memoryTotalTb ? Number(hardware.memoryTotalTb) : null,
        memoryType: hardware.memoryType || null,
        memoryModules: hardware.memoryModules || null,
        storageTotalTb: hardware.storageTotalTb ? Number(hardware.storageTotalTb) : null,
        storageType: hardware.storageType || null,
        storageRaidConfig: hardware.storageRaidConfig || null,
        networkInterfaces: hardware.networkInterfaces ? parseNetworkInterfaces(hardware.networkInterfaces) : null,
      }

      const payload = {
        ...data,
        ...hwPayload,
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
      void queryClient.invalidateQueries({ queryKey: qk.servers.all })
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
              {mode === 'create' ? t('createServer') : `${t('editServer')} ${server?.sn}`}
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
                  label={t('serialNumber')}
                  value={form.sn}
                  onChange={(e) => updateField('sn', e.target.value.toUpperCase())}
                  placeholder={t('serialNumberPlaceholder')}
                  disabled={mode === 'edit'}
                  error={errors.sn}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('assetTag')}
                  value={form.assetTag}
                  onChange={(e) => updateField('assetTag', e.target.value)}
                  placeholder={t('assetTagPlaceholder')}
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Select
                  label={t('brand')}
                  value={form.brand}
                  onChange={(e) => updateField('brand', e.target.value)}
                  options={brandOptions}
                  placeholder={t('selectBrand')}
                  error={errors.brand}
                />
                <Input
                  label={t('model')}
                  value={form.model}
                  onChange={(e) => updateField('model', e.target.value)}
                  placeholder={t('modelPlaceholder')}
                  error={errors.model}
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label={t('mgmtIp')}
                  value={form.mgmtIp}
                  onChange={(e) => updateField('mgmtIp', e.target.value)}
                  placeholder={t('mgmtIpPlaceholder')}
                  error={errors.mgmtIp}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Select
                  label={t('dataCenter')}
                  value={form.dataCenterId}
                  onChange={(e) => updateField('dataCenterId', e.target.value)}
                  options={dcOptions}
                  placeholder={t('selectDc')}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <Input
                  label={t('subGroup')}
                  value={form.subGroup}
                  onChange={(e) => updateField('subGroup', e.target.value)}
                  placeholder={t('subGroupPlaceholder')}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('businessGroup')}
                  value={form.businessGroup}
                  onChange={(e) => updateField('businessGroup', e.target.value)}
                  placeholder={t('businessGroupPlaceholder')}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('businessDivision')}
                  value={form.businessDivision}
                  onChange={(e) => updateField('businessDivision', e.target.value)}
                  placeholder={t('divisionPlaceholder')}
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>

              <Select
                label={t('status')}
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                options={statusOptions}
              />

              <ServerFormHardwareSection
                hardware={hardware}
                expanded={hwExpanded}
                onToggle={() => setHwExpanded((prev) => !prev)}
                onUpdate={updateHardwareField}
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
                  ? t('createServerBtn')
                  : t('saveChanges')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
