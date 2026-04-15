import { useState } from 'react'

interface MappingEntry {
  readonly id: string
  readonly sourceString: string
  readonly canonicalName: string
  readonly type: string
  readonly autoMap: boolean
}

interface MappingDictionaryProps {
  readonly mappings: readonly MappingEntry[]
}

const TABS = ['Brands', 'Departments', 'Units'] as const

export function MappingDictionary({ mappings }: MappingDictionaryProps) {
  const [activeTab, setActiveTab] = useState<string>('Brands')

  return (
    <div className="col-span-12 lg:col-span-8 space-y-6">
      <div className="bg-surface-container-low p-1">
        <div className="bg-surface-container-highest p-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h2 className="font-headline font-bold text-sm tracking-widest uppercase text-on-surface">
              Mapping Dictionary
            </h2>
            <div className="flex gap-2">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase ${activeTab === tab ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container text-outline'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
          <button className="text-primary-container flex items-center gap-2 hover:brightness-110">
            <span className="material-symbols-outlined text-sm">add_circle</span>
            <span className="text-[10px] font-headline font-bold tracking-widest uppercase">
              New Mapping
            </span>
          </button>
        </div>
        <div className="p-6">
          <table className="w-full text-left border-separate border-spacing-y-1">
            <thead>
              <tr className="bg-surface-container-low text-[10px] font-headline tracking-widest uppercase text-outline">
                <th className="px-4 py-3 font-medium">Source String</th>
                <th className="px-4 py-3 font-medium">Canonical Name</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Auto-Map</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-body text-xs">
              {mappings.map((entry) => (
                <tr
                  key={entry.id}
                  className="bg-surface hover:bg-surface-container transition-colors group"
                >
                  <td className="px-4 py-4 font-mono text-secondary">
                    &quot;{entry.sourceString}&quot;
                  </td>
                  <td className="px-4 py-4 font-bold text-on-surface">{entry.canonicalName}</td>
                  <td className="px-4 py-4 text-outline">{entry.type}</td>
                  <td className="px-4 py-4">
                    <div
                      className={`w-8 h-4 border flex items-center px-0.5 ${entry.autoMap ? 'bg-primary-container/20 border-primary-container' : 'bg-surface-container-highest border-outline/30 justify-end'}`}
                    >
                      <div
                        className={`w-3 h-3 ${entry.autoMap ? 'bg-primary-container' : 'bg-outline/50'}`}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="material-symbols-outlined text-outline group-hover:text-primary cursor-pointer text-lg">
                      more_vert
                    </span>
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
