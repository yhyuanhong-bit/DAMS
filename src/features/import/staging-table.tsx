import { useState, Fragment } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { InlineMapping } from './inline-mapping'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { exportToCSV, todayStamp } from '@/lib/export'

interface ExistingServerData {
  readonly sn: string
  readonly brand: string
  readonly model: string
  readonly status: string
  readonly mgmtIp: string | null
  readonly subGroup: string
  readonly businessGroup: string
}

interface StagingRowData {
  readonly id: string
  readonly assetId: string
  readonly type: string
  readonly location: string
  readonly sourceAlias: string
  readonly correctedAlias?: string
  readonly matchPercent?: number
  readonly status: 'ready' | 'auto-corrected' | 'action-required'
  readonly batchId?: string
  readonly suggestedMatch?: string | null
  readonly existingServer?: ExistingServerData | null
  readonly changedFields?: readonly string[]
}

interface StagingTableProps {
  readonly rows: readonly StagingRowData[]
  readonly batchId?: string
}

const STATUS_BORDER: Record<string, string> = {
  ready: 'border-l-2 border-primary-container/20',
  'auto-corrected': 'border-l-2 border-secondary/20',
  'action-required': 'border-l-2 border-error-container/50',
}

function ChangedFieldCell({ oldValue, newValue }: {
  readonly oldValue: string
  readonly newValue: string
}) {
  if (oldValue === newValue) {
    return <span>{newValue}</span>
  }
  return (
    <span className="inline-flex items-center gap-1">
      <span className="line-through text-outline/60 text-[10px]">{oldValue}</span>
      <span className="material-symbols-outlined text-[10px] text-primary-container">arrow_forward</span>
      <span className="text-primary font-medium">{newValue}</span>
    </span>
  )
}

