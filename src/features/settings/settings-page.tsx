import { useState, useCallback, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { exportToJSON, todayStamp } from '@/lib/export'
import { RbacMatrix } from './rbac-matrix'
import { useAuthStore } from '@/stores/auth-store'
import { useNotificationStore } from '@/stores/notification-store'
import { isAdmin } from '@/lib/permissions'
import type { OrgNode, DictEntry, RbacMatrix as RbacMatrixType, DashboardStats } from '@/types'

type AccessLevel = 'full' | 'read' | 'none'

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

export function SettingsPage() {
  const { t } = useTranslation('settings')
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const addNotification = useNotificationStore((s) => s.addNotification)
  const role = (user?.role ?? 'guest_viewer')
  const isAdminUser = isAdmin(role)
  const [isExportingSchema, setIsExportingSchema] = useState(false)

  const rbacChangesRef = useRef<ReadonlyMap<string, Record<string, AccessLevel>>>(new Map())

  const handleRbacChanges = useCallback((changes: ReadonlyMap<string, Record<string, AccessLevel>>) => {
    rbacChangesRef.current = changes
  }, [])

  const { data: rbacData } = useQuery({
    queryKey: qk.settings.rbac(),
    queryFn: () =>
      api.get<{ success: boolean; data: RbacMatrixType; readOnly?: boolean }>(
        '/api/settings/rbac',
      ),
  })

  const rbacReadOnly = rbacData?.readOnly === true

  const { data: statsData } = useQuery({
    queryKey: qk.dashboard.stats(),
    queryFn: () => api.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats'),
  })

  const saveRbacMutation = useMutation({
    mutationFn: (updatedMatrix: RbacMatrixType) =>
      api.put<{ success: boolean }>('/api/settings/rbac', updatedMatrix),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.settings.rbac() })
      void queryClient.invalidateQueries({ queryKey: qk.settings.all })
      addNotification({
        id: `rbac-save-${Date.now()}`,
        title: t('configSaved'),
        message: t('configSaved'),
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
        title: t('noChanges'),
        message: t('noRbacChanges'),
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
        updatedMatrix[matrixKey][permissionKey] = [...accessToActions(accessLevel)]
      }
    }

    saveRbacMutation.mutate(updatedMatrix as RbacMatrixType)
  }, [rbacData, saveRbacMutation, addNotification, t])

  const rbacMatrix = rbacData?.data
  const rbacRows = rbacMatrix ? rbacToRows(rbacMatrix) : []
  const stats = statsData?.data

  const isLoaded = rbacData
  if (!isLoaded) return null

  return (
    <div className="p-8 min-h-screen overflow-y-auto animate-wipe-in-v">
      <div className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black font-headline tracking-tighter text-on-surface uppercase">
            {t('systemConfiguration')}
          </h1>
          <p className="text-outline mt-2 max-w-2xl font-body text-sm leading-relaxed">
            {t('settingsDescriptionNew')}
          </p>
        </div>
        {isAdminUser ? (
          <div className="flex gap-4">
            <button
              type="button"
              disabled={isExportingSchema}
              onClick={() => {
                void (async () => {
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
                })()
              }}
              className="bg-surface-container-highest text-on-surface px-6 py-2 font-headline text-xs tracking-widest uppercase hover:bg-surface-bright transition-colors border border-outline-variant/20 disabled:opacity-50"
            >
              {isExportingSchema ? 'Exporting...' : t('exportSchema')}
            </button>
            <button
              type="button"
              disabled={saveRbacMutation.isPending || rbacReadOnly}
              onClick={handleSaveConfiguration}
              title={rbacReadOnly ? 'RBAC matrix is currently read-only' : undefined}
              className="bg-primary text-on-primary px-6 py-2 font-headline text-xs tracking-widest uppercase font-bold hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,229,255,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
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

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-12 gap-6 mb-8">
        <Link
          to="/organizations"
          className="col-span-6 group bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/15 hover:border-[var(--color-primary)]/40 transition-all p-6 flex items-center gap-6"
        >
          <div className="w-14 h-14 bg-[var(--color-primary-container)]/15 flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl text-[var(--color-primary)]">corporate_fare</span>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold font-headline uppercase tracking-wider text-[var(--color-on-surface)] group-hover:text-[var(--color-primary)] transition-colors">
              {t('orgManagement')}
            </h3>
            <p className="text-xs text-[var(--color-outline)] mt-1">
              {t('orgManagementDesc')}
            </p>
          </div>
          <span className="material-symbols-outlined text-[var(--color-outline)] group-hover:text-[var(--color-primary)] group-hover:translate-x-1 transition-all">
            arrow_forward
          </span>
        </Link>

        <Link
          to="/dictionary"
          className="col-span-6 group bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/15 hover:border-[var(--color-primary)]/40 transition-all p-6 flex items-center gap-6"
        >
          <div className="w-14 h-14 bg-[var(--color-secondary-container)]/15 flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl text-[var(--color-secondary)]">menu_book</span>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold font-headline uppercase tracking-wider text-[var(--color-on-surface)] group-hover:text-[var(--color-primary)] transition-colors">
              {t('dictManagement')}
            </h3>
            <p className="text-xs text-[var(--color-outline)] mt-1">
              {t('dictManagementDesc')}
            </p>
          </div>
          <span className="material-symbols-outlined text-[var(--color-outline)] group-hover:text-[var(--color-primary)] group-hover:translate-x-1 transition-all">
            arrow_forward
          </span>
        </Link>
      </div>

      <div className="grid grid-cols-12 gap-6 pb-12">
        {/* RBAC Matrix */}
        <RbacMatrix rows={rbacRows} isAdmin={isAdminUser} onChanges={handleRbacChanges} />

        {/* System Info Card */}
        <div className="col-span-12 bg-[var(--color-surface-low)] border-t-2 border-[var(--color-secondary)]">
          <div className="p-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="material-symbols-outlined text-[var(--color-secondary)] text-xl">info</span>
              <h2 className="font-headline font-bold text-xl tracking-tighter uppercase text-on-surface">
                {t('systemInfo')}
              </h2>
            </div>
            <div className="grid grid-cols-4 gap-6">
              <div className="space-y-1">
                <span className="text-[10px] font-bold font-headline tracking-widest text-[var(--color-outline)] uppercase">
                  {t('version')}
                </span>
                <p className="text-sm font-mono text-[var(--color-on-surface)]">TITAN V2.0.4</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold font-headline tracking-widest text-[var(--color-outline)] uppercase">
                  {t('database')}
                </span>
                <p className="text-sm font-mono text-[var(--color-on-surface)]">PostgreSQL 16</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold font-headline tracking-widest text-[var(--color-outline)] uppercase">
                  {t('lastBackup')}
                </span>
                <p className="text-sm font-mono text-[var(--color-on-surface)]">
                  {new Date().toISOString().split('T')[0]} 08:00
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold font-headline tracking-widest text-[var(--color-outline)] uppercase">
                  {t('totalUsers')}
                </span>
                <p className="text-sm font-mono text-[var(--color-on-surface)]">
                  {stats?.totalUsers ?? 5}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
