import { describe, expect, test } from 'vitest'
import { qk } from './query-keys'

/**
 * The invalidation invariant: every list/detail/scoped variant must share the
 * same first-element prefix as the resource's `all` tuple. That way a single
 * `invalidateQueries({ queryKey: qk.<resource>.all })` clears every dependent
 * cache — which is the whole point of this factory.
 */
function assertSharedPrefix(all: readonly unknown[], variants: readonly (readonly unknown[])[]) {
  const prefix = all[0]
  for (const v of variants) {
    expect(v[0], `variant prefix mismatch: ${JSON.stringify(v)}`).toBe(prefix)
  }
}

describe('qk invalidation prefix invariant', () => {
  test('servers', () => {
    assertSharedPrefix(qk.servers.all, [
      qk.servers.list({ page: 1 }),
      qk.servers.detail('SN-0001'),
    ])
  })

  test('dataCenters', () => {
    assertSharedPrefix(qk.dataCenters.all, [qk.dataCenters.list(), qk.dataCenters.detail('dc1')])
  })

  test('organizations', () => {
    assertSharedPrefix(qk.organizations.all, [
      qk.organizations.list(),
      qk.organizations.detail('org1'),
    ])
  })

  test('dictionary', () => {
    assertSharedPrefix(qk.dictionary.all, [
      qk.dictionary.entries(),
      qk.dictionary.entries('Brand'),
      qk.dictionary.requests(),
      qk.dictionary.requests('pending'),
      qk.dictionary.auditLog(),
    ])
  })

  test('dashboard', () => {
    assertSharedPrefix(qk.dashboard.all, [
      qk.dashboard.stats(),
      qk.dashboard.anomalies(),
      qk.dashboard.recentImports(),
      qk.dashboard.orgDistribution(),
    ])
  })

  test('pendingActions', () => {
    assertSharedPrefix(qk.pendingActions.all, [
      qk.pendingActions.requests(),
      qk.pendingActions.staging(),
      qk.pendingActions.stale(),
      qk.pendingActions.activeImports(),
    ])
  })

  test('import', () => {
    assertSharedPrefix(qk.import.all, [qk.import.staging(), qk.import.staging('BATCH-1')])
  })

  test('settings', () => {
    assertSharedPrefix(qk.settings.all, [qk.settings.rbac()])
  })

  test('auditLog', () => {
    assertSharedPrefix(qk.auditLog.all, [qk.auditLog.list({ page: 1 })])
  })

  test('search', () => {
    assertSharedPrefix(qk.search.all, [qk.search.query('')])
  })
})

describe('qk stability', () => {
  test('identical arguments produce equal keys', () => {
    expect(qk.servers.detail('SN-1')).toEqual(qk.servers.detail('SN-1'))
    expect(qk.dictionary.entries('Brand')).toEqual(qk.dictionary.entries('Brand'))
  })

  test('different arguments produce different keys', () => {
    expect(qk.servers.detail('SN-1')).not.toEqual(qk.servers.detail('SN-2'))
    expect(qk.dictionary.entries('Brand')).not.toEqual(qk.dictionary.entries('Country'))
  })
})
