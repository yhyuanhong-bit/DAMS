import { Badge } from '@/components/ui/badge'
import type { RecentImport } from '@/types'

interface RecentImportsTableProps {
  readonly imports: readonly RecentImport[]
}

function getStatusVariant(status: RecentImport['status']): 'operational' | 'warning' | 'critical' {
  switch (status) {
    case 'completed':
      return 'operational'
    case 'processing':
      return 'warning'
    case 'failed':
      return 'critical'
  }
}

function getStatusLabel(status: RecentImport['status']): string {
  switch (status) {
    case 'completed':
      return 'Validated'
    case 'processing':
      return 'Processing'
    case 'failed':
      return 'Conflict Detected'
  }
}

export function RecentImportsTable({ imports }: RecentImportsTableProps) {
  return (
    <div className="bg-[var(--color-surface-low)] overflow-hidden">
      <div className="p-6 flex justify-between items-center bg-[var(--color-surface-highest)]/30">
        <h3 className="text-sm font-headline font-bold text-[var(--color-on-surface)] uppercase tracking-wider">
          Recent Imports Registry
        </h3>
        <button className="text-[10px] text-[var(--color-primary)] font-bold uppercase tracking-widest flex items-center gap-1 hover:underline">
          View Full Ledger
          <span className="material-symbols-outlined text-[14px]">open_in_new</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-1">
          <thead className="bg-[var(--color-surface-highest)] text-[10px] font-headline uppercase text-[var(--color-outline)]">
            <tr>
              <th className="px-6 py-3 font-medium">Batch ID</th>
              <th className="px-6 py-3 font-medium">Origin Node</th>
              <th className="px-6 py-3 font-medium">Asset Count</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {imports.map((imp) => (
              <tr
                key={imp.id}
                className="bg-[var(--color-surface)] group hover:bg-[var(--color-surface-high)] transition-colors"
              >
                <td className="px-6 py-4 font-mono text-[var(--color-primary)]">
                  #{imp.id.toUpperCase()}
                </td>
                <td className="px-6 py-4 text-[var(--color-on-surface)]">{imp.fileName}</td>
                <td className="px-6 py-4">{imp.totalRows.toLocaleString()} Units</td>
                <td className="px-6 py-4">
                  <Badge variant={getStatusVariant(imp.status)}>
                    {getStatusLabel(imp.status)}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-right text-[var(--color-outline)]">
                  {new Date(imp.importedAt).toISOString().slice(0, 19).replace('T', ' ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