export function StagingTable({ rows, batchId }: StagingTableProps) {
  const { t } = useTranslation('import')
  const queryClient = useQueryClient()
  const [editingRowId, setEditingRowId] = useState<string | null>(null)
  const [editStatus, setEditStatus] = useState<string>('ready')
  const [commitResult, setCommitResult] = useState<string | null>(null)
  const [inlineMappingRowId, setInlineMappingRowId] = useState<string | null>(null)

  const readyCount = rows.filter((r) => r.status === 'ready').length

  const commitMutation = useMutation({
    mutationFn: () =>
      api.post<{ success: boolean; committed?: number }>('/api/import/commit', { batchId: batchId ?? 'latest' }),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
      const count = (data as { committed?: number }).committed ?? readyCount
      setCommitResult(`Successfully committed ${count} records`)
      setTimeout(() => setCommitResult(null), 4000)
    },
  })

  const updateRowMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put<{ success: boolean }>(`/api/import/staging/${id}`, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
      setEditingRowId(null)
    },
  })

  return (
    <section className="animate-wipe-in-v" style={{ animationDelay: '0.2s' }}>
      <div className="flex justify-between items-end mb-4 px-2">
        <div>
          <h4 className="font-headline font-bold text-sm tracking-widest">{t('ingestionPreview')}</h4>
          <p className="text-[10px] text-outline">
            {t('manualOverrideRequired')}
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            type="button"
            onClick={() => {
              const csvRows = rows.map((r) => ({
                [t('exportColAssetId')]: r.assetId,
                Type: r.type,
                Location: r.location,
                [t('exportColSourceAlias')]: r.sourceAlias,
                Status: r.status,
                [t('exportColCorrectedValue')]: r.correctedAlias ?? '',
                [t('exportColMatchConfidence')]: r.matchPercent != null ? `${r.matchPercent}%` : '',
              }))
              exportToCSV(csvRows, `GIDC-Import-Log-${todayStamp()}`)
            }}
            className="text-[10px] font-headline border border-outline/30 px-3 py-1 hover:bg-surface-container-highest transition-colors"
          >
            {t('exportLogs')}
          </button>
          <button
            type="button"
            onClick={() => commitMutation.mutate()}
            disabled={commitMutation.isPending}
            className="text-[10px] font-headline bg-primary-container text-on-primary-container px-3 py-1 font-bold disabled:opacity-50"
          >
            {commitMutation.isPending ? 'Committing...' : t('commitAllValidated')}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-1">
          <thead className="bg-surface-container-highest">
            <tr>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                {t('assetId')}
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                {t('type')}
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                {t('location')}
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                {t('sourceAlias')}
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline">
                {t('status')}
              </th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-outline text-right">
                {t('actions')}
              </th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {rows.map((row) => (
              <Fragment key={row.id}>
                <tr
                  className={`bg-surface-container-low hover:bg-surface-container transition-colors ${STATUS_BORDER[row.status] ?? ''} group relative`}
                >
                  <td
                    className={`p-3 font-mono font-bold ${row.status === 'action-required' ? 'text-error' : ''}`}
                  >
                    {row.assetId}
                  </td>
                  <td className={`p-3 ${row.status === 'action-required' ? 'text-outline' : ''}`}>
                    {row.existingServer ? (
                      <div className="flex items-center gap-1.5">
                        <span>{row.type}</span>
                        <span className="bg-secondary/15 text-secondary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                          {t('update')}
                        </span>
                      </div>
                    ) : (
                      row.type
                    )}
                  </td>
                  <td className="p-3">
                    {row.existingServer && row.changedFields?.includes('location') ? (
                      <ChangedFieldCell
                        oldValue={row.existingServer.sn}
                        newValue={row.location}
                      />
                    ) : (
                      row.location
                    )}
                  </td>
                  <td className="p-3">
                    {row.status === 'auto-corrected' ? (
                      <>
                        <span className="text-secondary line-through mr-2">{row.sourceAlias}</span>
                        <span className="text-on-surface">{row.correctedAlias}</span>
                      </>
                    ) : row.existingServer && row.changedFields?.includes('brand') ? (
                      <ChangedFieldCell
                        oldValue={row.existingServer.brand}
                        newValue={row.sourceAlias}
                      />
                    ) : (
                      <span className={row.status === 'action-required' ? 'font-bold' : 'text-outline'}>
                        {row.sourceAlias}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {row.status === 'ready' && (
                      <span className="bg-primary-container/10 text-primary-container px-2 py-0.5 text-[10px] font-bold uppercase">
                        {row.existingServer ? t('update') : t('ready')}
                      </span>
                    )}
                    {row.status === 'auto-corrected' && (
                      <span className="bg-secondary/10 text-secondary px-2 py-0.5 text-[10px] font-bold uppercase">
                        {t('autoCorrected')}
                      </span>
                    )}
                    {row.status === 'action-required' && (
                      <span className="bg-error-container text-on-error-container px-2 py-0.5 text-[10px] font-bold uppercase">
                        {t('actionRequired')}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {row.status === 'ready' && editingRowId === row.id ? (
                      <div className="flex items-center justify-end gap-1">
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                          className="text-[10px] bg-surface-container border border-outline/30 px-1 py-0.5"
                        >
                          <option value="ready">{t('ready')}</option>
                          <option value="action_required">{t('actionRequired')}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => updateRowMutation.mutate({ id: row.id, status: editStatus })}
                          disabled={updateRowMutation.isPending}
                          className="material-symbols-outlined text-sm text-primary cursor-pointer"
                        >
                          check
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRowId(null)}
                          className="material-symbols-outlined text-sm text-outline cursor-pointer"
                        >
                          close
                        </button>
                      </div>
                    ) : row.status === 'ready' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRowId(row.id)
                          setEditStatus('ready')
                        }}
                      >
                        <span className="material-symbols-outlined text-sm cursor-pointer hover:text-primary">
                          edit
                        </span>
                      </button>
                    ) : null}
                    {row.status === 'auto-corrected' && (
                      <span className="material-symbols-outlined text-sm cursor-pointer hover:text-secondary">
                        undo
                      </span>
                    )}
                    {row.status === 'action-required' && (
                      <button
                        type="button"
                        onClick={() => setInlineMappingRowId(
                          inlineMappingRowId === row.id ? null : row.id,
                        )}
                        className="bg-error text-on-error px-2 py-1 text-[9px] font-bold uppercase"
                      >
                        {t('mapNow')}
                      </button>
                    )}
                  </td>
                </tr>
                {/* Inline mapping row */}
                {row.status === 'action-required' && inlineMappingRowId === row.id ? (
                  <InlineMapping
                    rowId={row.id}
                    unmatchedValue={row.sourceAlias}
                    suggestedMatch={row.suggestedMatch ?? null}
                    onClose={() => setInlineMappingRowId(null)}
                  />
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {commitResult ? (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-primary-container text-on-primary-container px-6 py-3 text-sm font-bold border border-primary/30 shadow-lg">
          {commitResult}
        </div>
      ) : null}
    </section>
  )
}
