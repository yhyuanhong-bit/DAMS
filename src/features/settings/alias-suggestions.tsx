interface AliasSuggestion {
  readonly id: string
  readonly unmappedImport: string
  readonly confidence: number
  readonly suggestedAlias: string
}

interface AliasSuggestionsProps {
  readonly suggestions: readonly AliasSuggestion[]
}

export function AliasSuggestions({ suggestions }: AliasSuggestionsProps) {
  return (
    <div className="col-span-12 bg-surface-container-low p-6 border-t-2 border-secondary">
      <div className="flex items-center gap-3 mb-6">
        <span
          className="material-symbols-outlined text-secondary"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          auto_awesome
        </span>
        <h2 className="font-headline font-bold text-sm tracking-widest uppercase text-on-surface">
          Alias Management &amp; Fuzzy Match
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suggestions.map((sug) => (
          <div
            key={sug.id}
            className="bg-surface-container border border-outline-variant/10 p-4 relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-2 bg-secondary/10 text-secondary text-[8px] font-black uppercase tracking-tighter">
              {sug.confidence}% Confidence
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] text-outline font-headline uppercase tracking-widest">
                Unmapped Import
              </span>
              <span className="font-mono text-sm text-on-surface">
                &quot;{sug.unmappedImport}&quot;
              </span>
              <span className="material-symbols-outlined text-outline text-sm my-1">
                subdirectory_arrow_right
              </span>
              <span className="text-[10px] text-outline font-headline uppercase tracking-widest">
                Suggested Alias For
              </span>
              <span className="font-bold text-sm text-primary">{sug.suggestedAlias}</span>
            </div>
            <div className="flex gap-2 mt-4">
              <button className="flex-1 py-2 bg-secondary text-on-secondary text-[10px] font-black uppercase tracking-widest">
                Approve
              </button>
              <button className="px-4 py-2 bg-surface-container-highest text-outline text-[10px] font-black uppercase tracking-widest">
                Ignore
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
