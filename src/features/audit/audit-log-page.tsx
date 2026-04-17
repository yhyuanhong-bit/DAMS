import { useState, useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { exportToCSV, todayStamp } from '@/lib/export'
import type { AuditLog, PaginatedResponse } from '@/types'

const ACTION_ICONS: Record<string, string> = {
  create: 'add_circle',
  update: 'edit',
  delete: 'delete',
  login: 'login',
  approve: 'check_circle',
  reject: 'cancel',
  import: 'upload_file',
  commit: 'published_with_changes',
  touch: 'touch_app',
  bulk_transfer: 'swap_horiz',
}

const ACTION_COLORS: Record<string, string> = {
  create: 'text-[var(--color-primary)]',
  update: 'text-[var(--color-secondary)]',
  delete: 'text-[var(--color-error)]',
  login: 'text-[var(--color-on-surface-variant)]',
  approve: 'text-[var(--color-primary)]',
  reject: 'text-[var(--color-error)]',
  import: 'text-[var(--color-secondary)]',
  commit: 'text-[var(--color-primary)]',
  touch: 'text-[var(--color-on-surface-variant)]',
  bulk_transfer: 'text-[var(--color-secondary)]',
}

function useEntityOptions() {
  const { t } = useTranslation('audit')
  return [
    { value: '', label: t('allEntities') },
    { value: 'server', label: t('entityServer') },
    { value: 'staging', label: t('entityImport') },
    { value: 'dictionary', label: t('entityDictionary') },
    { value: 'alias_request', label: t('entityAliasRequest') },
    { value: 'datacenter', label: t('entityDataCenter') },
    { value: 'organization', label: t('entityOrganization') },
    { value: 'user', label: t('entityUser') },
  ]
}

function useActionOptions() {
  const { t } = useTranslation('audit')
  return [
    { value: '', label: t('allActions') },
    { value: 'create', label: t('actionCreate') },
    { value: 'update', label: t('actionUpdate') },
    { value: 'delete', label: t('actionDelete') },
    { value: 'approve', label: t('actionApprove') },
    { value: 'reject', label: t('actionReject') },
    { value: 'import', label: t('actionImport') },
    { value: 'commit', label: t('actionCommit') },
    { value: 'login', label: t('actionLogin') },
  ]
}

function buildEntityUrl(entity: string, entityId: string | null): string | null {
  if (!entityId) return null
  switch (entity) {
    case 'server':
      return `/inventory/${entityId}`
    case 'datacenter':
      return '/data-centers'
    case 'organization':
      return '/organizations'
    case 'dictionary':
    case 'alias_request':
      return '/dictionary'
    default:
      return null
  }
}

function formatTimestamp(ts: string): string {
  const d = new Date(ts)
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function AuditLogPage() {
  const { t } = useTranslation('audit')
  const navigate = useNavigate()
  const ENTITY_OPTIONS = useEntityOptions()
  const ACTION_OPTIONS = useActionOptions()
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')
  const [entityFilter, setEntityFilter] = useState('')
  const [actorFilter, setActorFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null)
  const pageSize = 25

  const queryParams = new URLSearchParams()
  queryParams.set('page', String(page))
  queryParams.set('pageSize', String(pageSize))
  if (actionFilter) queryParams.set('action', actionFilter)
  if (entityFilter) queryParams.set('entity', entityFilter)
  if (actorFilter) queryParams.set('actor', actorFilter)
  if (dateFrom) queryParams.set('dateFrom', dateFrom)
  if (dateTo) queryParams.set('dateTo', dateTo)

  const { data, isLoading } = useQuery({
    queryKey: qk.auditLog.list({ page, actionFilter, entityFilter, actorFilter, dateFrom, dateTo }),
    queryFn: () =>
      api.get<{ success: boolean; data: readonly AuditLog[]; meta: PaginatedResponse<AuditLog>['meta'] }>(
        `/api/audit-log?${queryParams.toString()}`,
      ),
  })

  const logs = useMemo<readonly AuditLog[]>(() => data?.data ?? [], [data?.data])
  const meta = data?.meta ?? { total: 0, page: 1, limit: pageSize, totalPages: 0 }

  const handleExport = useCallback(() => {
    const csvRows = logs.map((log) => ({
      Timestamp: formatTimestamp(log.createdAt),
      Action: log.action,
      Entity: log.entity,
      [t('entityId')]: log.entityId ?? '',
      Actor: log.actor,
      Detail: log.detail ?? '',
    }))
    exportToCSV(csvRows, `GIDC-AuditLog-${todayStamp()}`)
  }, [logs, t])

  const handleEntityClick = (entity: string, entityId: string | null) => {
    const url = buildEntityUrl(entity, entityId)
    if (url) {
      void navigate({ to: url })
    }
  }

  return (
    <div className="p-8 space-y-6 animate-wipe-in-v">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tighter text-[var(--color-primary)]">
            {t('auditLog')}
          </h2>
          <p className="text-[var(--color-outline)] text-sm mt-1 font-body">
            {t('auditLogDescription')}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-1.5 text-[10px] font-headline border border-[var(--color-outline-variant)]/30 px-3 py-1.5 hover:bg-[var(--color-surface-container-highest)] transition-colors text-[var(--color-on-surface-variant)]"
        >
          <span className="material-symbols-outlined text-[14px]">download</span>
          {t('exportCsv')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)]/10">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-widest">
            {t('actionType')}
          </label>
          <select
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1) }}
            className="text-xs bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-2 py-1.5 text-[var(--color-on-surface)] focus:outline-none"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-widest">
            {t('entityType')}
          </label>
          <select
            value={entityFilter}
            onChange={(e) => { setEntityFilter(e.target.value); setPage(1) }}
            className="text-xs bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-2 py-1.5 text-[var(--color-on-surface)] focus:outline-none"
          >
            {ENTITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-widest">
            {t('actor')}
          </label>
          <input
            type="text"
            value={actorFilter}
            onChange={(e) => { setActorFilter(e.target.value); setPage(1) }}
            placeholder={t('searchActor')}
            className="text-xs bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-2 py-1.5 w-40 text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-widest">
            {t('dateFrom')}
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
            className="text-xs bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-2 py-1.5 text-[var(--color-on-surface)] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold text-[var(--color-outline)] uppercase tracking-widest">
            {t('dateTo')}
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
            className="text-xs bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)] px-2 py-1.5 text-[var(--color-on-surface)] focus:outline-none"
          />
        </div>

        {(actionFilter || entityFilter || actorFilter || dateFrom || dateTo) ? (
          <button
            type="button"
            onClick={() => {
              setActionFilter('')
              setEntityFilter('')
              setActorFilter('')
              setDateFrom('')
              setDateTo('')
              setPage(1)
            }}
            className="text-[10px] text-[var(--color-error)] hover:text-[var(--color-on-surface)] transition-colors uppercase tracking-widest font-bold px-2 py-1.5"
          >
            {t('clearFilters')}
          </button>
        ) : null}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-1">
          <thead className="bg-[var(--color-surface-container-highest)]">
            <tr>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)]">{t('timestamp')}</th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)]">{t('action')}</th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)]">{t('entityType')}</th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)]">{t('entityId')}</th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)]">{t('actor')}</th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)]">{t('detail')}</th>
              <th className="p-3 text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)] w-8" />
            </tr>
          </thead>
          <tbody className="text-xs">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-[var(--color-outline)]">
                  {t('loading')}
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-[var(--color-outline)]">
                  {t('noAuditEntries')}
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <>
                  <tr
                    key={log.id}
                    className="bg-[var(--color-surface-container-low)] hover:bg-[var(--color-surface-container)] transition-colors cursor-pointer"
                    onClick={() => setExpandedRowId(expandedRowId === log.id ? null : log.id)}
                  >
                    <td className="p-3 font-mono text-[11px] text-[var(--color-on-surface-variant)]">
                      {formatTimestamp(log.createdAt)}
                    </td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`material-symbols-outlined text-[14px] ${ACTION_COLORS[log.action] ?? 'text-[var(--color-outline)]'}`}>
                          {ACTION_ICONS[log.action] ?? 'info'}
                        </span>
                        <span className="uppercase font-bold tracking-wider text-[10px]">{log.action}</span>
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="bg-[var(--color-surface-highest)]/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-on-surface-variant)]">
                        {log.entity}
                      </span>
                    </td>
                    <td className="p-3">
                      {log.entityId ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEntityClick(log.entity, log.entityId)
                          }}
                          className="font-mono text-[var(--color-primary)] hover:underline"
                        >
                          {log.entityId.length > 16 ? `${log.entityId.slice(0, 16)}...` : log.entityId}
                        </button>
                      ) : (
                        <span className="text-[var(--color-outline)]">-</span>
                      )}
                    </td>
                    <td className="p-3 font-medium text-[var(--color-on-surface-variant)]">{log.actor}</td>
                    <td className="p-3 text-[var(--color-on-surface-variant)] max-w-xs truncate">
                      {log.detail ?? '-'}
                    </td>
                    <td className="p-3">
                      <span className={`material-symbols-outlined text-[14px] text-[var(--color-outline)] transition-transform ${expandedRowId === log.id ? 'rotate-180' : ''}`}>
                        expand_more
                      </span>
                    </td>
                  </tr>
                  {expandedRowId === log.id ? (
                    <tr key={`${log.id}-detail`}>
                      <td colSpan={7} className="px-6 py-3 bg-[var(--color-surface-container)]/50">
                        <div className="text-[10px] font-headline uppercase tracking-widest text-[var(--color-outline)] mb-1">
                          {t('metadata')}
                        </div>
                        <pre className="text-[11px] font-mono text-[var(--color-on-surface-variant)] bg-[var(--color-surface-lowest)] p-3 overflow-x-auto max-h-48 border border-[var(--color-outline-variant)]/10">
                          {log.metadata ? JSON.stringify(log.metadata, null, 2) : t('noMetadata')}
                        </pre>
                      </td>
                    </tr>
                  ) : null}
                </>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between px-2">
          <span className="text-[11px] text-[var(--color-outline)]">
            {t('showingEntries', { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, meta.total), total: meta.total })}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2 py-1 text-[var(--color-outline)] hover:text-[var(--color-on-surface)] disabled:opacity-30 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">chevron_left</span>
            </button>
            <span className="text-xs font-mono text-[var(--color-on-surface-variant)]">
              {page} / {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              className="px-2 py-1 text-[var(--color-outline)] hover:text-[var(--color-on-surface)] disabled:opacity-30 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
