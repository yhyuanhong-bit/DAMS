import { createFileRoute } from '@tanstack/react-router'
import { AssetDetailPage } from '@/features/inventory/asset-detail-page'

export const Route = createFileRoute('/_app/inventory/$assetId')({
  component: AssetDetailPageWrapper,
})

function AssetDetailPageWrapper() {
  const { assetId } = Route.useParams()
  return <AssetDetailPage assetId={assetId} />
}
