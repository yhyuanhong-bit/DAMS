import { createFileRoute } from '@tanstack/react-router'
import { OrganizationsPage } from '@/features/organizations/org-page'

export const Route = createFileRoute('/_app/organizations')({
  component: OrganizationsPage,
})
