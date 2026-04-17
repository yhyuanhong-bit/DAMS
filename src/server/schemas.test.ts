import { describe, expect, test } from 'vitest'
import {
  loginSchema,
  serverCreateSchema,
  serverUpdateSchema,
  serverBulkStatusSchema,
  serverBulkTransferSchema,
  dataCenterCreateSchema,
  organizationCreateSchema,
  dictionaryCreateSchema,
  aliasRequestDecisionSchema,
  importUploadSchema,
} from './schemas'

describe('loginSchema', () => {
  test('accepts minimal valid input', () => {
    expect(loginSchema.safeParse({ username: 'admin', password: 'pw' }).success).toBe(true)
  })

  test('rejects missing fields', () => {
    expect(loginSchema.safeParse({ username: 'admin' }).success).toBe(false)
    expect(loginSchema.safeParse({ password: 'pw' }).success).toBe(false)
  })

  test('rejects empty strings', () => {
    expect(loginSchema.safeParse({ username: '', password: 'pw' }).success).toBe(false)
    expect(loginSchema.safeParse({ username: 'admin', password: '' }).success).toBe(false)
  })
})

describe('serverCreateSchema', () => {
  const valid = {
    sn: 'SN001ABC1234',
    brand: 'Dell',
    model: 'PowerEdge R750',
    subGroup: 'CENTRAL-IT',
    businessGroup: 'CLOUD-INFRA',
    businessDivision: 'HOSTING',
    uploaderUnitCode: 'HOSTING',
  }

  test('accepts minimal valid payload', () => {
    const res = serverCreateSchema.safeParse(valid)
    expect(res.success).toBe(true)
    if (res.success) expect(res.data.status).toBe('active') // default applied
  })

  test('rejects missing required fields', () => {
    for (const missing of ['sn', 'brand', 'model', 'uploaderUnitCode'] as const) {
      const partial = { ...valid }
      delete (partial as Record<string, unknown>)[missing]
      expect(serverCreateSchema.safeParse(partial).success, `missing ${missing}`).toBe(false)
    }
  })

  test('enforces numeric hardware ranges', () => {
    expect(serverCreateSchema.safeParse({ ...valid, cpuCores: 0 }).success).toBe(false)
    expect(serverCreateSchema.safeParse({ ...valid, cpuCores: 8 }).success).toBe(true)
    expect(serverCreateSchema.safeParse({ ...valid, cpuCores: 5000 }).success).toBe(false) // over 4096
    expect(serverCreateSchema.safeParse({ ...valid, memoryTotalTb: -1 }).success).toBe(false)
  })

  test('restricts status to the enum', () => {
    expect(serverCreateSchema.safeParse({ ...valid, status: 'active' }).success).toBe(true)
    expect(serverCreateSchema.safeParse({ ...valid, status: 'bogus' }).success).toBe(false)
  })
})

describe('serverUpdateSchema (strict)', () => {
  test('rejects unknown keys — prevents privilege-escalation fields from sneaking in', () => {
    // uploaderUnitCode must not be writable via PUT (H2 fix)
    const res = serverUpdateSchema.safeParse({ brand: 'HP', uploaderUnitCode: 'OTHER' })
    expect(res.success).toBe(false)
  })

  test('allows partial updates of known fields', () => {
    expect(serverUpdateSchema.safeParse({ brand: 'HP' }).success).toBe(true)
    expect(serverUpdateSchema.safeParse({ status: 'down' }).success).toBe(true)
    expect(serverUpdateSchema.safeParse({}).success).toBe(true)
  })

  test('rejects sn / createdAt / lastModifiedBy — server-managed fields', () => {
    expect(serverUpdateSchema.safeParse({ sn: 'NEW' }).success).toBe(false)
    expect(serverUpdateSchema.safeParse({ createdAt: new Date().toISOString() }).success).toBe(false)
    expect(serverUpdateSchema.safeParse({ lastModifiedBy: 'someone' }).success).toBe(false)
  })
})

