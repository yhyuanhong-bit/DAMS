import { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

interface OrgTreeNode {
  readonly id: string
  readonly name: string
  readonly type: string
  readonly assetCount?: number
  readonly children?: readonly OrgTreeNode[]
}

interface OrgTreeProps {
  readonly tree: OrgTreeNode
  readonly selectedNodeId: string
  readonly onSelectNode: (id: string) => void
}

function TreeNode({
  node,
  selectedNodeId,
  onSelectNode,
  depth,
  t,
}: {
  readonly node: OrgTreeNode
  readonly selectedNodeId: string
  readonly onSelectNode: (id: string) => void
  readonly depth: number
  readonly t: (key: string) => string
}) {
  const isSelected = node.id === selectedNodeId
  const hasChildren = node.children && node.children.length > 0
  const isRoot = node.type === 'corporate'
  const isRegional = node.type === 'regional'

  if (isRoot) {
    return (
      <div className="flex flex-col items-center">
        <div
          className={`w-64 bg-surface-container-high border-2 border-primary p-4 mb-16 relative cursor-pointer transition-colors hover:bg-surface-bright ${isSelected ? 'node-active' : ''}`}
          onClick={() => onSelectNode(node.id)}
        >
          <div className="text-[10px] text-primary-fixed uppercase tracking-widest mb-1">
            {t('corporateGroup')}
          </div>
          <div className="text-sm font-headline font-bold">{node.name}</div>
          {hasChildren && (
            <div className="absolute h-16 w-0.5 bg-outline-variant/30 bottom-[-64px] left-1/2 -translate-x-1/2" />
          )}
        </div>
        {hasChildren && (
          <div className="flex gap-12 relative">
            <div className="absolute top-[-32px] left-[15%] right-[15%] h-0.5 bg-outline-variant/30" />
            {node.children!.map((child) => (
              <TreeNode
                key={child.id}
                node={child}
                selectedNodeId={selectedNodeId}
                onSelectNode={onSelectNode}
                depth={depth + 1}
                t={t}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  if (isRegional) {
    return (
      <div className="flex flex-col items-center">
        <div className="absolute h-8 w-0.5 bg-outline-variant/30 top-[-32px] left-1/2 -translate-x-1/2" />
        <div
          className={`w-56 bg-surface-container p-4 border border-outline-variant mb-12 hover:border-primary-container transition-colors cursor-pointer ${isSelected ? 'node-active border-primary-container' : ''}`}
          onClick={() => onSelectNode(node.id)}
        >
          <div className="text-[10px] text-outline uppercase tracking-widest mb-1">
            {t('regionalHub')}
          </div>
          <div className="text-sm font-headline font-medium">{node.name}</div>
          <div className="flex justify-between items-center mt-3">
            <span
              className={`text-[10px] px-1 ${isSelected ? 'bg-primary-container/20 text-primary-fixed' : 'bg-surface-container-highest text-outline'}`}
            >
              {node.assetCount} {t('assets')}
            </span>
            <span className="material-symbols-outlined text-xs text-outline">hub</span>
          </div>
        </div>
        {hasChildren && (
          <div className="space-y-4">
            {node.children!.map((child) => (
              <TreeNode
                key={child.id}
                node={child}
                selectedNodeId={selectedNodeId}
                onSelectNode={onSelectNode}
                depth={depth + 1}
                t={t}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className={`w-48 p-3 border border-outline-variant/50 hover:bg-surface-container transition-colors cursor-pointer ${isSelected ? 'bg-surface-container-highest/40 border-l-2 border-l-primary-container node-active' : 'bg-surface-container-low'}`}
      onClick={() => onSelectNode(node.id)}
    >
      <div className="text-[9px] text-outline uppercase mb-1">{t('businessUnit')}</div>
      <div className="text-xs font-headline font-semibold">{node.name}</div>
    </div>
  )
}

export function OrgTree({ tree, selectedNodeId, onSelectNode }: OrgTreeProps) {
  const { t } = useTranslation('organizations')
  const [scale, setScale] = useState(1.0)

  const zoomIn = useCallback(() => setScale((s) => Math.min(2.0, s * 1.2)), [])
  const zoomOut = useCallback(() => setScale((s) => Math.max(0.5, s / 1.2)), [])
  const recenter = useCallback(() => setScale(1.0), [])

  return (
    <div className="flex-1 bg-surface-container-lowest relative overflow-auto border border-outline-variant/15">
      <div className="absolute top-4 left-4 z-20 flex gap-2">
        <button
          onClick={zoomIn}
          className="bg-surface-container-highest p-2 hover:bg-primary-container hover:text-on-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-sm">zoom_in</span>
        </button>
        <button
          onClick={zoomOut}
          className="bg-surface-container-highest p-2 hover:bg-primary-container hover:text-on-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-sm">zoom_out</span>
        </button>
        <button
          onClick={recenter}
          className="bg-surface-container-highest p-2 hover:bg-primary-container hover:text-on-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-sm">recenter</span>
        </button>
        <span className="flex items-center text-[9px] font-mono text-outline ml-1">
          {Math.round(scale * 100)}%
        </span>
      </div>
      <div
        className="p-12 min-w-max flex flex-col items-center transition-transform duration-200"
        style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
      >
        <TreeNode
          node={tree}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
          depth={0}
          t={t}
        />
      </div>
    </div>
  )
}
