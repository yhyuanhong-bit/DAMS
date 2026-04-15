interface Contact {
  readonly initials: string
  readonly name: string
  readonly role: string
}

interface OrgDetailPanelProps {
  readonly name: string
  readonly totalAssets: string
  readonly inventoryCount: string
  readonly primaryRegion: string
  readonly contacts: readonly Contact[]
}

export function OrgDetailPanel({
  name,
  totalAssets,
  inventoryCount,
  primaryRegion,
  contacts,
}: OrgDetailPanelProps) {
  return (
    <aside className="w-96 flex flex-col gap-6 shrink-0">
      <div className="bg-surface-container p-6 border-t-4 border-primary-container">
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="text-[10px] text-outline uppercase font-bold tracking-widest">
              Active Node
            </div>
            <h2 className="text-xl font-headline font-bold text-primary mt-1">{name}</h2>
          </div>
          <span
            className="material-symbols-outlined text-primary-container"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            verified
          </span>
        </div>
        <div className="space-y-6">
          <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
            <span className="text-xs text-outline uppercase">Total Assets</span>
            <span className="text-sm font-mono font-bold">{totalAssets}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
            <span className="text-xs text-outline uppercase">Inventory Count</span>
            <span className="text-sm font-mono font-bold">{inventoryCount}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
            <span className="text-xs text-outline uppercase">Primary Region</span>
            <span className="text-sm font-bold">{primaryRegion}</span>
          </div>
          <div className="pt-2">
            <span className="text-xs text-outline uppercase block mb-3">Admin Contacts</span>
            <div className="space-y-3">
              {contacts.map((contact) => (
                <div key={contact.initials} className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-surface-container-highest flex items-center justify-center text-[10px] font-bold">
                    {contact.initials}
                  </div>
                  <div>
                    <div className="text-xs font-bold">{contact.name}</div>
                    <div className="text-[10px] text-outline">{contact.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="bg-surface-container-low p-6 flex flex-col gap-3">
        <div className="text-[10px] text-outline uppercase font-bold tracking-widest mb-2">
          Management Actions
        </div>
        <button className="w-full flex items-center justify-between px-4 py-3 bg-primary text-on-primary font-bold text-xs uppercase tracking-tighter hover:opacity-90 transition-opacity">
          <span>Add Sub-Unit</span>
          <span className="material-symbols-outlined text-sm">add_box</span>
        </button>
        <button className="w-full flex items-center justify-between px-4 py-3 border border-outline text-outline font-bold text-xs uppercase tracking-tighter hover:bg-surface-container-highest hover:text-white transition-all">
          <span>Transfer Asset Ownership</span>
          <span className="material-symbols-outlined text-sm">move_item</span>
        </button>
        <button className="w-full flex items-center justify-between px-4 py-3 border border-outline text-outline font-bold text-xs uppercase tracking-tighter hover:bg-surface-container-highest hover:text-white transition-all">
          <span>Edit Unit Metadata</span>
          <span className="material-symbols-outlined text-sm">edit_note</span>
        </button>
        <button className="w-full flex items-center justify-between px-4 py-3 mt-4 text-secondary font-bold text-xs uppercase tracking-tighter hover:bg-error-container/10 transition-colors">
          <span>Decommission Node</span>
          <span className="material-symbols-outlined text-sm">delete_forever</span>
        </button>
      </div>
    </aside>
  )
}
