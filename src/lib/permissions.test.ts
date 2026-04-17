import { describe, expect, test } from 'vitest'
import { canEdit, isAdmin, isReadOnly } from './permissions'

describe('isAdmin', () => {
  test('true for admin roles', () => {
    expect(isAdmin('central_admin')).toBe(true)
    expect(isAdmin('subgroup_admin')).toBe(true)
  })

  test('false for non-admin roles', () => {
    expect(isAdmin('audit_compliance')).toBe(false)
    expect(isAdmin('inventory_operator')).toBe(false)
    expect(isAdmin('guest_viewer')).toBe(false)
  })
})

describe('isReadOnly', () => {
  test('true for guest and auditor', () => {
    expect(isReadOnly('guest_viewer')).toBe(true)
    expect(isReadOnly('audit_compliance')).toBe(true)
  })

  test('false for roles that can mutate', () => {
    expect(isReadOnly('central_admin')).toBe(false)
    expect(isReadOnly('subgroup_admin')).toBe(false)
    expect(isReadOnly('inventory_operator')).toBe(false)
  })
})

describe('canEdit', () => {
  test('maps singular and plural entity names to the same permission', () => {
    // Regression: earlier code had inconsistent key names; ensure the alias
    // map treats both forms uniformly.
    expect(canEdit('central_admin', 'server')).toBe(canEdit('central_admin', 'servers'))
    expect(canEdit('central_admin', 'datacenter')).toBe(canEdit('central_admin', 'dataCenters'))
    expect(canEdit('central_admin', 'organization')).toBe(canEdit('central_admin', 'organizations'))
  })

  test('central_admin can edit every known entity', () => {
    const entities = ['server', 'datacenter', 'organization', 'dictionary', 'import', 'rbac', 'alias']
    for (const entity of entities) {
      expect(canEdit('central_admin', entity), entity).toBe(true)
    }
  })

  test('subgroup_admin can edit servers but not organizations or rbac', () => {
    expect(canEdit('subgroup_admin', 'server')).toBe(true)
    expect(canEdit('subgroup_admin', 'datacenter')).toBe(true)
    expect(canEdit('subgroup_admin', 'organization')).toBe(false)
    expect(canEdit('subgroup_admin', 'rbac')).toBe(false)
  })

  test('unknown entity returns false', () => {
    expect(canEdit('central_admin', 'unknown_resource')).toBe(false)
    expect(canEdit('central_admin', '')).toBe(false)
  })

  test('settings aliases to rbac permission', () => {
    expect(canEdit('central_admin', 'settings')).toBe(canEdit('central_admin', 'rbac'))
    expect(canEdit('inventory_operator', 'settings')).toBe(false)
  })
})
