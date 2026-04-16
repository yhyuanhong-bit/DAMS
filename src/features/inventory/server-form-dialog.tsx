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
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import type { Server, DataCenter, DictEntry } from '@/types'

type DialogMode = 'create' | 'edit'

const IP_PATTERN = /^(\d{1,3}\.){3}\d{1,3}$/

interface HardwareFormState {
  readonly cpuModel: string
  readonly cpuCores: string
  readonly cpuThreads: string
  readonly cpuClockGhz: string
  readonly memoryTotalTb: string
  readonly memoryType: string
  readonly memoryModules: string
  readonly storageTotalTb: string
  readonly storageType: string
  readonly storageRaidConfig: string
  readonly networkInterfaces: string
}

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

const INITIAL_HARDWARE: HardwareFormState = {
  cpuModel: '',
  cpuCores: '',
  cpuThreads: '',
  cpuClockGhz: '',
  memoryTotalTb: '',
  memoryType: '',
  memoryModules: '',
  storageTotalTb: '',
  storageType: '',
  storageRaidConfig: '',
  networkInterfaces: '',
}

function formatNetworkInterfaces(interfaces: unknown): string {
  if (!interfaces || !Array.isArray(interfaces)) return ''
  return (interfaces as Array<{ name?: string; ip?: string; speed?: string }>)
    .map((iface) => [iface.name, iface.ip, iface.speed].filter(Boolean).join(':'))
    .join(', ')
}

function parseNetworkInterfaces(text: string): Array<{ name: string; ip: string; speed: string }> {
  if (!text.trim()) return []
  return text.split(',').map((entry) => {
    const parts = entry.trim().split(':')
    return {
      name: parts[0]?.trim() ?? '',
      ip: parts[1]?.trim() ?? '',
      speed: parts[2]?.trim() ?? '',
    }
  }).filter((iface) => iface.name || iface.ip)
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

              {/* Hardware Specs Accordion */}
              <div className="border border-[var(--color-outline-variant)] bg-[var(--color-surface)]">
                <button
                  type="button"
                  onClick={() => setHwExpanded((prev) => !prev)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest hover:bg-[var(--color-surface-variant)]/30 transition-colors"
                >
                  <span
                    className="material-symbols-outlined text-sm transition-transform"
                    style={{ transform: hwExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
                  >
                    chevron_right
                  </span>
                  {t('hardwareSpecsOptional')}
                </button>

                {hwExpanded ? (
                  <div className="px-3 pb-4 pt-2 space-y-4 border-t border-[var(--color-outline-variant)]">
                    {/* CPU */}
                    <div>
                      <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">CPU</div>
                      <div className="grid grid-cols-2 gap-3">
                        <Input
                          label={t('cpuModel')}
                          value={hardware.cpuModel}
                          onChange={(e) => updateHardwareField('cpuModel', e.target.value)}
                          placeholder={t('cpuModelPlaceholder')}
                          className="bg-[var(--color-surface-lowest)]"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <Input
                            label={t('cpuCores')}
                            type="number"
                            value={hardware.cpuCores}
                            onChange={(e) => updateHardwareField('cpuCores', e.target.value)}
                            className="bg-[var(--color-surface-lowest)]"
                          />
                          <Input
                            label={t('cpuThreads')}
                            type="number"
                            value={hardware.cpuThreads}
                            onChange={(e) => updateHardwareField('cpuThreads', e.target.value)}
                            className="bg-[var(--color-surface-lowest)]"
                          />
                          <Input
                            label={t('cpuClockGhz')}
                            type="number"
                            step="0.1"
                            value={hardware.cpuClockGhz}
                            onChange={(e) => updateHardwareField('cpuClockGhz', e.target.value)}
                            className="bg-[var(--color-surface-lowest)]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Memory */}
                    <div>
                      <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">{t('hardwareProfileMemory')}</div>
                      <div className="grid grid-cols-3 gap-3">
                        <Input
                          label={t('memoryTotal')}
                          type="number"
                          step="0.1"
                          value={hardware.memoryTotalTb}
                          onChange={(e) => updateHardwareField('memoryTotalTb', e.target.value)}
                          className="bg-[var(--color-surface-lowest)]"
                        />
                        <Input
                          label={t('memoryTypeName')}
                          value={hardware.memoryType}
                          onChange={(e) => updateHardwareField('memoryType', e.target.value)}
                          placeholder={t('memoryTypePlaceholder')}
                          className="bg-[var(--color-surface-lowest)]"
                        />
                        <Input
                          label={t('memoryModulesLabel')}
                          value={hardware.memoryModules}
                          onChange={(e) => updateHardwareField('memoryModules', e.target.value)}
                          placeholder={t('memoryModulesPlaceholder')}
                          className="bg-[var(--color-surface-lowest)]"
                        />
                      </div>
                    </div>

                    {/* Storage */}
                    <div>
                      <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">{t('hardwareProfileStorage')}</div>
                      <div className="grid grid-cols-3 gap-3">
                        <Input
                          label={t('storageTotal')}
                          type="number"
                          step="0.01"
                          value={hardware.storageTotalTb}
                          onChange={(e) => updateHardwareField('storageTotalTb', e.target.value)}
                          className="bg-[var(--color-surface-lowest)]"
                        />
                        <Input
                          label={t('storageTypeName')}
                          value={hardware.storageType}
                          onChange={(e) => updateHardwareField('storageType', e.target.value)}
                          placeholder={t('storageTypePlaceholder')}
                          className="bg-[var(--color-surface-lowest)]"
                        />
                        <Input
                          label={t('raidConfig')}
                          value={hardware.storageRaidConfig}
                          onChange={(e) => updateHardwareField('storageRaidConfig', e.target.value)}
                          placeholder={t('raidConfigPlaceholder')}
                          className="bg-[var(--color-surface-lowest)]"
                        />
                      </div>
                    </div>

                    {/* Network */}
                    <div>
                      <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">{t('hardwareProfileNetwork')}</div>
                      <Textarea
                        label={t('networkInterfacesLabel')}
                        value={hardware.networkInterfaces}
                        onChange={(e) => updateHardwareField('networkInterfaces', e.target.value)}
                        placeholder={t('networkInterfacesPlaceholder')}
                        mono
                        className="bg-[var(--color-surface-lowest)] min-h-[60px]"
                      />
                    </div>
                  </div>
                ) : null}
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
                  ? t('createServerBtn')
                  : t('saveChanges')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
