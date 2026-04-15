interface OrgStatsRowProps {
  readonly totalUnits: number
  readonly globalCoverage: number
  readonly dataAccuracy: number
  readonly pendingTransfers: number
}

export function OrgStatsRow({
  totalUnits,
  globalCoverage,
  dataAccuracy,
  pendingTransfers,
}: OrgStatsRowProps) {
  return (
    <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-surface-container-low p-4 border-l-2 border-primary-container">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          Total Units
        </div>
        <div className="text-3xl font-headline font-bold text-primary mt-1">
          {totalUnits.toLocaleString()}
        </div>
        <div className="text-primary-fixed text-[10px] mt-1 flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">trending_up</span> +12 THIS QUARTER
        </div>
      </div>
      <div className="bg-surface-container-low p-4 border-l-2 border-outline-variant">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          Global Coverage
        </div>
        <div className="text-3xl font-headline font-bold text-on-surface mt-1">
          {globalCoverage}%
        </div>
        <div className="text-outline text-[10px] mt-1">ACTIVE TELEMETRY NODES</div>
      </div>
      <div className="bg-surface-container-low p-4 border-l-2 border-tertiary-container">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          Data Accuracy
        </div>
        <div className="text-3xl font-headline font-bold text-tertiary mt-1">
          {dataAccuracy}%
        </div>
        <div className="text-tertiary-fixed-dim text-[10px] mt-1">L1 AUDIT VERIFIED</div>
      </div>
      <div className="bg-surface-container-low p-4 border-l-2 border-secondary-container">
        <div className="text-outline text-[10px] uppercase tracking-widest font-bold">
          Pending Transfers
        </div>
        <div className="text-3xl font-headline font-bold text-secondary mt-1">
          {String(pendingTransfers).padStart(2, '0')}
        </div>
        <div className="text-secondary-fixed text-[10px] mt-1">ACTION REQUIRED</div>
      </div>
    </section>
  )
}
