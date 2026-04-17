import type { UserRole } from '../types/index.js'

export interface RolePermissions {
  readonly dataScope: 'global' | 'subgroup' | 'own_bu' | 'restricted'
  readonly canManageUsers: boolean
  readonly canEditServers: boolean
  readonly canEditDataCenters: boolean
  readonly canEditOrganizations: boolean
  readonly canEditDictionary: boolean
  readonly canApproveAliases: boolean
  readonly canImport: boolean
  readonly canEditRbac: boolean
  readonly canViewAuditLog: boolean
  readonly canExport: boolean
}

export type PermissionKey = keyof RolePermissions

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  central_admin: {
    dataScope: 'global',
    canManageUsers: true,
    canEditServers: true,
    canEditDataCenters: true,
    canEditOrganizations: true,
    canEditDictionary: true,
    canApproveAliases: true,
    canImport: true,
    canEditRbac: true,
    canViewAuditLog: true,
    canExport: true,
  },
  subgroup_admin: {
    dataScope: 'subgroup',
    canManageUsers: true,
    canEditServers: true,
    canEditDataCenters: true,
    canEditOrganizations: false,
    canEditDictionary: false,
    canApproveAliases: false,
    canImport: true,
    canEditRbac: false,
    canViewAuditLog: true,
    canExport: true,
  },
  audit_compliance: {
    dataScope: 'global',
    canManageUsers: false,
    canEditServers: false,
    canEditDataCenters: false,
    canEditOrganizations: false,
    canEditDictionary: false,
    canApproveAliases: true,
    canImport: false,
    canEditRbac: false,
    canViewAuditLog: true,
    canExport: true,
  },
  inventory_operator: {
    dataScope: 'own_bu',
    canManageUsers: false,
    canEditServers: true,
    canEditDataCenters: false,
    canEditOrganizations: false,
    canEditDictionary: false,
    canApproveAliases: false,
    canImport: true,
    canEditRbac: false,
    canViewAuditLog: false,
    canExport: true,
  },
  guest_viewer: {
    dataScope: 'restricted',
    canManageUsers: false,
    canEditServers: false,
    canEditDataCenters: false,
    canEditOrganizations: false,
    canEditDictionary: false,
    canApproveAliases: false,
    canImport: false,
    canEditRbac: false,
    canViewAuditLog: false,
    canExport: false,
  },
}

export function getPermissions(role: UserRole | string): RolePermissions {
  return ROLE_PERMISSIONS[role as UserRole] ?? ROLE_PERMISSIONS.guest_viewer
}

export function hasPermission(role: UserRole | string, permission: PermissionKey): boolean {
  const perms = getPermissions(role)
  const value = perms[permission]
  return value === true || (typeof value === 'string' && value !== 'restricted')
}
