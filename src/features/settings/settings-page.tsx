import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { OrgTreeEditor } from './org-tree-editor'
import { MappingDictionary } from './mapping-dictionary'
import { AliasSuggestions } from './alias-suggestions'
import { RbacMatrix } from './rbac-matrix'

interface TreeNode {
  readonly id: string
  readonly name: string
  readonly icon: string
  readonly expanded?: boolean
  readonly active?: boolean
  readonly children?: readonly TreeNode[]
}

interface SettingsData {
  readonly orgTree: readonly TreeNode[]
  readonly mappings: readonly {
    readonly id: string
    readonly sourceString: string
    readonly canonicalName: string
    readonly type: string
    readonly autoMap: boolean
  }[]
  readonly aliasSuggestions: readonly {
    readonly id: string
    readonly unmappedImport: string
    readonly confidence: number
    readonly suggestedAlias: string
  }[]
  readonly rbacMatrix: readonly {
    readonly permissionKey: string
    readonly roles: {
      readonly systemAdmin: string
      readonly siteManager: string
      readonly auditCompliance: string
      readonly inventoryOp: string
      readonly guestViewer: string
    }
  }[]
}

export function SettingsPage() {
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get<{ success: boolean; data: SettingsData }>('/api/settings'),
  })

  const settingsData = data?.data
  if (!settingsData) return null

  return (
    <div className="p-8 min-h-screen overflow-y-auto animate-wipe-in-v">
      <div className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black font-headline tracking-tighter text-on-surface uppercase">
            Dictionary &amp; Organization
          </h1>
          <p className="text-outline mt-2 max-w-2xl font-body text-sm leading-relaxed">
            Manage the structural integrity of the GIDC-Inventory system. Define global
            hierarchies, normalize disparate brand data through dictionary mapping, and enforce RBAC
            protocols.
          </p>
        </div>
        <div className="flex gap-4">
          <button className="bg-surface-container-highest text-on-surface px-6 py-2 font-headline text-xs tracking-widest uppercase hover:bg-surface-bright transition-colors border border-outline-variant/20">
            Export Schema
          </button>
          <button className="bg-primary text-on-primary px-6 py-2 font-headline text-xs tracking-widest uppercase font-bold hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,229,255,0.2)]">
            Save Configuration
          </button>
        </div>
      </div>
      <div className="grid grid-cols-12 gap-6 pb-12">
        <OrgTreeEditor nodes={settingsData.orgTree} />
        <MappingDictionary mappings={settingsData.mappings} />
        <AliasSuggestions suggestions={settingsData.aliasSuggestions} />
        <RbacMatrix rows={settingsData.rbacMatrix} />
      </div>
    </div>
  )
}
