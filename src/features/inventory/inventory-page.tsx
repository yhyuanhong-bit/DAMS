import { useQuery } from '@tanstack/react-query'
import { useSearch, useNavigate } from '@tanstack/react-router'
import { api } from '@/lib/api'
import { InventoryActions } from './inventory-actions'
import { InventoryFilters } from './inventory-filters'
import { InventoryTable } from './inventory-table'
import { PaginationBar } from './pagination-bar'
import { TelemetrySummary } from './telemetry-summary'
import type { Server, PaginatedResponse } from '@/types'

interface InventorySearch {
  readonly page?: number
  readonly status?: string
  readonly org?: string
  readonly dc?: string
  readonly search?: string
  readonly sort?: string
  readonly order?: 'asc' | 'desc'
}

export function InventoryPage() {
  const search = useSearch({ from: '/_app/inventory/' }) as InventorySearch
  const navigate = useNavigate()

  const page = search.page ?? 1
  const status = search.status ?? null
  const org = search.org ?? null
  const dc = search.dc ?? null
  const searchTerm = search.search ?? null
  const sort = search.sort ?? null
  const order = search.order ?? null

  const updateSearch = (updates: Partial<InventorySearch>) => {
    navigate({
      to: '/inventory',
      search: {
        ...search,
        ...updates,
        page: updates.page ?? 1,
      },
    })
  }

  const { data } = useQuery({
    queryKey: ['servers', page, status, org, dc, searchTerm, sort, order],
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
      return api.get<{ success: boolean } & PaginatedResponse<Server>>(`/api/servers?${params.toString()}`)
    },
  })

  const servers = (data?.data ?? []) as readonly Server[]
  const meta = data?.meta ?? { total: 0, page: 1, limit: 10, totalPages: 1 }

  return (
    <div className="p-8 space-y-8">
      <InventoryActions totalNodes={meta.total} />

      <div className="grid grid-cols-12 gap-8">
        <InventoryFilters
          selectedOrg={org}
          selectedStatus={status}
          selectedDc={dc}
          onOrgChange={(v) => updateSearch({ org: v ?? undefined })}
          onStatusChange={(v) => updateSearch({ status: v ?? undefined })}
          onDcChange={(v) => updateSearch({ dc: v ?? undefined })}
          onClear={() => updateSearch({ org: undefined, status: undefined, dc: undefined })}
        />

        <div className="col-span-9">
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
