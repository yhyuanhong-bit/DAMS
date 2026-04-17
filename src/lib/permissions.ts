import type { UserRole } from '@/types'
import {
  getPermissions,
  hasPermission,
  type PermissionKey,
  type RolePermissions,
} from '@/shared/permissions'

export { getPermissions, hasPermission }
export type { PermissionKey, RolePermissions }

export function canEdit(role: UserRole, entity: string): boolean {
  const permissionMap: Record<string, PermissionKey> = {
    server: 'canEditServers',
    servers: 'canEditServers',
    datacenter: 'canEditDataCenters',
    dataCenters: 'canEditDataCenters',
    organization: 'canEditOrganizations',
    organizations: 'canEditOrganizations',
    dictionary: 'canEditDictionary',
    import: 'canImport',
    rbac: 'canEditRbac',
    settings: 'canEditRbac',
    alias: 'canApproveAliases',
  }

  const permission = permissionMap[entity]
  if (!permission) return false

  return hasPermission(role, permission)
}

export function isAdmin(role: UserRole): boolean {
  return role === 'central_admin' || role === 'subgroup_admin'
}

export function isReadOnly(role: UserRole): boolean {
  return role === 'guest_viewer' || role === 'audit_compliance'
}
