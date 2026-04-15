import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

interface PaginationBarProps {
  readonly currentPage: number
  readonly totalPages: number
  readonly totalItems: number
  readonly itemsShown: number
  readonly onPageChange: (page: number) => void
}

export function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  itemsShown,
  onPageChange,
}: PaginationBarProps) {
  const { t } = useTranslation('inventory')
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1)

  return (
    <div className="p-4 border-t border-[var(--color-outline-variant)]/10 flex justify-between items-center bg-[var(--color-surface-low)]">
      <div className="text-[10px] font-mono text-[var(--color-outline)]">
        {t('showingNodes', { shown: itemsShown, total: totalItems })}
      </div>
      <div className="flex gap-1">
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="w-8 h-8 flex items-center justify-center border border-[var(--color-outline-variant)]/30 text-[var(--color-outline)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all disabled:opacity-40"
        >
          <span className="material-symbols-outlined text-sm">chevron_left</span>
        </button>

        {pages.map((page) => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={cn(
              'w-8 h-8 flex items-center justify-center text-[10px] font-mono transition-all',
              page === currentPage
                ? 'bg-[var(--color-surface-highest)] text-[var(--color-primary)] border border-[var(--color-primary)]'
                : 'border border-[var(--color-outline-variant)]/30 text-[var(--color-outline)] hover:text-[var(--color-primary)]',
            )}
          >
            {String(page).padStart(2, '0')}
          </button>
        ))}

        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="w-8 h-8 flex items-center justify-center border border-[var(--color-outline-variant)]/30 text-[var(--color-outline)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all disabled:opacity-40"
        >
          <span className="material-symbols-outlined text-sm">chevron_right</span>
        </button>
      </div>
    </div>
  )
}
