import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { ServerFormDialog } from './server-form-dialog'
import { ServerDeleteDialog } from './server-delete-dialog'
import type { Server } from '@/types'

interface InventoryTableProps {
  readonly servers: readonly Server[]
  readonly sort: string | null
  readonly order: string | null
  readonly onSortChange: (column: string) => void
}

const SORTABLE_COLUMNS: Record<string, string> = {
  sn: 'sn',
  assetTag: 'assetTag',
  brand: 'brand',
  model: 'model',
  mgmtIp: 'mgmtIp',
  status: 'status',
}

function getStatusVariant(status: Server['status']): 'operational' | 'warning' | 'critical' | 'info' {
  switch (status) {
    case 'active':
      return 'operational'
    case 'maintenance':
    case 'staging':
    case 'standby':
      return 'warning'
    case 'down':
    case 'decommissioned':
      return 'critical'
    default:
      return 'info'
  }
}

export function InventoryTable({ servers, sort, order, onSortChange }: InventoryTableProps) {
  const { t } = useTranslation('inventory')

  function SortHeader({ column, children }: { readonly column: string; readonly children: React.ReactNode }) {
    const isSortable = column in SORTABLE_COLUMNS
    const isActive = sort === SORTABLE_COLUMNS[column]
    return (
      <th
        className={`px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase ${isSortable ? 'cursor-pointer select-none hover:text-[var(--color-on-surface)] transition-colors' : ''}`}
        onClick={isSortable ? () => onSortChange(SORTABLE_COLUMNS[column]) : undefined}
      >
        <span className="inline-flex items-center gap-1">
          {children}
          {isActive ? (
            <span className="material-symbols-outlined text-[14px] text-[var(--color-primary)]">
              {order === 'asc' ? 'arrow_upward' : 'arrow_downward'}
            </span>
          ) : null}
        </span>
      </th>
    )
  }

  function getStatusLabel(status: Server['status']): string {
    switch (status) {
      case 'active':
        return t('active')
      case 'maintenance':
        return t('standby')
      case 'down':
        return t('down')
      case 'decommissioned':
        return t('decom')
      case 'staging':
        return t('staging')
      case 'standby':
        return t('standby')
    }
  }

  return (
    <div className="col-span-9">
      <div className="bg-[var(--color-surface-low)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1">
            <thead>
              <tr className="bg-[var(--color-surface-highest)]">
                <SortHeader column="sn">{t('sn')}</SortHeader>
                <SortHeader column="assetTag">{t('assetTag')}</SortHeader>
                <SortHeader column="brand">{t('brand')}</SortHeader>
                <SortHeader column="model">{t('model')}</SortHeader>
                <SortHeader column="mgmtIp">{t('ipAddress')}</SortHeader>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('dc')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('bgBu')}
                </th>
                <SortHeader column="status">{t('status')}</SortHeader>
                <th className="px-4 py-3 text-right text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-[var(--color-surface)]">
              {servers.map((server) => (
                <tr
                  key={server.sn}
                  className="hover:bg-[var(--color-surface-highest)] transition-colors group cursor-pointer"
                >
                  <td className="px-4 py-4 text-xs font-mono">
                    <Link
                      to="/inventory/$assetId"
                      params={{ assetId: server.sn }}
                      className="flex items-center gap-2"
                    >
                      <span className={server.sanitized ? 'text-[var(--color-primary)]' : 'text-[var(--color-on-surface)]'}>
                        {server.sn}
                      </span>
                      {server.sanitized ? (
                        <span
                          className="material-symbols-outlined text-[10px] text-[var(--color-primary)]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          title="Smart Sanitizer applied"
                        >
                          auto_fix_high
                        </span>
                      ) : null}
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-xs font-mono text-[var(--color-primary-fixed)]">
                    {server.assetTag ?? '-'}
                  </td>
                  <td className="px-4 py-4 text-xs font-headline font-bold text-[var(--color-on-surface-variant)]">
                    {server.brand}
                  </td>
                  <td className="px-4 py-4 text-xs font-mono text-[var(--color-outline)]">
                    {server.model}
                  </td>
                  <td className="px-4 py-4 text-xs font-mono text-[var(--color-on-surface)]">
                    {server.mgmtIp ?? '-'}
                  </td>
                  <td className="px-4 py-4 text-xs font-mono text-[var(--color-outline)]">
                    {server.dataCenter?.name ?? '-'}
                  </td>
                  <td className="px-4 py-4 text-xs font-mono text-[var(--color-outline)]">
                    {server.businessGroup}
                  </td>
                  <td className="px-4 py-4">
                    <Badge variant={getStatusVariant(server.status)}>
                      {getStatusLabel(server.status)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ServerFormDialog
                        mode="edit"
                        server={server}
                        trigger={
                          <button
                            type="button"
                            className="text-[var(--color-outline)] hover:text-[var(--color-primary)] transition-colors"
                            title="Edit server"
                          >
                            <span className="material-symbols-outlined text-lg">edit</span>
                          </button>
                        }
                      />
                      <ServerDeleteDialog
                        server={server}
                        trigger={
                          <button
                            type="button"
                            className="text-[var(--color-outline)] hover:text-[var(--color-error)] transition-colors"
                            title="Decommission server"
                          >
                            <span className="material-symbols-outlined text-lg">delete</span>
                          </button>
                        }
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
