import { createFileRoute } from '@tanstack/react-router'
import { InventoryPage } from '@/features/inventory/inventory-page'

interface InventorySearchParams {
  page?: number
  status?: string
  org?: string
  dc?: string
}

export const Route = createFileRoute('/_app/inventory/')({
  validateSearch: (search: Record<string, unknown>): InventorySearchParams => ({
    page: Number(search.page) || undefined,
    status: (search.status as string) || undefined,
    org: (search.org as string) || undefined,
    dc: (search.dc as string) || undefined,
  }),
  component: InventoryPage,
})
