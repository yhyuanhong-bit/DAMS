import { http, HttpResponse } from 'msw'
import serversData from '../data/servers.json'
import type { LifecycleEvent } from '@/types'

interface ServerRecord {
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
  readonly status: string
  readonly orgId: string
  readonly orgName: string
  readonly purchaseDate: string
  readonly warrantyExpiry: string
  readonly lastAudit?: string
  readonly tags: readonly string[]
  readonly createdAt: string
  readonly updatedAt: string
  readonly sanitized: boolean
}

const servers = serversData as readonly ServerRecord[]

const mockLifecycleEvents: readonly LifecycleEvent[] = [
  {
    id: 'evt-001',
    serverId: 'srv-001',
    type: 'maintenance',
    description: 'Health Check Passed — Automated System Audit #99120. All subsystems nominal.',
    performedBy: 'SYSTEM_DAEMON',
    performedAt: '2026-04-15T14:22:00Z',
  },
  {
    id: 'evt-002',
    serverId: 'srv-001',
    type: 'maintenance',
    description: 'Firmware Patch V4.2.1-GOLD — Manual override applied. Security vulnerability CVE-2023-X patched.',
    performedBy: 'Marcus_Vane (L3_TECH)',
    performedAt: '2023-11-22T09:15:00Z',
  },
  {
    id: 'evt-003',
    serverId: 'srv-001',
    type: 'maintenance',
    description: 'Memory Module Replace — DIMM-B4 reported parity errors. Swapped with 64GB Spares-Stock #A91.',
    performedBy: 'Sarah_K (L1_OPS)',
    performedAt: '2023-10-10T18:44:00Z',
  },
  {
    id: 'evt-004',
    serverId: 'srv-001',
    type: 'procurement',
    description: 'Asset Ingest & Provisioning — Original commissioning at Northern Data Facility. Cluster node 04 activation.',
    performedBy: 'AUTOMATED_INGEST',
    performedAt: '2023-01-05T08:00:00Z',
  },
]

export const serverHandlers = [
  http.get('/api/servers', ({ request }) => {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') ?? '1', 10)
    const limit = parseInt(url.searchParams.get('limit') ?? '10', 10)
    const status = url.searchParams.get('status')
    const org = url.searchParams.get('org')
    const dc = url.searchParams.get('dc')

    let filtered = [...servers]

    if (status) {
      filtered = filtered.filter((s) => s.status === status)
    }
    if (org) {
      filtered = filtered.filter((s) => s.orgName === org)
    }
    if (dc) {
      filtered = filtered.filter((s) => s.dataCenterName === dc)
    }

    const total = filtered.length
    const totalPages = Math.ceil(total / limit)
    const start = (page - 1) * limit
    const data = filtered.slice(start, start + limit)

    return HttpResponse.json({
      success: true,
      data,
      meta: { total, page, limit, totalPages },
    })
  }),

  http.get('/api/servers/:id', ({ params }) => {
    const server = servers.find((s) => s.id === params.id || s.serialNumber === params.id)
    if (!server) {
      return HttpResponse.json({ success: false, error: 'Server not found' }, { status: 404 })
    }
    return HttpResponse.json({ success: true, data: server })
  }),

  http.get('/api/servers/:id/lifecycle', ({ params }) => {
    const server = servers.find((s) => s.id === params.id || s.serialNumber === params.id)
    if (!server) {
      return HttpResponse.json({ success: false, error: 'Server not found' }, { status: 404 })
    }
    const events = mockLifecycleEvents.map((evt) => ({
      ...evt,
      serverId: server.id,
    }))
    return HttpResponse.json({ success: true, data: events })
  }),
]
