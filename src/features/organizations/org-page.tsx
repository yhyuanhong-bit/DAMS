import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { OrgStatsRow } from './org-stats-row'
import { OrgTree } from './org-tree'
import { OrgDetailPanel } from './org-detail-panel'

interface OrgContact {
  readonly initials: string
  readonly name: string
  readonly role: string
}

interface OrgTreeNode {
  readonly id: string
  readonly name: string
  readonly type: string
  readonly assetCount?: number
  readonly children?: readonly OrgTreeNode[]
}

interface OrgData {
  readonly stats: {
    readonly totalUnits: number
    readonly globalCoverage: number
    readonly dataAccuracy: number
    readonly pendingTransfers: number
  }
  readonly tree: OrgTreeNode
  readonly selectedNode: {
    readonly id: string
    readonly name: string
    readonly totalAssets: string
    readonly inventoryCount: string
    readonly primaryRegion: string
    readonly contacts: readonly OrgContact[]
  }
}

export function OrganizationsPage() {
  const [selectedNodeId, setSelectedNodeId] = useState('logistics-west')

  const { data } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => api.get<{ success: boolean; data: OrgData }>('/api/organizations'),
  })

  const orgData = data?.data
  if (!orgData) return null

  return (
    <div className="flex flex-col h-full overflow-hidden relative animate-wipe-in-v">
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(59,73,76,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(59,73,76,0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      <section className="p-6 z-10">
        <OrgStatsRow
          totalUnits={orgData.stats.totalUnits}
          globalCoverage={orgData.stats.globalCoverage}
          dataAccuracy={orgData.stats.dataAccuracy}
          pendingTransfers={orgData.stats.pendingTransfers}
        />
      </section>
      <section className="flex-1 flex overflow-hidden p-6 gap-6 z-10">
        <OrgTree
          tree={orgData.tree}
          selectedNodeId={selectedNodeId}
          onSelectNode={setSelectedNodeId}
        />
        <OrgDetailPanel
          name={orgData.selectedNode.name}
          totalAssets={orgData.selectedNode.totalAssets}
          inventoryCount={orgData.selectedNode.inventoryCount}
          primaryRegion={orgData.selectedNode.primaryRegion}
          contacts={orgData.selectedNode.contacts}
        />
      </section>
    </div>
  )
}
