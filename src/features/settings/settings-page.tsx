import { useState, useCallback, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { exportToJSON, todayStamp } from '@/lib/export'
import { OrgTreeEditor } from './org-tree-editor'
import { MappingDictionary } from './mapping-dictionary'
import { AliasSuggestions } from './alias-suggestions'
import { RbacMatrix } from './rbac-matrix'
import { useAuthStore } from '@/stores/auth-store'
import { useNotificationStore } from '@/stores/notification-store'
import { isAdmin } from '@/lib/permissions'
import type { OrgNode, DictEntry, AliasRequest, RbacMatrix as RbacMatrixType, UserRole } from '@/types'

type AccessLevel = 'full' | 'read' | 'none'

interface TreeNode {
  readonly id: string
  readonly name: string
  readonly icon: string
  readonly expanded?: boolean
  readonly active?: boolean
  readonly children?: readonly TreeNode[]
}

function orgToTreeNode(node: OrgNode, depth: number): TreeNode {
  const iconMap: Record<string, string> = {
    Group: 'corporate_fare',
    SubGroup: 'hub',
    BG: 'business_center',
    BU: 'domain',
  }
  return {
    id: node.id,
    name: node.name,
    icon: iconMap[node.level] ?? 'folder',
    expanded: depth < 2,
    children: node.children?.map((c) => orgToTreeNode(c, depth + 1)),
  }
}

function rbacToRows(matrix: RbacMatrixType): readonly {
  readonly permissionKey: string
  readonly roles: {
    readonly systemAdmin: string
    readonly siteManager: string
    readonly auditCompliance: string
    readonly inventoryOp: string
    readonly guestViewer: string
  }
}[] {
  const resources = new Set<string>()
  for (const perms of Object.values(matrix)) {
    for (const resource of Object.keys(perms)) {
      resources.add(resource)
    }
  }

  return Array.from(resources).map((resource) => ({
    permissionKey: resource,
    roles: {
      systemAdmin: (matrix.central_admin?.[resource]?.length ?? 0) >= 4 ? 'full' : (matrix.central_admin?.[resource]?.length ?? 0) > 0 ? 'read' : 'none',
      siteManager: (matrix.subgroup_admin?.[resource]?.length ?? 0) >= 3 ? 'full' : (matrix.subgroup_admin?.[resource]?.length ?? 0) > 0 ? 'read' : 'none',
      auditCompliance: (matrix.audit_compliance?.[resource]?.length ?? 0) >= 3 ? 'full' : (matrix.audit_compliance?.[resource]?.length ?? 0) > 0 ? 'read' : 'none',
      inventoryOp: (matrix.inventory_operator?.[resource]?.length ?? 0) >= 3 ? 'full' : (matrix.inventory_operator?.[resource]?.length ?? 0) > 0 ? 'read' : 'none',
      guestViewer: (matrix.guest_viewer?.[resource]?.length ?? 0) >= 3 ? 'full' : (matrix.guest_viewer?.[resource]?.length ?? 0) > 0 ? 'read' : 'none',
    },
  }))
}

const ROLE_KEY_TO_MATRIX_KEY: Record<string, string> = {
  systemAdmin: 'central_admin',
  siteManager: 'subgroup_admin',
  auditCompliance: 'audit_compliance',
  inventoryOp: 'inventory_operator',
  guestViewer: 'guest_viewer',
}

function accessToActions(level: AccessLevel): readonly string[] {
  switch (level) {
    case 'full':
      return ['create', 'read', 'update', 'delete']
    case 'read':
      return ['read']
    case 'none':
      return []
  }
}

export function SettingsPage() {
  const { t } = useTranslation('settings')
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const addNotification = useNotificationStore((s) => s.addNotification)
  const role = (user?.role ?? 'guest_viewer') as UserRole
  const isAdminUser = isAdmin(role)
  const [isExportingSchema, setIsExportingSchema] = useState(false)

  const rbacChangesRef = useRef<ReadonlyMap<string, Record<string, AccessLevel>>>(new Map())

  const handleRbacChanges = useCallback((changes: ReadonlyMap<string, Record<string, AccessLevel>>) => {
    rbacChangesRef.current = changes
  }, [])

  const { data: orgData } = useQuery({
    queryKey: ['settings', 'organizations'],
    queryFn: () => api.get<{ success: boolean; data: readonly OrgNode[] }>('/api/organizations'),
  })

  const { data: dictData } = useQuery({
    queryKey: ['settings', 'dictionary'],
    queryFn: () => api.get<{ success: boolean; data: readonly DictEntry[] }>('/api/dictionary'),
  })

  const { data: requestsData } = useQuery({
    queryKey: ['settings', 'requests'],
    queryFn: () => api.get<{ success: boolean; data: readonly AliasRequest[] }>('/api/dictionary/requests'),
  })

  const { data: rbacData } = useQuery({
    queryKey: ['settings', 'rbac'],
    queryFn: () => api.get<{ success: boolean; data: RbacMatrixType }>('/api/settings/rbac'),
  })

  const saveRbacMutation = useMutation({
    mutationFn: (updatedMatrix: RbacMatrixType) =>
      api.put<{ success: boolean }>('/api/settings/rbac', updatedMatrix),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'rbac'] })
      queryClient.invalidateQueries({ queryKey: ['rbac'] })
      addNotification({
        id: `rbac-save-${Date.now()}`,
        title: 'Configuration Saved',
        message: 'RBAC configuration has been saved successfully.',
        type: 'success',
        read: false,
        createdAt: new Date().toISOString(),
      })
    },
  })

  const handleSaveConfiguration = useCallback(() => {
    const currentMatrix = rbacData?.data
    if (!currentMatrix) return

    const changes = rbacChangesRef.current
    if (changes.size === 0) {
      addNotification({
        id: `rbac-nochange-${Date.now()}`,
        title: 'No Changes',
        message: 'No RBAC changes to save.',
        type: 'info',
        read: false,
        createdAt: new Date().toISOString(),
      })
      return
    }

    const updatedMatrix: Record<string, Record<string, string[]>> = {}
    for (const [matrixRole, perms] of Object.entries(currentMatrix)) {
      updatedMatrix[matrixRole] = {}
      for (const [resource, actions] of Object.entries(perms)) {
        updatedMatrix[matrixRole][resource] = [...actions]
      }
    }

    for (const [permissionKey, roleChanges] of changes) {
      for (const [roleKey, accessLevel] of Object.entries(roleChanges)) {
        const matrixKey = ROLE_KEY_TO_MATRIX_KEY[roleKey]
        if (!matrixKey) continue
        if (!updatedMatrix[matrixKey]) {
          updatedMatrix[matrixKey] = {}
        }
        updatedMatrix[matrixKey][permissionKey] = [...accessToActions(accessLevel as AccessLevel)]
      }
    }

    saveRbacMutation.mutate(updatedMatrix as RbacMatrixType)
  }, [rbacData, saveRbacMutation, addNotification])

  const orgNodes = orgData?.data ?? []
  const dictEntries = dictData?.data ?? []
  const requests = requestsData?.data ?? []
  const rbacMatrix = rbacData?.data

  // Convert org tree to settings tree nodes
  const orgTree = orgNodes.map((node) => orgToTreeNode(node, 0))

  // Convert dict entries to mapping rows
  const mappings = dictEntries.map((entry) => ({
    id: entry.id,
    sourceString: entry.aliasVals.join(', ') || entry.standardVal,
    canonicalName: entry.standardVal,
    type: entry.category,
    autoMap: entry.autoMap,
  }))

  // Convert pending requests to alias suggestions
  const aliasSuggestions = requests
    .filter((r) => r.status === 'pending')
    .map((r) => ({
      id: r.id,
      unmappedImport: r.proposedAlias,
      confidence: Math.round(r.confidence * 100),
      suggestedAlias: r.targetStandard,
    }))

  // Convert RBAC matrix
  const rbacRows = rbacMatrix ? rbacToRows(rbacMatrix) : []

  const isLoaded = orgData && dictData && requestsData && rbacData
  if (!isLoaded) return null

  return (
    <div className="p-8 min-h-screen overflow-y-auto animate-wipe-in-v">
      <div className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black font-headline tracking-tighter text-on-surface uppercase">
            {t('dictionaryOrganization')}
          </h1>
          <p className="text-outline mt-2 max-w-2xl font-body text-sm leading-relaxed">
            {t('settingsDescription')}
          </p>
        </div>
        {isAdminUser ? (
          <div className="flex gap-4">
            <button
              type="button"
              disabled={isExportingSchema}
              onClick={async () => {
                setIsExportingSchema(true)
                try {
                  const [orgsRes, dictRes] = await Promise.all([
                    api.get<{ success: boolean; data: readonly OrgNode[] }>('/api/organizations'),
                    api.get<{ success: boolean; data: readonly DictEntry[] }>('/api/dictionary'),
                  ])
                  exportToJSON(
                    {
                      organizations: orgsRes.data ?? [],
                      dictionary: dictRes.data ?? [],
                      exportedAt: new Date().toISOString(),
                    },
                    `GIDC-Schema-Export-${todayStamp()}`,
                  )
                } finally {
                  setIsExportingSchema(false)
                }
              }}
              className="bg-surface-container-highest text-on-surface px-6 py-2 font-headline text-xs tracking-widest uppercase hover:bg-surface-bright transition-colors border border-outline-variant/20 disabled:opacity-50"
            >
              {isExportingSchema ? 'Exporting...' : t('exportSchema')}
            </button>
            <button
              type="button"
              disabled={saveRbacMutation.isPending}
              onClick={handleSaveConfiguration}
              className="bg-primary text-on-primary px-6 py-2 font-headline text-xs tracking-widest uppercase font-bold hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,229,255,0.2)] disabled:opacity-50"
            >
              {saveRbacMutation.isPending ? 'Saving...' : t('saveConfiguration')}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-[var(--color-secondary-container)]/20 px-4 py-2">
            <span className="material-symbols-outlined text-[16px] text-[var(--color-secondary)]">visibility</span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--color-secondary)]">
              Read Only
            </span>
          </div>
        )}
      </div>
      <div className="grid grid-cols-12 gap-6 pb-12">
        <OrgTreeEditor nodes={orgTree} />
        <MappingDictionary mappings={mappings} />
        <AliasSuggestions suggestions={aliasSuggestions} />
        <RbacMatrix rows={rbacRows} isAdmin={isAdminUser} onChanges={handleRbacChanges} />
      </div>
    </div>
  )
}
