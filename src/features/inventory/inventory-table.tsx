import { Link } from '@tanstack/react-router'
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
    case 'pending':
      return 'warning'
    case 'inactive':
    case 'decommissioned':
      return 'critical'
    default:
      return 'info'
  }
}

function getStatusLabel(status: Server['status']): string {
  switch (status) {
    case 'active':
      return 'Active'
    case 'maintenance':
      return 'Standby'
    case 'inactive':
      return 'Down'
    case 'decommissioned':
      return 'Decom'
    case 'staging':
      return 'Staging'
    case 'pending':
      return 'Pending'
  }
}

export function InventoryTable({ servers }: InventoryTableProps) {
  return (
    <div className="col-span-9">
      <div className="bg-[var(--color-surface-low)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1">
            <thead>
              <tr className="bg-[var(--color-surface-highest)]">
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  SN
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  Asset Tag
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  Brand
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  Model
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  IP Address
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  DC
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  BG/BU
                </th>
                <th className="px-4 py-3 text-left text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-outline)] uppercase">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-[var(--color-surface)]">
              {servers.map((server) => {
                const isSanitized = server.tags.includes('SANITIZED')
                return (
                  <tr
                    key={server.id}
                    className="hover:bg-[var(--color-surface-highest)] transition-colors group cursor-pointer"
                  >
                    <td className="px-4 py-4 text-xs font-mono">
                      <Link
                        to="/inventory/$assetId"
                        params={{ assetId: server.id }}
                        className="flex items-center gap-2"
                      >
                        <span className={isSanitized ? 'text-[var(--color-primary)]' : 'text-[var(--color-on-surface)]'}>
                          {server.serialNumber}
                        </span>
                        {isSanitized ? (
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
                      {server.assetId}
                    </td>
                    <td className="px-4 py-4 text-xs font-headline font-bold text-[var(--color-on-surface-variant)]">
                      {server.brand}
                    </td>
                    <td className="px-4 py-4 text-xs font-mono text-[var(--color-outline)]">
                      {server.model}
                    </td>
                    <td className="px-4 py-4 text-xs font-mono text-[var(--color-on-surface)]">
                      {server.ipAddress}
                    </td>
                    <td className="px-4 py-4 text-xs font-mono text-[var(--color-outline)]">
                      {server.dataCenterName}
                    </td>
                    <td className="px-4 py-4 text-xs font-mono text-[var(--color-outline)]">
                      {server.orgName}
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant={getStatusVariant(server.status)}>
                        {getStatusLabel(server.status)}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
