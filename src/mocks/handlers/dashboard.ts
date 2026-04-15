import { http, HttpResponse } from 'msw'
import type { DashboardStats, RecentImport, OrgDistribution, AnomalyDataPoint } from '@/types'

const mockStats: DashboardStats = {
  totalServers: 12847,
  activeServers: 11293,
  totalDataCenters: 42,
  standbyServers: 412,
  downServers: 687,
  dataAccuracyPercent: 97.3,
  anomalousEvents: 14,
}

const mockRecentImports: readonly RecentImport[] = [
  {
    batchId: 'imp-001',
    totalRows: 1250,
    ready: 1200,
    autoCorrected: 43,
    actionRequired: 7,
    committed: 1243,
    createdAt: '2026-04-14T14:30:00Z',
  },
  {
    batchId: 'imp-002',
    totalRows: 890,
    ready: 880,
    autoCorrected: 10,
    actionRequired: 0,
    committed: 890,
    createdAt: '2026-04-13T09:15:00Z',
  },
  {
    batchId: 'imp-003',
    totalRows: 2100,
    ready: 0,
    autoCorrected: 0,
    actionRequired: 0,
    committed: 0,
    createdAt: '2026-04-15T07:00:00Z',
  },
]

const mockOrgDistribution: readonly OrgDistribution[] = [
  { orgCode: 'HQ', orgName: '台灣總部', serverCount: 3842 },
  { orgCode: 'SH', orgName: '上海分部', serverCount: 2671 },
  { orgCode: 'TK', orgName: '東京分部', serverCount: 2103 },
  { orgCode: 'SG', orgName: '新加坡分部', serverCount: 1856 },
  { orgCode: 'EU', orgName: '歐洲分部', serverCount: 1432 },
  { orgCode: 'NA', orgName: '北美分部', serverCount: 943 },
]

const mockAnomalyData: readonly AnomalyDataPoint[] = Array.from({ length: 24 }, (_, i) => ({
  timestamp: `2026-04-15T${String(i).padStart(2, '0')}:00:00Z`,
  count: Math.floor(85 + Math.random() * 10 + (i === 14 ? 25 : 0)),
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
