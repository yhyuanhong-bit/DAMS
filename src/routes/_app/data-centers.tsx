import { createFileRoute } from '@tanstack/react-router'
import { DataCentersPage } from '@/features/data-centers/data-centers-page'

export const Route = createFileRoute('/_app/data-centers')({
  component: DataCentersPage,
})
