import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { OrgStatsRow } from './org-stats-row'
import { OrgTree } from './org-tree'
import { OrgDetailPanel } from './org-detail-panel'
import type { OrgNode } from '@/types'

interface OrgTreeNodeView {
  readonly id: string
  readonly name: string
  readonly type: string
  readonly assetCount?: number
  readonly children?: readonly OrgTreeNodeView[]
}

function mapOrgLevel(level: string): string {
  switch (level) {
    case 'Group': return 'corporate'
    case 'SubGroup': return 'regional'
    case 'BG': return 'bg'
    case 'BU': return 'bu'
    default: return 'unit'
  }
}

function toTreeView(node: OrgNode): OrgTreeNodeView {
  return {
    id: node.id,
    name: node.name,
    type: mapOrgLevel(node.level),
    children: node.children?.map(toTreeView) ?? [],
  }
}

function findNodeById(nodes: readonly OrgNode[], id: string): OrgNode | null {
  for (const node of nodes) {
    if (node.id === id) return node
    if (node.children) {
      const found = findNodeById(node.children, id)
      if (found) return found
    }
  }
  return null
}

function countNodes(nodes: readonly OrgNode[]): number {
  let count = 0
  for (const node of nodes) {
    count += 1
    if (node.children) {
      count += countNodes(node.children)
    }
  }
  return count
}

interface DashboardStats {
  readonly totalDataCenters: number
  readonly totalServers: number
  readonly activeServers: number
  readonly standbyServers: number
  readonly downServers: number
  readonly dataAccuracyPercent: number
  readonly anomalousEvents: number
}

export function OrganizationsPage() {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  const { data } = useQuery({
    queryKey: qk.organizations.list(),
    queryFn: () => api.get<{ success: boolean; data: readonly OrgNode[] }>('/api/organizations'),
  })

  const { data: statsData } = useQuery({
    queryKey: qk.dashboard.stats(),
    queryFn: () => api.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats'),
  })

  const orgNodes = useMemo<readonly OrgNode[]>(() => data?.data ?? [], [data?.data])

  const rootNode = orgNodes[0] ?? null

  const selectedNode = useMemo(() => {
    if (!selectedNodeId || orgNodes.length === 0) return rootNode
    return findNodeById(orgNodes, selectedNodeId) ?? rootNode
  }, [selectedNodeId, orgNodes, rootNode])

  const treeView = rootNode ? toTreeView(rootNode) : null
  const totalUnits = useMemo(() => countNodes(orgNodes), [orgNodes])

  if (!treeView) return null

  // If no node selected yet, select root
  const activeNodeId = selectedNodeId ?? (rootNode?.id ?? '')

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
          totalUnits={totalUnits}
          globalCoverage={null}
          dataAccuracy={statsData?.data?.dataAccuracyPercent ?? null}
          pendingTransfers={null}
        />
      </section>
      <section className="flex-1 flex overflow-hidden p-6 gap-6 z-10">
        <OrgTree
          tree={treeView}
          selectedNodeId={activeNodeId}
          onSelectNode={setSelectedNodeId}
        />
        <OrgDetailPanel
          name={selectedNode?.name ?? ''}
          totalAssets={'-'}
          inventoryCount={'-'}
          primaryRegion={selectedNode?.level ?? ''}
          contacts={[]}
          orgNode={selectedNode ?? undefined}
        />
      </section>
    </div>
  )
}
