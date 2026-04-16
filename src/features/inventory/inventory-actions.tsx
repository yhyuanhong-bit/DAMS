import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearch } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { ServerFormDialog } from './server-form-dialog'
import { useAuthStore } from '@/stores/auth-store'
import { hasPermission } from '@/lib/permissions'
import { api } from '@/lib/api'
import { exportToExcel, todayStamp } from '@/lib/export'
import type { Server, PaginatedResponse, UserRole } from '@/types'

interface InventoryActionsProps {
  readonly totalNodes: number
}

interface InventorySearch {
  readonly status?: string
  readonly org?: string
  readonly dc?: string
  readonly search?: string
  readonly sort?: string
  readonly order?: 'asc' | 'desc'
}

export function InventoryActions({ totalNodes }: InventoryActionsProps) {
  const { t } = useTranslation('inventory')
  const search = useSearch({ from: '/_app/inventory/' }) as InventorySearch
  const user = useAuthStore((s) => s.user)
  const role = (user?.role ?? 'guest_viewer') as UserRole
  const canEditServers = hasPermission(role, 'canEditServers')
  const canExport = hasPermission(role, 'canExport')
  const [isExporting, setIsExporting] = useState(false)

  async function handleBatchExport() {
    setIsExporting(true)
    try {
      const params = new URLSearchParams()
      params.set('page', '1')
      params.set('pageSize', '9999')
      if (search.status) params.set('status', search.status)
      if (search.org) params.set('org', search.org)
      if (search.dc) params.set('dc', search.dc)
      if (search.search) params.set('search', search.search)
      if (search.sort) params.set('sort', search.sort)
      if (search.order) params.set('order', search.order)

      const res = await api.get<{ success: boolean } & PaginatedResponse<Server>>(
        `/api/servers?${params.toString()}`,
      )

      const rows = (res.data ?? []).map((s) => ({
        SN: s.sn,
        [t('exportColAssetTag')]: s.assetTag ?? '',
        Brand: s.brand,
        Model: s.model,
        IP: s.mgmtIp ?? '',
        [t('exportColDataCenter')]: s.dataCenter?.name ?? '',
        'BG/BU': `${s.businessGroup}/${s.businessDivision}`,
        Status: s.status,
        [t('exportColCpuModel')]: s.cpuModel ?? '',
        [t('exportColCpuCores')]: s.cpuCores ?? '',
        [t('exportColCpuThreads')]: s.cpuThreads ?? '',
        [t('exportColCpuClock')]: s.cpuClockGhz ?? '',
        [t('exportColMemoryTotal')]: s.memoryTotalTb ?? '',
        [t('exportColMemoryType')]: s.memoryType ?? '',
        [t('exportColMemoryModules')]: s.memoryModules ?? '',
        [t('exportColStorageTotal')]: s.storageTotalTb ?? '',
        [t('exportColStorageType')]: s.storageType ?? '',
        [t('exportColRaidConfig')]: s.storageRaidConfig ?? '',
      }))

      exportToExcel(rows, `GIDC-Server-Inventory-${todayStamp()}`, t('exportColServers'))
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex justify-between items-end">
      <div>
        <h1 className="text-4xl font-black font-headline tracking-tighter text-[var(--color-on-surface)] uppercase">
          {t('title')}
        </h1>
        <p className="text-[var(--color-outline)] text-sm mt-1 font-mono">
          {t('breadcrumb')}{' '}
          <span className="text-[var(--color-primary-fixed)]">[{t('nodesActive', { count: totalNodes })}]</span>
        </p>
      </div>
      <div className="flex gap-4">
        {canExport ? (
          <Button
            variant="secondary"
            icon="download"
            className="px-6 py-2 text-xs font-bold font-headline tracking-widest uppercase"
            onClick={handleBatchExport}
            disabled={isExporting}
          >
            {isExporting ? t('exporting') : t('batchExport')}
          </Button>
        ) : null}
        {canEditServers ? (
          <ServerFormDialog
            mode="create"
            trigger={
              <Button
                variant="primary"
                icon="add"
                className="px-6 py-2 text-xs font-bold font-headline tracking-widest uppercase shadow-[0_0_20px_rgba(0,229,255,0.1)]"
              >
                {t('newServer')}
              </Button>
            }
          />
        ) : null}
      </div>
    </div>
  )
}
