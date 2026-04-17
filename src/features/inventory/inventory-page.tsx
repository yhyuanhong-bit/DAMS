import { useState, useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearch, useNavigate } from '@tanstack/react-router'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { InventoryActions } from './inventory-actions'
import { InventoryFilters } from './inventory-filters'
import { InventoryTable } from './inventory-table'
import { PaginationBar } from './pagination-bar'
import { TelemetrySummary } from './telemetry-summary'
import { BulkActionBar } from './bulk-action-bar'
import type { Server, PaginatedResponse } from '@/types'

interface InventorySearch {
  readonly page?: number
  readonly status?: string
  readonly org?: string
  readonly dc?: string
  readonly search?: string
  readonly sort?: string
  readonly order?: 'asc' | 'desc'
  readonly stale?: string
}

export function InventoryPage() {
  const search = useSearch({ from: '/_app/inventory/' })
  const navigate = useNavigate()
  const [selectedSNs, setSelectedSNs] = useState<Set<string>>(new Set())

  const page = search.page ?? 1
  const status = search.status ?? null
  const org = search.org ?? null
  const dc = search.dc ?? null
  const searchTerm = search.search ?? null
  const sort = search.sort ?? null
  const order = search.order ?? null
  const stale = search.stale ?? null

  const updateSearch = (updates: Partial<InventorySearch>) => {
    void navigate({
      to: '/inventory',
      search: {
        ...search,
        ...updates,
        page: updates.page ?? 1,
      },
    })
  }

  const { data } = useQuery({
    queryKey: qk.servers.list({ page, status, org, dc, searchTerm, sort, order, stale }),
    queryFn: () => {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('pageSize', '10')
      if (status) params.set('status', status)
      if (org) params.set('org', org)
      if (dc) params.set('dc', dc)
      if (searchTerm) params.set('search', searchTerm)
      if (sort) params.set('sort', sort)
      if (order) params.set('order', order)
      if (stale) params.set('stale', stale)
      return api.get<{ success: boolean } & PaginatedResponse<Server>>(`/api/servers?${params.toString()}`)
    },
  })

  const servers = useMemo<readonly Server[]>(() => data?.data ?? [], [data?.data])
  const meta = data?.meta ?? { total: 0, page: 1, limit: 10, totalPages: 1 }

  const handleToggleSelect = useCallback((sn: string) => {
    setSelectedSNs((prev) => {
      const next = new Set(prev)
      if (next.has(sn)) {
        next.delete(sn)
      } else {
        next.add(sn)
      }
      return next
    })
  }, [])

  const handleToggleSelectAll = useCallback(() => {
    setSelectedSNs((prev) => {
      const allOnPage = servers.every((s) => prev.has(s.sn))
      if (allOnPage) {
        // Deselect all on current page
        const next = new Set(prev)
        for (const s of servers) {
          next.delete(s.sn)
        }
        return next
      }
      // Select all on current page
      const next = new Set(prev)
      for (const s of servers) {
        next.add(s.sn)
      }
      return next
    })
  }, [servers])

  const handleClearSelection = useCallback(() => {
    setSelectedSNs(new Set())
  }, [])

  return (
    <div className="p-8 space-y-8">
      <InventoryActions totalNodes={meta.total} />

      <div className="grid grid-cols-12 gap-8">
        <InventoryFilters
          selectedOrg={org}
          selectedStatus={status}
          selectedDc={dc}
          stale={stale === 'true'}
          onOrgChange={(v) => updateSearch({ org: v ?? undefined })}
          onStatusChange={(v) => updateSearch({ status: v ?? undefined })}
          onDcChange={(v) => updateSearch({ dc: v ?? undefined })}
          onStaleChange={(v) => updateSearch({ stale: v ? 'true' : undefined })}
          onClear={() => updateSearch({ org: undefined, status: undefined, dc: undefined, stale: undefined })}
        />

        <div className="col-span-9 space-y-0">
          {selectedSNs.size > 0 ? (
            <BulkActionBar selectedSNs={selectedSNs} onClear={handleClearSelection} />
          ) : null}
          <InventoryTable
            servers={servers}
            sort={sort}
            order={order}
            onSortChange={(col) => {
              if (sort === col) {
                if (order === 'asc') {
                  updateSearch({ sort: col, order: 'desc', page: 1 })
                } else {
                  updateSearch({ sort: undefined, order: undefined, page: 1 })
                }
              } else {
                updateSearch({ sort: col, order: 'asc', page: 1 })
              }
            }}
            selectedSNs={selectedSNs}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
          />
          <PaginationBar
            currentPage={meta.page}
            totalPages={meta.totalPages}
            totalItems={meta.total}
            itemsShown={servers.length}
            onPageChange={(p) => updateSearch({ page: p })}
          />
        </div>
      </div>

      <TelemetrySummary />
    </div>
  )
}
