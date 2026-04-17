import { describe, expect, test } from 'vitest'
import { ROLE_PERMISSIONS, getPermissions, hasPermission } from './permissions'

describe('getPermissions', () => {
  test('returns known role permissions', () => {
    expect(getPermissions('central_admin')).toBe(ROLE_PERMISSIONS.central_admin)
    expect(getPermissions('guest_viewer')).toBe(ROLE_PERMISSIONS.guest_viewer)
  })

  test('falls back to guest_viewer for unknown roles', () => {
    expect(getPermissions('not_a_real_role')).toBe(ROLE_PERMISSIONS.guest_viewer)
    expect(getPermissions('')).toBe(ROLE_PERMISSIONS.guest_viewer)
  })
})

describe('hasPermission', () => {
  test('central_admin has every capability', () => {
    expect(hasPermission('central_admin', 'canEditServers')).toBe(true)
    expect(hasPermission('central_admin', 'canEditRbac')).toBe(true)
    expect(hasPermission('central_admin', 'canViewAuditLog')).toBe(true)
  })

  test('guest_viewer is fully restricted', () => {
    expect(hasPermission('guest_viewer', 'canEditServers')).toBe(false)
    expect(hasPermission('guest_viewer', 'canImport')).toBe(false)
    expect(hasPermission('guest_viewer', 'canExport')).toBe(false)
  })

  test('audit_compliance cannot edit but can view and approve aliases', () => {
    expect(hasPermission('audit_compliance', 'canEditServers')).toBe(false)
    expect(hasPermission('audit_compliance', 'canEditDataCenters')).toBe(false)
    expect(hasPermission('audit_compliance', 'canApproveAliases')).toBe(true)
    expect(hasPermission('audit_compliance', 'canViewAuditLog')).toBe(true)
  })

  test('inventory_operator can edit servers and import but not rbac/audit', () => {
    expect(hasPermission('inventory_operator', 'canEditServers')).toBe(true)
    expect(hasPermission('inventory_operator', 'canImport')).toBe(true)
    expect(hasPermission('inventory_operator', 'canEditRbac')).toBe(false)
    expect(hasPermission('inventory_operator', 'canViewAuditLog')).toBe(false)
  })

  test('dataScope string values return true unless restricted', () => {
    // dataScope is a string field, not boolean — hasPermission treats
    // non-restricted strings as "has access".
    expect(hasPermission('central_admin', 'dataScope')).toBe(true)  // 'global'
    expect(hasPermission('subgroup_admin', 'dataScope')).toBe(true) // 'subgroup'
    expect(hasPermission('inventory_operator', 'dataScope')).toBe(true) // 'own_bu'
    expect(hasPermission('guest_viewer', 'dataScope')).toBe(false)  // 'restricted'
  })

  test('unknown role behaves like guest_viewer', () => {
    expect(hasPermission('totally_fake', 'canEditServers')).toBe(false)
    expect(hasPermission('totally_fake', 'canApproveAliases')).toBe(false)
  })
})

describe('ROLE_PERMISSIONS matrix invariants', () => {
  test('every role defines every permission key', () => {
    const referenceKeys = Object.keys(ROLE_PERMISSIONS.central_admin).sort()
    for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) {
      expect(Object.keys(perms).sort(), `role ${role} has matching keys`).toEqual(referenceKeys)
    }
  })

  test('only central_admin and audit_compliance have global scope', () => {
    expect(ROLE_PERMISSIONS.central_admin.dataScope).toBe('global')
    expect(ROLE_PERMISSIONS.audit_compliance.dataScope).toBe('global')
    expect(ROLE_PERMISSIONS.subgroup_admin.dataScope).toBe('subgroup')
    expect(ROLE_PERMISSIONS.inventory_operator.dataScope).toBe('own_bu')
    expect(ROLE_PERMISSIONS.guest_viewer.dataScope).toBe('restricted')
  })

  test('guest_viewer cannot do anything that mutates state', () => {
    const guest = ROLE_PERMISSIONS.guest_viewer
    expect(guest.canManageUsers).toBe(false)
    expect(guest.canEditServers).toBe(false)
    expect(guest.canEditDataCenters).toBe(false)
    expect(guest.canEditOrganizations).toBe(false)
    expect(guest.canEditDictionary).toBe(false)
    expect(guest.canApproveAliases).toBe(false)
    expect(guest.canImport).toBe(false)
    expect(guest.canEditRbac).toBe(false)
    expect(guest.canExport).toBe(false)
  })
})
