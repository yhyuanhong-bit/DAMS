import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/dictionary')({
  component: DictionaryPage,
})

function DictionaryPage() {
  return (
    <div className="p-6">
      <h1 className="font-headline text-xl font-semibold text-[var(--color-primary)]">
        資料字典
      </h1>
      <div className="mt-8 flex items-center justify-center h-64 bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/10">
        <span className="text-sm text-[var(--color-outline)]">Dictionary — Placeholder</span>
      </div>
    </div>
  )
}
