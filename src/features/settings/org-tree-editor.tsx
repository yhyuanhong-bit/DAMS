import { useTranslation } from 'react-i18next'
import { OrgFormDialog } from '@/features/organizations/org-form-dialog'

interface TreeNode {
  readonly id: string
  readonly name: string
  readonly icon: string
  readonly expanded?: boolean
  readonly active?: boolean
  readonly children?: readonly TreeNode[]
}

interface OrgTreeEditorProps {
  readonly nodes: readonly TreeNode[]
}

function TreeNodeItem({ node, depth }: { readonly node: TreeNode; readonly depth: number }) {
  const hasChildren = node.children && node.children.length > 0
  const isLeaf = !hasChildren && depth > 1

  // Build a minimal OrgNode for editing
  const editOrg = {
    id: node.id,
    name: node.name,
    code: '',
    level: 'Group' as const,
    parentId: null,
  }

  return (
    <div>
      <OrgFormDialog
        mode="edit"
        org={editOrg}
        trigger={
          <div
            className={`flex items-center gap-3 cursor-pointer ${isLeaf ? `py-1 px-2 ${node.active ? 'bg-surface-container-highest/40' : 'hover:bg-surface-container-highest/20'}` : 'hover:bg-surface-container-highest/10'}`}
          >
            {!isLeaf && (
              <span className="material-symbols-outlined text-outline text-lg">
                {node.expanded ? 'expand_more' : 'chevron_right'}
              </span>
            )}
            {isLeaf && (
              <span
                className={`material-symbols-outlined text-xs ${node.active ? 'text-primary' : 'text-outline'}`}
              >
                {node.icon}
              </span>
            )}
            {!isLeaf && (
              <span
                className={`material-symbols-outlined ${depth === 0 ? 'text-primary-container' : 'text-outline'}`}
                style={depth === 0 ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {node.icon}
              </span>
            )}
            <span className={`text-${depth === 0 ? 'sm font-bold' : 'xs'} text-on-surface`}>
              {node.name}
            </span>
          </div>
        }
      />
      {hasChildren && node.expanded && (
        <div className="ml-6 space-y-3 border-l border-outline-variant/30 pl-6 mt-3">
          {node.children!.map((child) => (
            <TreeNodeItem key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

export function OrgTreeEditor({ nodes }: OrgTreeEditorProps) {
  const { t } = useTranslation('settings')

  return (
    <div className="col-span-12 lg:col-span-4 bg-surface-container-low border-l border-primary-fixed/20 p-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="font-headline font-bold text-sm tracking-widest uppercase text-primary">
          {t('organizationalTree')}
        </h2>
        <span className="material-symbols-outlined text-primary text-sm">account_tree</span>
      </div>
      <div className="space-y-4 font-body">
        {nodes.map((node) => (
          <TreeNodeItem key={node.id} node={node} depth={0} />
        ))}
      </div>
      <OrgFormDialog
        mode="create"
        trigger={
          <button
            type="button"
            className="w-full mt-8 border border-dashed border-outline/30 py-3 text-[10px] font-headline tracking-[0.2em] uppercase text-outline hover:text-primary-container hover:border-primary-container/50 transition-all"
          >
            {t('addNewNode')}
          </button>
        }
      />
    </div>
  )
}
