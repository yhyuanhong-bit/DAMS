export type UserRole = 'admin' | 'operator' | 'viewer' | 'auditor'

export interface User {
  readonly id: string
  readonly username: string
  readonly displayName: string
  readonly email: string
  readonly role: UserRole
  readonly orgId: string
  readonly avatar?: string
  readonly lastLogin?: string
}

export interface OrgNode {
  readonly id: string
  readonly name: string
  readonly parentId: string | null
  readonly level: number
  readonly children?: readonly OrgNode[]
}

export interface DataCenter {
  readonly id: string
  readonly name: string
  readonly code: string
  readonly region: string
  readonly country: string
  readonly city: string
  readonly address: string
  readonly tier: 1 | 2 | 3 | 4
  readonly totalRacks: number
  readonly usedRacks: number
  readonly totalPower: number
  readonly usedPower: number
  readonly pue: number
  readonly status: 'operational' | 'maintenance' | 'decommissioned'
  readonly orgId: string
  readonly createdAt: string
  readonly updatedAt: string
}

export type ServerStatus =
  | 'active'
  | 'inactive'
  | 'maintenance'
  | 'decommissioned'
  | 'staging'
  | 'pending'

export interface Server {
  readonly id: string
  readonly assetId: string
  readonly hostname: string
  readonly brand: string
  readonly model: string
  readonly serialNumber: string
  readonly cpu: string
  readonly cpuCores: number
  readonly memoryGb: number
  readonly storageType: string
  readonly storageTb: number
  readonly os: string
  readonly osVersion: string
  readonly ipAddress: string
  readonly macAddress: string
  readonly dataCenterId: string
  readonly dataCenterName: string
  readonly rack: string
  readonly rackUnit: number
  readonly status: ServerStatus
  readonly orgId: string
  readonly orgName: string
  readonly purchaseDate: string
  readonly warrantyExpiry: string
  readonly lastAudit?: string
  readonly tags: readonly string[]
  readonly createdAt: string
  readonly updatedAt: string
}

export interface LifecycleEvent {
  readonly id: string
  readonly serverId: string
  readonly type: 'procurement' | 'deployment' | 'maintenance' | 'migration' | 'decommission'
  readonly description: string
  readonly performedBy: string
  readonly performedAt: string
  readonly metadata?: Record<string, unknown>
}

export interface DictEntry {
  readonly id: string
  readonly category: string
  readonly key: string
  readonly value: string
  readonly label: string
  readonly sortOrder: number
  readonly isActive: boolean
}

export interface AliasRequest {
  readonly id: string
  readonly serverId: string
  readonly requestedAlias: string
  readonly reason: string
  readonly requestedBy: string
  readonly status: 'pending' | 'approved' | 'rejected'
  readonly reviewedBy?: string
  readonly reviewedAt?: string
  readonly createdAt: string
}

export interface StagingRow {
  readonly id: string
  readonly importId: string
  readonly rowIndex: number
  readonly data: Record<string, unknown>
  readonly errors: readonly string[]
  readonly status: 'pending' | 'valid' | 'invalid' | 'imported'
}

export interface RbacPermission {
  readonly id: string
  readonly role: UserRole
  readonly resource: string
  readonly action: 'create' | 'read' | 'update' | 'delete'
  readonly allowed: boolean
}

export interface DashboardStats {
  readonly totalServers: number
  readonly activeServers: number
  readonly totalDataCenters: number
  readonly totalOrganizations: number
  readonly serversByStatus: Record<ServerStatus, number>
  readonly avgPue: number
  readonly totalPowerMw: number
  readonly uptime: number
}

export interface AnomalyDataPoint {
  readonly timestamp: string
  readonly value: number
  readonly isAnomaly: boolean
  readonly label?: string
}

export interface RecentImport {
  readonly id: string
  readonly fileName: string
  readonly totalRows: number
  readonly successRows: number
  readonly errorRows: number
  readonly importedBy: string
  readonly importedAt: string
  readonly status: 'processing' | 'completed' | 'failed'
}

export interface OrgDistribution {
  readonly orgId: string
  readonly orgName: string
  readonly serverCount: number
  readonly percentage: number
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