describe('serverBulkStatusSchema', () => {
  test('requires at least one SN', () => {
    expect(serverBulkStatusSchema.safeParse({ sns: [], status: 'active' }).success).toBe(false)
  })

  test('caps SN count at 1000', () => {
    const sns = Array.from({ length: 1001 }, (_, i) => `SN${i}`)
    expect(serverBulkStatusSchema.safeParse({ sns, status: 'active' }).success).toBe(false)
  })

  test('accepts valid payload', () => {
    expect(serverBulkStatusSchema.safeParse({ sns: ['SN1'], status: 'down' }).success).toBe(true)
  })
})

describe('serverBulkTransferSchema', () => {
  test('requires toOrgCode', () => {
    expect(serverBulkTransferSchema.safeParse({ sns: ['SN1'] }).success).toBe(false)
  })

  test('requires either sns or fromOrgCode', () => {
    expect(serverBulkTransferSchema.safeParse({ toOrgCode: 'NEW' }).success).toBe(false)
    expect(serverBulkTransferSchema.safeParse({ toOrgCode: 'NEW', sns: ['SN1'] }).success).toBe(true)
    expect(serverBulkTransferSchema.safeParse({ toOrgCode: 'NEW', fromOrgCode: 'OLD' }).success).toBe(true)
  })
})

describe('dataCenterCreateSchema', () => {
  test('requires name, location, country, ownerUnitCode', () => {
    expect(dataCenterCreateSchema.safeParse({}).success).toBe(false)
    const full = { name: 'DC1', location: 'NYC', country: 'US', ownerUnitCode: 'NYC-DS' }
    expect(dataCenterCreateSchema.safeParse(full).success).toBe(true)
  })

  test('bounds thermalEfficiency and networkLoad', () => {
    const base = { name: 'DC1', location: 'NYC', country: 'US', ownerUnitCode: 'NYC-DS' }
    expect(dataCenterCreateSchema.safeParse({ ...base, networkLoad: 1.5 }).success).toBe(false)
    expect(dataCenterCreateSchema.safeParse({ ...base, networkLoad: 0.5 }).success).toBe(true)
  })
})

describe('organizationCreateSchema', () => {
  test('restricts level to Group/SubGroup/BG/BU', () => {
    const base = { name: 'X', code: 'X' }
    expect(organizationCreateSchema.safeParse({ ...base, level: 'Group' }).success).toBe(true)
    expect(organizationCreateSchema.safeParse({ ...base, level: 'Bogus' }).success).toBe(false)
  })
})

describe('dictionaryCreateSchema', () => {
  test('aliasVals defaults to [] when omitted', () => {
    const res = dictionaryCreateSchema.safeParse({ category: 'Brand', standardVal: 'Dell' })
    expect(res.success).toBe(true)
    if (res.success) expect(res.data.aliasVals).toEqual([])
  })

  test('caps aliasVals at 200 entries', () => {
    const aliasVals = Array.from({ length: 201 }, (_, i) => `alias-${i}`)
    const res = dictionaryCreateSchema.safeParse({ category: 'Brand', standardVal: 'Dell', aliasVals })
    expect(res.success).toBe(false)
  })
})

describe('aliasRequestDecisionSchema', () => {
  test('only approved/rejected allowed', () => {
    expect(aliasRequestDecisionSchema.safeParse({ status: 'approved' }).success).toBe(true)
    expect(aliasRequestDecisionSchema.safeParse({ status: 'rejected' }).success).toBe(true)
    expect(aliasRequestDecisionSchema.safeParse({ status: 'pending' }).success).toBe(false)
  })
})

describe('importUploadSchema', () => {
  test('enforces the 5000-row cap (DoS guard)', () => {
    const rows = Array.from({ length: 5001 }, () => ({ assetId: 'x' }))
    expect(importUploadSchema.safeParse({ rows }).success).toBe(false)
  })

  test('requires non-empty rows', () => {
    expect(importUploadSchema.safeParse({ rows: [] }).success).toBe(false)
  })

  test('batchId optional', () => {
    const rows = [{ assetId: 'SN1' }]
    expect(importUploadSchema.safeParse({ rows }).success).toBe(true)
  })
})
