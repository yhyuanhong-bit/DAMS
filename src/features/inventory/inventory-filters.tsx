import { cn } from '@/lib/utils'

interface InventoryFiltersProps {
  readonly selectedOrg: string | null
  readonly selectedStatus: string | null
  readonly selectedDc: string | null
  readonly onOrgChange: (org: string | null) => void
  readonly onStatusChange: (status: string | null) => void
  readonly onDcChange: (dc: string | null) => void
  readonly onClear: () => void
}

const ORGANIZATIONS = ['Global_Corp', 'R&D_Internal', 'Client_Vortex'] as const
const STATUSES = [
  { value: 'active', label: 'Operational' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'inactive', label: 'Critical Failure' },
] as const
const DATA_CENTERS = ['ALL DATA CENTERS', 'DC-01', 'DC-02', 'DC-03', 'DC-04', 'DC-09'] as const

export function InventoryFilters({
  selectedOrg,
  selectedStatus,
  selectedDc,
  onOrgChange,
  onStatusChange,
  onDcChange,
  onClear,
}: InventoryFiltersProps) {
  return (
    <div className="col-span-3 space-y-6">
      <div className="bg-[var(--color-surface-low)] p-6 space-y-8">
        {/* Organization */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-primary)] uppercase">
            Organization
          </h3>
          <div className="space-y-2">
            {ORGANIZATIONS.map((org) => (
              <label key={org} className="flex items-center gap-3 cursor-pointer group">
                <div
                  className={cn(
                    'w-4 h-4 border group-hover:border-[var(--color-primary)] flex items-center justify-center',
                    selectedOrg === org
                      ? 'border-[var(--color-primary)]'
                      : 'border-[var(--color-outline)]',
                  )}
                  onClick={() => onOrgChange(selectedOrg === org ? null : org)}
                >
                  {selectedOrg === org ? (
                    <div className="w-2 h-2 bg-[var(--color-primary)]" />
                  ) : null}
                </div>
                <span
                  className={cn(
                    'text-xs font-mono',
                    selectedOrg === org
                      ? 'text-[var(--color-on-surface-variant)]'
                      : 'text-[var(--color-outline)]',
                  )}
                >
                  {org}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Location */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-primary)] uppercase">
            Location
          </h3>
          <select
            value={selectedDc ?? ''}
            onChange={(e) => onDcChange(e.target.value || null)}
            className="w-full bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline)]/30 text-xs font-mono py-2 focus:ring-0 focus:border-[var(--color-primary)] text-[var(--color-on-surface)]"
          >
            {DATA_CENTERS.map((dc) => (
              <option key={dc} value={dc === 'ALL DATA CENTERS' ? '' : dc}>
                {dc}
              </option>
            ))}
          </select>
        </div>

        {/* Node Status */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold font-headline tracking-[0.2em] text-[var(--color-primary)] uppercase">
            Node Status
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {STATUSES.map((status) => (
              <button
                key={status.value}
                onClick={() => onStatusChange(selectedStatus === status.value ? null : status.value)}
                className={cn(
                  'w-full text-left px-3 py-2 text-[10px] font-bold font-headline tracking-widest uppercase transition-colors',
                  selectedStatus === status.value
                    ? 'bg-[var(--color-primary-container)]/10 border-l-2 border-[var(--color-primary-container)] text-[var(--color-primary-container)]'
                    : 'hover:bg-[var(--color-surface-highest)] text-[var(--color-outline)]',
                )}
              >
                {status.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onClear}
          className="w-full py-3 bg-[var(--color-surface-highest)] text-[var(--color-on-surface)] text-[10px] font-bold font-headline tracking-widest uppercase border border-[var(--color-outline-variant)]/20 hover:border-[var(--color-primary)]/50 transition-all"
        >
          Clear All Parameters
        </button>
      </div>

      {/* Health Monitor Card */}
      <div className="bg-[var(--color-surface-low)] p-6 border-t-2 border-[var(--color-secondary)]">
        <div className="flex justify-between items-start mb-4">
          <span className="text-[10px] font-bold font-headline tracking-widest text-[var(--color-secondary)] uppercase">
            Health Monitor
          </span>
          <span className="material-symbols-outlined text-[var(--color-secondary)] text-lg">bolt</span>
        </div>
        <div className="text-3xl font-black font-headline tracking-tighter text-[var(--color-on-surface)]">
          98.2<span className="text-sm font-normal text-[var(--color-outline)] ml-1">%</span>
        </div>
        <p className="text-[10px] text-[var(--color-outline)] uppercase tracking-wider mt-1">
          System Wide Uptime
        </p>
      </div>
    </div>
  )
}
