import { z } from 'zod'

// ─── Shared primitives ───

const nonEmptyStr = (max = 255) => z.string().trim().min(1).max(max)
const cuid = z.string().cuid()
const orgCode = z.string().trim().min(1).max(64)

// ─── Auth ───

export const loginSchema = z.object({
  username: nonEmptyStr(64),
  password: z.string().min(1).max(256),
})

// ─── Servers ───

const serverStatusEnum = z.enum(['active', 'standby', 'down', 'staging', 'maintenance', 'standardized', 'decommissioned'])

const networkInterfaceSchema = z.object({
  name: z.string().max(64).optional(),
  speed: z.string().max(64).optional(),
  ip: z.string().max(64).optional(),
  mac: z.string().max(64).optional(),
}).passthrough()

const hardwareFields = {
  cpuModel: z.string().max(128).optional(),
  cpuCores: z.number().int().min(1).max(4096).optional(),
  cpuThreads: z.number().int().min(1).max(8192).optional(),
  cpuClockGhz: z.number().min(0).max(20).optional(),
  cpuUtilization: z.number().min(0).max(100).optional(),
  memoryTotalTb: z.number().min(0).max(1024).optional(),
  memoryType: z.string().max(64).optional(),
  memoryModules: z.string().max(256).optional(),
  memoryUtilization: z.number().min(0).max(100).optional(),
  storageTotalTb: z.number().min(0).max(10000).optional(),
  storageType: z.string().max(64).optional(),
  storageRaidConfig: z.string().max(64).optional(),
  networkInterfaces: z.array(networkInterfaceSchema).max(32).optional(),
}

export const serverCreateSchema = z.object({
  sn: nonEmptyStr(64),
  assetTag: z.string().max(64).nullish(),
  brand: nonEmptyStr(64),
  model: nonEmptyStr(128),
  mgmtIp: z.string().max(45).nullish(),
  dataCenterId: cuid.nullish(),
  subGroup: nonEmptyStr(64),
  businessGroup: nonEmptyStr(64),
  businessDivision: nonEmptyStr(64),
  status: serverStatusEnum.default('active'),
  uploaderUnitCode: orgCode,
  sanitized: z.boolean().optional(),
  ...hardwareFields,
  originalData: z.unknown().optional(),
})

export const serverUpdateSchema = z
  .object({
    assetTag: z.string().max(64).nullish(),
    brand: nonEmptyStr(64).optional(),
    model: nonEmptyStr(128).optional(),
    mgmtIp: z.string().max(45).nullish(),
    dataCenterId: cuid.nullish(),
    subGroup: nonEmptyStr(64).optional(),
    businessGroup: nonEmptyStr(64).optional(),
    businessDivision: nonEmptyStr(64).optional(),
    status: serverStatusEnum.optional(),
    sanitized: z.boolean().optional(),
    ...hardwareFields,
  })
  .strict()

export const serverBulkStatusSchema = z.object({
  sns: z.array(nonEmptyStr(64)).min(1).max(1000),
  status: serverStatusEnum,
})

export const serverBulkTransferSchema = z
  .object({
    sns: z.array(nonEmptyStr(64)).min(1).max(1000).optional(),
    fromOrgCode: orgCode.optional(),
    toOrgCode: orgCode,
  })
  .refine((v) => (v.sns && v.sns.length > 0) || v.fromOrgCode, {
    message: 'Either sns (array) or fromOrgCode is required',
  })

export const serverBulkDeleteSchema = z.object({
  sns: z.array(nonEmptyStr(64)).min(1).max(1000),
})

// ─── Data centers ───

const dataCenterStatusEnum = z.enum(['operational', 'maintenance', 'staging', 'decommissioned'])

export const dataCenterCreateSchema = z.object({
  name: nonEmptyStr(128),
  location: nonEmptyStr(255),
  country: nonEmptyStr(64),
  factory: z.string().max(128).nullish(),
  building: z.string().max(64).nullish(),
  floor: z.string().max(32).nullish(),
  ownerUnitCode: orgCode,
  status: dataCenterStatusEnum.default('operational'),
  thermalEfficiency: z.number().min(0).max(10).default(0),
  networkLoad: z.number().min(0).max(1).default(0),
})

export const dataCenterUpdateSchema = z
  .object({
    name: nonEmptyStr(128).optional(),
    location: nonEmptyStr(255).optional(),
    country: nonEmptyStr(64).optional(),
    factory: z.string().max(128).nullish(),
    building: z.string().max(64).nullish(),
    floor: z.string().max(32).nullish(),
    ownerUnitCode: orgCode.optional(),
    status: dataCenterStatusEnum.optional(),
    thermalEfficiency: z.number().min(0).max(10).optional(),
    networkLoad: z.number().min(0).max(1).optional(),
  })
  .strict()

// ─── Organizations ───

const orgLevelEnum = z.enum(['Group', 'SubGroup', 'BG', 'BU'])

export const organizationCreateSchema = z.object({
  name: nonEmptyStr(128),
  code: orgCode,
  level: orgLevelEnum,
  parentId: cuid.nullish(),
})

export const organizationUpdateSchema = z
  .object({
    name: nonEmptyStr(128).optional(),
    code: orgCode.optional(),
    level: orgLevelEnum.optional(),
    parentId: cuid.nullish(),
  })
  .strict()

// ─── Dictionary ───

export const dictionaryCreateSchema = z.object({
  category: nonEmptyStr(64),
  standardVal: nonEmptyStr(128),
  aliasVals: z.array(z.string().trim().min(1).max(128)).max(200).default([]),
  autoMap: z.boolean().default(true),
})

export const dictionaryUpdateSchema = z
  .object({
    standardVal: nonEmptyStr(128).optional(),
    aliasVals: z.array(z.string().trim().min(1).max(128)).max(200).optional(),
    autoMap: z.boolean().optional(),
  })
  .strict()

export const aliasRequestCreateSchema = z.object({
  proposedAlias: nonEmptyStr(128),
  targetStandard: nonEmptyStr(128),
  confidence: z.number().min(0).max(1).default(0),
  requestor: nonEmptyStr(64).default('unknown'),
  region: nonEmptyStr(64).default('unknown'),
})

export const aliasRequestDecisionSchema = z.object({
  status: z.enum(['approved', 'rejected']),
})

// ─── Settings (RBAC matrix) ───

const rbacActionsSchema = z.array(z.enum(['create', 'read', 'update', 'delete'])).max(4)
const rbacResourceSchema = z.record(z.string(), rbacActionsSchema)
export const rbacMatrixUpdateSchema = z.record(z.string(), rbacResourceSchema)

// ─── Import ───

export const importUploadSchema = z.object({
  batchId: nonEmptyStr(64).optional(),
  rows: z
    .array(z.record(z.string(), z.unknown()))
    .min(1)
    .max(5000, { message: 'Maximum 5000 rows per upload' }),
})

export const importCommitSchema = z.object({
  batchId: nonEmptyStr(64),
})
