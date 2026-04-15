interface AliasRequest {
  readonly id: string
  readonly proposedAlias: string
  readonly region: string
  readonly requestor: string
  readonly targetStandard: string
  readonly confidence: number
  readonly lowConfidence?: boolean
}

interface AliasRequestTableProps {
  readonly requests: readonly AliasRequest[]
}

export function AliasRequestTable({ requests }: AliasRequestTableProps) {
  return (
    <div className="lg:w-2/3 flex flex-col gap-6">
      <div className="flex justify-between items-center bg-surface-container py-3 px-4">
        <h3 className="font-headline text-sm font-bold tracking-widest uppercase flex items-center gap-2">
          <span className="material-symbols-outlined text-xs">move_to_inbox</span>
          New Alias Requests
        </h3>
        <div className="flex gap-2">
          <button className="bg-primary text-on-primary px-4 py-1 text-[10px] font-bold uppercase hover:opacity-90 transition-opacity">
            Approve High Confidence
          </button>
          <button className="border border-outline px-4 py-1 text-[10px] font-bold uppercase hover:bg-surface-container-highest transition-colors">
            Export Log
          </button>
        </div>
      </div>
      <div className="space-y-1">
        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-surface-container-highest text-outline font-label text-[10px] uppercase tracking-widest">
          <div className="col-span-1 flex items-center">
            <input type="checkbox" className="bg-transparent border-outline" readOnly />
          </div>
          <div className="col-span-4">Proposed Alias</div>
          <div className="col-span-3">Target Standard</div>
          <div className="col-span-2 text-center">Confidence</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>
        {requests.map((req) => {
          const isLow = req.confidence < 70
          const confBg = isLow ? 'bg-on-secondary-container/20' : 'bg-on-primary-container/20'
          const confText = isLow ? 'text-secondary' : 'text-primary'
          const targetText = isLow ? 'text-secondary italic' : 'text-primary'
          const borderClass = isLow ? 'border-l-2 border-secondary' : ''

          return (
            <div
              key={req.id}
              className={`grid grid-cols-12 gap-4 px-6 py-4 bg-surface-container-low hover:bg-surface-container transition-colors items-center group ${borderClass}`}
            >
              <div className="col-span-1">
                <input type="checkbox" className="bg-transparent border-outline" readOnly />
              </div>
              <div className="col-span-4 flex flex-col">
                <span className="text-sm font-medium text-on-surface">{req.proposedAlias}</span>
                <span className="text-[10px] text-outline font-mono uppercase tracking-tighter">
                  Region: {req.region} / Requestor: {req.requestor}
                </span>
              </div>
              <div className="col-span-3">
                <span className={`text-sm font-medium tracking-tight ${targetText}`}>
                  {req.targetStandard}
                </span>
              </div>
              <div className="col-span-2 flex justify-center">
                <div
                  className={`px-3 py-1 ${confBg} ${confText} text-[10px] font-bold font-mono`}
                >
                  {req.confidence}%
                </div>
              </div>
              <div className="col-span-2 flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="material-symbols-outlined text-primary cursor-pointer text-lg">
                  check_circle
                </span>
                <span className="material-symbols-outlined text-secondary cursor-pointer text-lg">
                  edit_square
                </span>
                <span className="material-symbols-outlined text-outline cursor-pointer text-lg">
                  cancel
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
