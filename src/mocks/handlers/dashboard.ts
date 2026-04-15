import { http, HttpResponse } from 'msw'
import type { DashboardStats, RecentImport, OrgDistribution, AnomalyDataPoint } from '@/types'

const mockStats: DashboardStats = {
  totalServers: 12847,
  activeServers: 11293,
  totalDataCenters: 42,
  totalOrganizations: 18,
  serversByStatus: {
    active: 11293,
    inactive: 412,
    maintenance: 687,
    decommissioned: 234,
    staging: 156,
    pending: 65,
  },
  avgPue: 1.38,
  totalPowerMw: 284.5,
  uptime: 99.97,
}

const mockRecentImports: readonly RecentImport[] = [
  {
    id: 'imp-001',
    fileName: 'taipei-dc1-servers-2026Q1.xlsx',
    totalRows: 1250,
    successRows: 1243,
    errorRows: 7,
    importedBy: '王建國',
    importedAt: '2026-04-14T14:30:00Z',
    status: 'completed',
  },
  {
    id: 'imp-002',
    fileName: 'shanghai-dc3-inventory.xlsx',
    totalRows: 890,
    successRows: 890,
    errorRows: 0,
    importedBy: '李明華',
    importedAt: '2026-04-13T09:15:00Z',
    status: 'completed',
  },
  {
    id: 'imp-003',
    fileName: 'tokyo-dc2-audit.xlsx',
    totalRows: 2100,
    successRows: 0,
    errorRows: 0,
    importedBy: '佐藤健',
    importedAt: '2026-04-15T07:00:00Z',
    status: 'processing',
  },
]

const mockOrgDistribution: readonly OrgDistribution[] = [
  { orgId: 'org-001', orgName: '台灣總部', serverCount: 3842, percentage: 29.9 },
  { orgId: 'org-002', orgName: '上海分部', serverCount: 2671, percentage: 20.8 },
  { orgId: 'org-003', orgName: '東京分部', serverCount: 2103, percentage: 16.4 },
  { orgId: 'org-004', orgName: '新加坡分部', serverCount: 1856, percentage: 14.4 },
  { orgId: 'org-005', orgName: '歐洲分部', serverCount: 1432, percentage: 11.1 },
  { orgId: 'org-006', orgName: '北美分部', serverCount: 943, percentage: 7.3 },
]

const mockAnomalyData: readonly AnomalyDataPoint[] = Array.from({ length: 24 }, (_, i) => ({
  timestamp: `2026-04-15T${String(i).padStart(2, '0')}:00:00Z`,
  value: 85 + Math.random() * 10 + (i === 14 ? 25 : 0),
  isAnomaly: i === 14,
  label: i === 14 ? 'CPU spike detected' : undefined,
}))

export const dashboardHandlers = [
  http.get('/api/dashboard/stats', () => {
    return HttpResponse.json({ success: true, data: mockStats })
  }),

  http.get('/api/dashboard/recent-imports', () => {
    return HttpResponse.json({ success: true, data: mockRecentImports })
  }),

  http.get('/api/dashboard/org-distribution', () => {
    return HttpResponse.json({ success: true, data: mockOrgDistribution })
  }),

  http.get('/api/dashboard/anomaly', () => {
    return HttpResponse.json({ success: true, data: mockAnomalyData })
  }),
]
