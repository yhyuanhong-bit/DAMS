import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { RecentImport } from '@/types'

interface RecentImportsTableProps {
  readonly imports: readonly RecentImport[]
}

function getBatchStatus(imp: RecentImport): 'completed' | 'processing' | 'failed' {
  if (imp.actionRequired > 0) return 'failed'
  if (imp.committed >= imp.totalRows) return 'completed'
  return 'processing'
}

function getStatusVariant(status: 'completed' | 'processing' | 'failed'): 'operational' | 'warning' | 'critical' {
  switch (status) {
    case 'completed':
      return 'operational'
    case 'processing':
      return 'warning'
    case 'failed':
      return 'critical'
  }
}

export function RecentImportsTable({ imports }: RecentImportsTableProps) {
  const { t } = useTranslation('dashboard')

  function getStatusLabel(status: 'completed' | 'processing' | 'failed'): string {
    switch (status) {
      case 'completed':
        return t('validated')
      case 'processing':
        return t('processing')
      case 'failed':
        return t('conflictDetected')
    }
  }

  return (
    <div className="bg-[var(--color-surface-low)] overflow-hidden">
      <div className="p-6 flex justify-between items-center bg-[var(--color-surface-highest)]/30">
        <h3 className="text-sm font-headline font-bold text-[var(--color-on-surface)] uppercase tracking-wider">
          {t('recentImportsRegistry')}
        </h3>
        <Link to="/import" className="text-[10px] text-[var(--color-primary)] font-bold uppercase tracking-widest flex items-center gap-1 hover:underline">
          {t('viewFullLedger')}
          <span className="material-symbols-outlined text-[14px]">open_in_new</span>
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-1">
          <thead className="bg-[var(--color-surface-highest)] text-[10px] font-headline uppercase text-[var(--color-outline)]">
            <tr>
              <th className="px-6 py-3 font-medium">{t('batchId')}</th>
              <th className="px-6 py-3 font-medium">{t('originNode')}</th>
              <th className="px-6 py-3 font-medium">{t('assetCount')}</th>
              <th className="px-6 py-3 font-medium">{t('status')}</th>
              <th className="px-6 py-3 font-medium text-right">{t('timestamp')}</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {imports.map((imp) => {
              const status = getBatchStatus(imp)
              return (
                <tr
                  key={imp.batchId}
                  className="bg-[var(--color-surface)] group hover:bg-[var(--color-surface-high)] transition-colors"
                >
                  <td className="px-6 py-4 font-mono text-[var(--color-primary)]">
                    #{imp.batchId}
                  </td>
                  <td className="px-6 py-4 text-[var(--color-on-surface)]">
                    {imp.ready} ready / {imp.autoCorrected} corrected / {imp.actionRequired} action
                  </td>
                  <td className="px-6 py-4">{imp.totalRows.toLocaleString()} {t('units')}</td>
                  <td className="px-6 py-4">
                    <Badge variant={getStatusVariant(status)}>
                      {getStatusLabel(status)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-right text-[var(--color-outline)]">
                    {new Date(imp.createdAt).toISOString().slice(0, 19).replace('T', ' ')}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
