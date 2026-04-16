export type UserRole = 'central_admin' | 'subgroup_admin' | 'audit_compliance' | 'inventory_operator' | 'guest_viewer'

export interface User {
  readonly id: string
  readonly username: string
  readonly displayName: string
  readonly role: UserRole
  readonly orgCode: string
  readonly orgName?: string
  readonly clearanceLevel: number
}

export interface OrgNode {
  readonly id: string
  readonly name: string
  readonly code: string
  readonly level: string
  readonly parentId: string | null
  readonly children?: readonly OrgNode[]
}

export interface DataCenter {
  readonly id: string
  readonly name: string
  readonly location: string
  readonly country: string
  readonly factory: string
  readonly building: string
  readonly floor: string
  readonly ownerUnitCode: string
  readonly status: 'operational' | 'maintenance' | 'staging' | 'decommissioned'
  readonly thermalEfficiency: number
  readonly networkLoad: number
  readonly createdAt: string
  readonly updatedAt: string
  readonly ownerOrg?: {
    readonly name: string
    readonly code: string
  }
  readonly serverCount: number
}

export type ServerStatus =
  | 'active'
  | 'standby'
  | 'down'
  | 'maintenance'
  | 'decommissioned'
  | 'staging'

export interface NetworkInterface {
  readonly ip: string
  readonly name: string
  readonly speed: string
}

export interface Server {
  readonly sn: string
  readonly assetTag: string | null
  readonly brand: string
  readonly model: string
  readonly mgmtIp: string | null
  readonly dataCenterId: string | null
  readonly subGroup: string
  readonly businessGroup: string
  readonly businessDivision: string
  readonly status: ServerStatus
  readonly uploaderUnitCode: string
  readonly lastModifiedBy: string
  readonly sanitized: boolean
  readonly cpuModel: string | null
  readonly cpuCores: number | null
  readonly cpuThreads: number | null
  readonly cpuClockGhz: number | null
  readonly cpuUtilization: number | null
  readonly memoryTotalTb: number | null
  readonly memoryType: string | null
  readonly memoryModules: string | null
  readonly memoryUtilization: number | null
  readonly storageTotalTb: number | null
  readonly storageType: string | null
  readonly storageRaidConfig: string | null
  readonly networkInterfaces: readonly NetworkInterface[]
  readonly originalData: unknown
  readonly createdAt: string
  readonly updatedAt: string
  readonly dataCenter?: {
    readonly id: string
    readonly name: string
    readonly location: string
    readonly country?: string
    readonly factory?: string
    readonly building?: string
    readonly floor?: string
    readonly ownerUnitCode?: string
    readonly status?: string
    readonly thermalEfficiency?: number
    readonly networkLoad?: number
    readonly createdAt?: string
    readonly updatedAt?: string
  }
  readonly lifecycleEvents?: readonly LifecycleEvent[]
}

export interface LifecycleEvent {
  readonly id: string
  readonly serverId: string
  readonly event: string
  readonly actor: string
  readonly detail: string | null
  readonly createdAt: string
}

export interface DictEntry {
  readonly id: string
  readonly category: string
  readonly standardVal: string
  readonly aliasVals: readonly string[]
  readonly autoMap: boolean
  readonly createdAt: string
  readonly updatedAt: string
}

export interface AliasRequest {
  readonly id: string
  readonly proposedAlias: string
  readonly targetStandard: string
  readonly confidence: number
  readonly requestor: string
  readonly region: string
  readonly status: 'pending' | 'approved' | 'rejected'
  readonly reviewedBy: string | null
  readonly createdAt: string
  readonly updatedAt: string
}

export interface StagingRow {
  readonly id: string
  readonly batchId: string
  readonly assetId: string
  readonly type: string
  readonly location: string
  readonly sourceAlias: string
  readonly status: 'ready' | 'auto_corrected' | 'action_required'
  readonly correctedValue: string | null
  readonly originalValue: string | null
  readonly matchConfidence: number | null
  readonly suggestedMatch: string | null
  readonly hardwareData: Record<string, unknown> | null
  readonly committed: boolean
  readonly createdAt: string
}

export interface AuditLog {
  readonly id: string
  readonly action: string
  readonly entity: string
  readonly entityId: string | null
  readonly actor: string
  readonly detail: string | null
  readonly metadata: Record<string, unknown> | null
  readonly createdAt: string
}

export interface DashboardStats {
  readonly totalDataCenters: number
  readonly totalServers: number
  readonly activeServers: number
  readonly standbyServers: number
  readonly downServers: number
  readonly dataAccuracyPercent: number
  readonly anomalousEvents: number
  readonly totalUsers?: number
}

export interface AnomalyDataPoint {
  readonly timestamp: string
  readonly count: number
}

export interface RecentImport {
  readonly batchId: string
  readonly totalRows: number
  readonly ready: number
  readonly autoCorrected: number
  readonly actionRequired: number
  readonly committed: number
  readonly createdAt: string
}

export interface OrgDistribution {
  readonly orgCode: string
  readonly orgName: string
  readonly serverCount: number
}

export interface Notification {
  readonly id: string
  readonly title: string
  readonly message: string
  readonly type: 'info' | 'warning' | 'error' | 'success'
  readonly read: boolean
  readonly createdAt: string
}

export interface PaginatedResponse<T> {
  readonly data: readonly T[]
  readonly meta: {
    readonly total: number
    readonly page: number
    readonly limit: number
    readonly totalPages: number
  }
}

export type RbacMatrix = Record<string, Record<string, readonly string[]>>
