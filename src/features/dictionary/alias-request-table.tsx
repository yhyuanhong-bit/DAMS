import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DictFormDialog } from './dict-form-dialog'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { exportToCSV, todayStamp } from '@/lib/export'
import { useAuthStore } from '@/stores/auth-store'
import { hasPermission } from '@/lib/permissions'
import type { AuditLog, DictEntry } from '@/types'

interface AliasRequest {
  readonly id: string
  readonly proposedAlias: string
  readonly region: string
  readonly requestor: string
  readonly targetStandard: string
  readonly confidence: number
  readonly lowConfidence?: boolean
}

interface AliasRequestTableProps {
  readonly requests: readonly AliasRequest[]
}

export function AliasRequestTable({ requests }: AliasRequestTableProps) {
  const { t } = useTranslation('dictionary')
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const role = (user?.role ?? 'guest_viewer')
  const canApprove = hasPermission(role, 'canApproveAliases')
  const [isExportingLog, setIsExportingLog] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const allSelected = requests.length > 0 && selectedIds.size === requests.length
  const someSelected = selectedIds.size > 0 && selectedIds.size < requests.length

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(requests.map((r) => r.id)))
    }
  }

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  async function handleExportLog() {
    setIsExportingLog(true)
    try {
      const res = await api.get<{ success: boolean; data: readonly AuditLog[] }>('/api/dictionary/audit-log')
      const logs = res.data ?? []
      const rows = logs.map((log) => ({
        Timestamp: log.createdAt,
        Action: log.action,
        Entity: log.entity,
        Actor: log.actor,
        Detail: log.detail ?? '',
      }))
      exportToCSV(rows, `GIDC-Dictionary-AuditLog-${todayStamp()}`)
    } finally {
      setIsExportingLog(false)
    }
  }

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      api.put<{ success: boolean }>(`/api/dictionary/requests/${id}`, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
    },
  })

  const bulkApproveMutation = useMutation({
    mutationFn: () => {
      const targets = selectedIds.size > 0
        ? requests.filter((r) => selectedIds.has(r.id))
        : requests.filter((r) => r.confidence >= 90)
      return Promise.all(
        targets.map((r) =>
          api.put<{ success: boolean }>(`/api/dictionary/requests/${r.id}`, { status: 'approved' }),
        ),
      )
    },
    onSuccess: () => {
      setSelectedIds(new Set())
      void queryClient.invalidateQueries({ queryKey: qk.dictionary.all })
    },
  })

  return (
    <div className="lg:w-2/3 flex flex-col gap-6">
      <div className="flex justify-between items-center bg-surface-container py-3 px-4">
        <h3 className="font-headline text-sm font-bold tracking-widest uppercase flex items-center gap-2">
          <span className="material-symbols-outlined text-xs">move_to_inbox</span>
          {t('newAliasRequests')}
        </h3>
        <div className="flex gap-2 items-center">
          {selectedIds.size > 0 && (
            <span className="bg-primary/20 text-primary text-[10px] font-bold px-2 py-0.5 font-mono">
              {selectedIds.size} selected
            </span>
          )}
          {canApprove ? (
            <button
              type="button"
              onClick={() => bulkApproveMutation.mutate()}
              disabled={bulkApproveMutation.isPending}
              className="bg-primary text-on-primary px-4 py-1 text-[10px] font-bold uppercase hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {bulkApproveMutation.isPending
                ? 'Approving...'
                : selectedIds.size > 0
                  ? `Approve ${selectedIds.size} Selected`
                  : t('approveHighConfidence')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => { void handleExportLog() }}
            disabled={isExportingLog}
            className="border border-outline px-4 py-1 text-[10px] font-bold uppercase hover:bg-surface-container-highest transition-colors disabled:opacity-50"
          >
            {isExportingLog ? 'Exporting...' : t('exportLog')}
          </button>
        </div>
      </div>
      <div className="space-y-1">
        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-surface-container-highest text-outline font-label text-[10px] uppercase tracking-widest">
          <div className="col-span-1 flex items-center">
            <input
              type="checkbox"
              className="bg-transparent border-outline cursor-pointer"
              checked={allSelected}
              ref={(el) => { if (el) el.indeterminate = someSelected }}
              onChange={toggleAll}
            />
          </div>
          <div className="col-span-4">{t('proposedAlias')}</div>
          <div className="col-span-3">{t('targetStandard')}</div>
          <div className="col-span-2 text-center">{t('confidence')}</div>
          <div className="col-span-2 text-right">{t('actions')}</div>
        </div>
        {requests.map((req) => {
          const isLow = req.confidence < 70
          const confBg = isLow ? 'bg-on-secondary-container/20' : 'bg-on-primary-container/20'
          const confText = isLow ? 'text-secondary' : 'text-primary'
          const targetText = isLow ? 'text-secondary italic' : 'text-primary'
          const borderClass = isLow ? 'border-l-2 border-secondary' : ''

          // Build a DictEntry-like object for the edit dialog
          const editEntry: DictEntry = {
            id: req.id,
            category: 'Brand',
            standardVal: req.targetStandard,
            aliasVals: [req.proposedAlias],
            autoMap: true,
            createdAt: '',
            updatedAt: '',
          }

          return (
            <div
              key={req.id}
              className={`grid grid-cols-12 gap-4 px-6 py-4 bg-surface-container-low hover:bg-surface-container transition-colors items-center group ${borderClass}`}
            >
              <div className="col-span-1">
                <input
                  type="checkbox"
                  className="bg-transparent border-outline cursor-pointer"
                  checked={selectedIds.has(req.id)}
                  onChange={() => toggleOne(req.id)}
                />
              </div>
              <div className="col-span-4 flex flex-col">
                <span className="text-sm font-medium text-on-surface">{req.proposedAlias}</span>
                <span className="text-[10px] text-outline font-mono uppercase tracking-tighter">
                  {t('region')}: {req.region} / {t('requestor')}: {req.requestor}
                </span>
              </div>
              <div className="col-span-3">
                <span className={`text-sm font-medium tracking-tight ${targetText}`}>
                  {req.targetStandard}
                </span>
              </div>
              <div className="col-span-2 flex justify-center">
                <div
                  className={`px-3 py-1 ${confBg} ${confText} text-[10px] font-bold font-mono`}
                >
                  {req.confidence}%
                </div>
              </div>
              <div className="col-span-2 flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                {canApprove ? (
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate({ id: req.id, status: 'approved' })}
                    disabled={reviewMutation.isPending}
                    title={t('approveTooltip')}
                  >
                    <span className="material-symbols-outlined text-primary cursor-pointer text-lg hover:scale-110 transition-transform">
                      check_circle
                    </span>
                  </button>
                ) : null}
                {canApprove ? (
                  <DictFormDialog
                    mode="edit"
                    entry={editEntry}
                    trigger={
                      <button type="button" title={t('editTooltip')}>
                        <span className="material-symbols-outlined text-secondary cursor-pointer text-lg hover:scale-110 transition-transform">
                          edit_square
                        </span>
                      </button>
                    }
                  />
                ) : null}
                {canApprove ? (
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate({ id: req.id, status: 'rejected' })}
                    disabled={reviewMutation.isPending}
                    title={t('rejectTooltip')}
                  >
                    <span className="material-symbols-outlined text-outline cursor-pointer text-lg hover:scale-110 transition-transform">
                      cancel
                    </span>
                  </button>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
