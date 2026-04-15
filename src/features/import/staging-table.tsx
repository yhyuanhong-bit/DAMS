interface StagingRowData {
  readonly id: string
  readonly assetId: string
  readonly type: string
  readonly location: string
  readonly sourceAlias: string
  readonly correctedAlias?: string
  readonly matchPercent?: number
  readonly status: 'ready' | 'auto-corrected' | 'action-required'
}

interface StagingTableProps {
  readonly rows: readonly StagingRowData[]
}

const STATUS_BORDER: Record<string, string> = {
  ready: 'border-l-2 border-primary-container/20',
  'auto-corrected': 'border-l-2 border-secondary/20',
  'action-required': 'border-l-2 border-error-container/50',
}

export function StagingTable({ rows }: StagingTableProps) {
  return (
    <section className="animate-wipe-in-v" style={{ animationDelay: '0.2s' }}>
      <div className="flex justify-between items-end mb-4 px-2">
        <div>
          <h4 className="font-headline font-bold text-sm tracking-widest">INGESTION PREVIEW</h4>
          <p className="text-[10px] text-outline">
            MANUAL OVERRIDE REQUIRED FOR HIGHLIGHTED ROWS
          </p>
        </div>
        <div className="flex space-x-2">
          <button className="text-[10px] font-headline border border-outline/30 px-3 py-1 hover:bg-surface-container-highest transition-colors">
            EXPORT LOGS
          </button>
          <button className="text-[10px] font-headline bg-primary-container text-on-primary-container px-3 py-1 font-bold">
            COMMIT ALL VALIDATED
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-1">
          <thead className="bg-surface-container-highest">
            <tr>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                Asset ID
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                Type
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                Location
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                Source Alias
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                Status
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {rows.map((row) => (
              <tr
                key={row.id}
                className={`bg-surface-container-low hover:bg-surface-container transition-colors ${STATUS_BORDER[row.status] ?? ''} group relative`}
              >
                <td
                  className={`p-3 font-mono font-bold ${row.status === 'action-required' ? 'text-error' : ''}`}
                >
                  {row.assetId}
                </td>
                <td className={`p-3 ${row.status === 'action-required' ? 'text-outline' : ''}`}>
                  {row.type}
                </td>
                <td className="p-3">{row.location}</td>
                <td className="p-3">
                  {row.status === 'auto-corrected' ? (
                    <>
                      <span className="text-secondary line-through mr-2">{row.sourceAlias}</span>
                      <span className="text-on-surface">{row.correctedAlias}</span>
                    </>
                  ) : (
                    <span className={row.status === 'action-required' ? 'font-bold' : 'text-outline'}>
                      {row.sourceAlias}
                    </span>
                  )}
                </td>
                <td className="p-3">
                  {row.status === 'ready' && (
                    <span className="bg-primary-container/10 text-primary-container px-2 py-0.5 text-[10px] font-bold uppercase">
                      Ready
                    </span>
                  )}
                  {row.status === 'auto-corrected' && (
                    <span className="bg-secondary/10 text-secondary px-2 py-0.5 text-[10px] font-bold uppercase">
                      Auto-Corrected
                    </span>
                  )}
                  {row.status === 'action-required' && (
                    <span className="bg-error-container text-on-error-container px-2 py-0.5 text-[10px] font-bold uppercase">
                      Action Required
                    </span>
                  )}
                </td>
                <td className="p-3 text-right">
                  {row.status === 'ready' && (
                    <span className="material-symbols-outlined text-sm cursor-pointer hover:text-primary">
                      edit
                    </span>
                  )}
                  {row.status === 'auto-corrected' && (
                    <span className="material-symbols-outlined text-sm cursor-pointer hover:text-secondary">
                      undo
                    </span>
                  )}
                  {row.status === 'action-required' && (
                    <button className="bg-error text-on-error px-2 py-1 text-[9px] font-bold uppercase">
                      Map Now
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
