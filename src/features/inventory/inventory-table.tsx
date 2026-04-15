import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { Server } from '@/types'

interface InventoryTableProps {
  readonly servers: readonly Server[]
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

export function InventoryTable({ servers }: InventoryTableProps) {
  const { t } = useTranslation('inventory')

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
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('sn')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('assetTag')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('brand')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('model')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('ipAddress')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('dc')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('bgBu')}
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  {t('status')}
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
