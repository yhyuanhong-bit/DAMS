import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/import')({
  component: ImportPage,
})

function ImportPage() {
  return (
    <div className="p-6">
      <h1 className="font-headline text-xl font-semibold text-[var(--color-primary)]">
        資料匯入
      </h1>
      <div className="mt-8 flex items-center justify-center h-64 bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/10">
        <span className="text-sm text-[var(--color-outline)]">Import — Placeholder</span>
      </div>
    </div>
  )
}
