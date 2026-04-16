import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { ServerFormDialog } from './server-form-dialog'
import { ServerDeleteDialog } from './server-delete-dialog'
import { useAuthStore } from '@/stores/auth-store'
import { hasPermission, isAdmin } from '@/lib/permissions'
import { exportToExcelMultiSheet } from '@/lib/export'
import type { Server, UserRole } from '@/types'

interface AssetHeroProps {
  readonly server: Server
}

export function AssetHero({ server }: AssetHeroProps) {
  const { t } = useTranslation('inventory')
  const [isExporting, setIsExporting] = useState(false)
  const user = useAuthStore((s) => s.user)
  const role = (user?.role ?? 'guest_viewer') as UserRole
  const canEditServers = hasPermission(role, 'canEditServers')
  const canDelete = isAdmin(role)

  function getStatusLabel(status: Server['status']): string {
    switch (status) {
      case 'active':
        return t('operational')
      case 'maintenance':
        return t('maintenance')
      case 'down':
        return t('offline')
      case 'decommissioned':
        return t('decommissioned')
      case 'staging':
        return t('staging')
      case 'standby':
        return t('standby')
    }
  }

  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Link to="/organizations" className="hover:opacity-80 transition-opacity">
            <Badge variant="operational">NODE-{server.businessGroup}</Badge>
          </Link>
          <Link
            to="/data-centers"
            className="text-[10px] border border-[var(--color-outline-variant)] text-[var(--color-outline-variant)] px-2 py-0.5 font-bold tracking-widest uppercase hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
          >
            {server.dataCenter?.name ?? 'N/A'}
          </Link>
        </div>
        <h1 className="text-5xl font-headline font-bold tracking-tighter text-[var(--color-on-surface)] flex items-center gap-4">
          {server.sn}
          <span className="bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs px-3 py-1 font-black uppercase tracking-[0.2em] self-center">
            {getStatusLabel(server.status)}
          </span>
        </h1>
        <p className="text-[var(--color-outline)] mt-2 font-medium tracking-wide">
          {server.brand} {server.model} | {server.assetTag ?? t('noAssetTag')} | {server.mgmtIp ?? t('noIp')}
        </p>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          disabled={isExporting}
          onClick={() => {
            setIsExporting(true)
            try {
              const basicInfo = [{
                SN: server.sn,
                [t('exportColAssetTag')]: server.assetTag ?? '',
                Brand: server.brand,
                Model: server.model,
                Status: server.status,
                [t('exportColDataCenter')]: server.dataCenter?.name ?? '',
                [t('exportColSubGroup')]: server.subGroup,
                [t('exportColBusinessGroup')]: server.businessGroup,
                [t('exportColBusinessDivision')]: server.businessDivision,
              }]
              const hardware = [{
                [t('exportColCpuModel')]: server.cpuModel ?? '',
                [t('exportColCpuCores')]: server.cpuCores ?? '',
                [t('exportColCpuThreads')]: server.cpuThreads ?? '',
                [t('exportColCpuClock')]: server.cpuClockGhz ?? '',
                [t('exportColMemoryTotal')]: server.memoryTotalTb ?? '',
                [t('exportColMemoryType')]: server.memoryType ?? '',
                [t('exportColMemoryModules')]: server.memoryModules ?? '',
                [t('exportColStorageTotal')]: server.storageTotalTb ?? '',
                [t('exportColStorageType')]: server.storageType ?? '',
                [t('exportColRaidConfig')]: server.storageRaidConfig ?? '',
                [t('exportColNetworkInterfaces')]: (server.networkInterfaces ?? []).map((n) => `${n.name}:${n.ip}`).join(', '),
              }]
              const location = [{
                [t('exportColDataCenter')]: server.dataCenter?.name ?? '',
                [t('exportColLocation')]: server.dataCenter?.location ?? '',
                [t('exportColCountry')]: server.dataCenter?.country ?? '',
                [t('exportColBuilding')]: server.dataCenter?.building ?? '',
                [t('exportColFloor')]: server.dataCenter?.floor ?? '',
                [t('exportColFactory')]: server.dataCenter?.factory ?? '',
              }]

              exportToExcelMultiSheet(
                [
                  { name: t('exportSheetBasicInfo'), data: basicInfo },
                  { name: t('exportSheetHardware'), data: hardware },
                  { name: t('exportSheetLocation'), data: location },
                ],
                `GIDC-Asset-${server.sn}-TechSheet`,
              )
            } finally {
              setIsExporting(false)
            }
          }}
          className="bg-[var(--color-surface-highest)] hover:bg-[var(--color-on-surface)] hover:text-[var(--color-surface)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 border border-[var(--color-outline-variant)]/30 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-sm">print</span>
          {isExporting ? t('exporting') : t('exportTechnical')}
        </button>
        {canEditServers ? (
          <ServerFormDialog
            mode="edit"
            server={{ ...server, status: 'standby' }}
            trigger={
              <button
                type="button"
                className="bg-[var(--color-surface-highest)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-on-secondary)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 border border-[var(--color-outline-variant)]/30"
              >
                <span className="material-symbols-outlined text-sm">build</span>
                {t('initiateMaintenance')}
              </button>
            }
          />
        ) : null}
        {canDelete ? (
          <ServerDeleteDialog
            server={server}
            trigger={
              <button
                type="button"
                className="bg-[var(--color-error-container)] text-[var(--color-on-error-container)] hover:bg-[var(--color-error)] hover:text-[var(--color-on-error)] transition-all px-4 py-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-sm">dangerous</span>
                {t('markDecommission')}
              </button>
            }
          />
        ) : null}
      </div>
    </div>
  )
}
