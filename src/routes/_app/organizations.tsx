import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/organizations')({
  component: OrganizationsPage,
})

function OrganizationsPage() {
  return (
    <div className="p-6">
      <h1 className="font-headline text-xl font-semibold text-[var(--color-primary)]">
        組織架構
      </h1>
      <div className="mt-8 flex items-center justify-center h-64 bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/10">
        <span className="text-sm text-[var(--color-outline)]">Organizations — Placeholder</span>
      </div>
    </div>
  )
}
