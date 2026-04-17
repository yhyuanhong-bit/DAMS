import { useState, useRef, useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { useNotificationStore } from '@/stores/notification-store'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import type { OrgNode } from '@/types'

interface BulkActionBarProps {
  readonly selectedSNs: ReadonlySet<string>
  readonly onClear: () => void
}

function flattenOrgs(nodes: readonly OrgNode[]): readonly { code: string; name: string }[] {
  const result: { code: string; name: string }[] = []
  for (const node of nodes) {
    result.push({ code: node.code, name: node.name })
    if (node.children) {
      result.push(...flattenOrgs(node.children))
    }
  }
  return result
}

export function BulkActionBar({ selectedSNs, onClear }: BulkActionBarProps) {
  const { t } = useTranslation('inventory')
  const { t: tCommon } = useTranslation('common')

  const statusOptions = useMemo(() => [
    { value: 'active', label: t('active') },
    { value: 'standby', label: t('standby') },
    { value: 'down', label: t('down') },
    { value: 'staging', label: t('staging') },
  ], [t])

  const queryClient = useQueryClient()
  const addNotification = useNotificationStore((s) => s.addNotification)
  const [statusOpen, setStatusOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [decommissionOpen, setDecommissionOpen] = useState(false)
  const statusRef = useRef<HTMLDivElement>(null)
  const transferRef = useRef<HTMLDivElement>(null)

  const count = selectedSNs.size
  const snsArray = Array.from(selectedSNs)

  const { data: orgData } = useQuery({
    queryKey: qk.organizations.list(),
    queryFn: () => api.get<{ success: boolean; data: readonly OrgNode[] }>('/api/organizations'),
  })

  const organizations = orgData?.data ? flattenOrgs(orgData.data).filter((o) => o.code !== 'TITAN') : []

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusOpen(false)
      }
      if (transferRef.current && !transferRef.current.contains(e.target as Node)) {
        setTransferOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const bulkStatusMutation = useMutation({
    mutationFn: (status: string) =>
      api.put<{ success: boolean; data: { updated: number } }>('/api/servers/bulk-status', { sns: snsArray, status }),
    onSuccess: (res, status) => {
      void queryClient.invalidateQueries({ queryKey: qk.servers.all })
      addNotification({
        id: `bulk-status-${Date.now()}`,
        title: t('bulkStatusSuccess'),
        message: `${res.data.updated} ${t('bulkServersUpdated')} → ${status}`,
        type: 'success',
        read: false,
        createdAt: new Date().toISOString(),
      })
      onClear()
      setStatusOpen(false)
    },
    onError: (err: Error) => {
      addNotification({
        id: `bulk-status-err-${Date.now()}`,
        title: t('bulkError'),
        message: err.message,
        type: 'error',
        read: false,
        createdAt: new Date().toISOString(),
      })
    },
  })

  const bulkTransferMutation = useMutation({
    mutationFn: (toOrgCode: string) =>
      api.put<{ success: boolean; data: { transferred: number } }>('/api/servers/bulk-transfer', { sns: snsArray, toOrgCode }),
    onSuccess: (res, toOrgCode) => {
      void queryClient.invalidateQueries({ queryKey: qk.servers.all })
      addNotification({
        id: `bulk-transfer-${Date.now()}`,
        title: t('bulkTransferSuccess'),
        message: `${res.data.transferred} ${t('bulkServersTransferred')} → ${toOrgCode}`,
        type: 'success',
        read: false,
        createdAt: new Date().toISOString(),
      })
      onClear()
      setTransferOpen(false)
    },
    onError: (err: Error) => {
      addNotification({
        id: `bulk-transfer-err-${Date.now()}`,
        title: t('bulkError'),
        message: err.message,
        type: 'error',
        read: false,
        createdAt: new Date().toISOString(),
      })
    },
  })

  const bulkDecommissionMutation = useMutation({
    mutationFn: () =>
      api.delete<{ success: boolean; data: { decommissioned: number } }>('/api/servers/bulk', { sns: snsArray }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: qk.servers.all })
      addNotification({
        id: `bulk-decom-${Date.now()}`,
        title: t('bulkDecommissionSuccess'),
        message: `${res.data.decommissioned} ${t('bulkServersDecommissioned')}`,
        type: 'success',
        read: false,
        createdAt: new Date().toISOString(),
      })
      onClear()
      setDecommissionOpen(false)
    },
    onError: (err: Error) => {
      addNotification({
        id: `bulk-decom-err-${Date.now()}`,
        title: t('bulkError'),
        message: err.message,
        type: 'error',
        read: false,
        createdAt: new Date().toISOString(),
      })
    },
  })

  const isLoading = bulkStatusMutation.isPending || bulkTransferMutation.isPending || bulkDecommissionMutation.isPending

  return (
    <div className="sticky top-0 z-20 bg-[var(--color-primary-container)]/10 backdrop-blur-sm border border-[var(--color-primary)]/20 px-6 py-3 flex items-center gap-4 animate-wipe-in-v">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-[var(--color-primary)] text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
          check_circle
        </span>
        <span className="text-xs font-bold font-headline tracking-widest text-[var(--color-primary)] uppercase">
          {count} {t('bulkSelected')}
        </span>
      </div>

      <div className="flex-1" />

      {/* Change Status Dropdown */}
      <div className="relative" ref={statusRef}>
        <button
          type="button"
          disabled={isLoading}
          onClick={() => { setStatusOpen(!statusOpen); setTransferOpen(false) }}
          className="flex items-center gap-1 px-4 py-2 text-[10px] font-bold font-headline tracking-widest uppercase bg-[var(--color-surface)] border border-[var(--color-outline-variant)]/30 text-[var(--color-on-surface)] hover:border-[var(--color-primary)]/50 transition-all disabled:opacity-40"
        >
          {t('bulkChangeStatus')}
          <span className="material-symbols-outlined text-sm">arrow_drop_down</span>
        </button>
        {statusOpen ? (
          <div className="absolute top-full left-0 mt-1 w-48 bg-[var(--color-surface)] border border-[var(--color-outline-variant)]/20 shadow-lg z-30">
            {statusOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => bulkStatusMutation.mutate(opt.value)}
                className="w-full text-left px-4 py-2.5 text-xs font-mono text-[var(--color-on-surface)] hover:bg-[var(--color-surface-highest)] transition-colors"
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Transfer Dropdown */}
      <div className="relative" ref={transferRef}>
        <button
          type="button"
          disabled={isLoading}
          onClick={() => { setTransferOpen(!transferOpen); setStatusOpen(false) }}
          className="flex items-center gap-1 px-4 py-2 text-[10px] font-bold font-headline tracking-widest uppercase bg-[var(--color-surface)] border border-[var(--color-outline-variant)]/30 text-[var(--color-on-surface)] hover:border-[var(--color-primary)]/50 transition-all disabled:opacity-40"
        >
          {t('bulkTransfer')}
          <span className="material-symbols-outlined text-sm">arrow_drop_down</span>
        </button>
        {transferOpen ? (
          <div className="absolute top-full right-0 mt-1 w-56 bg-[var(--color-surface)] border border-[var(--color-outline-variant)]/20 shadow-lg z-30 max-h-64 overflow-y-auto">
            {organizations.map((org) => (
              <button
                key={org.code}
                type="button"
                onClick={() => bulkTransferMutation.mutate(org.code)}
                className="w-full text-left px-4 py-2.5 text-xs font-mono text-[var(--color-on-surface)] hover:bg-[var(--color-surface-highest)] transition-colors"
              >
                <span className="text-[var(--color-primary)] font-bold">{org.code}</span>
                <span className="text-[var(--color-outline)] ml-2">{org.name}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Decommission Button */}
      <Dialog open={decommissionOpen} onOpenChange={setDecommissionOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            disabled={isLoading}
            className="px-4 py-2 text-[10px] font-bold font-headline tracking-widest uppercase bg-[var(--color-error-container)]/20 border border-[var(--color-error)]/30 text-[var(--color-error)] hover:bg-[var(--color-error-container)]/40 transition-all disabled:opacity-40"
          >
            {t('bulkDecommission')}
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('bulkDecommissionConfirmTitle')}</DialogTitle>
            <DialogClose asChild>
              <button type="button" className="text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </DialogClose>
          </DialogHeader>
          <DialogBody>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[var(--color-error)] text-2xl mt-0.5">warning</span>
                <div>
                  <p className="text-sm text-[var(--color-on-surface)]">
                    {t('bulkDecommissionConfirm', { count })}
                  </p>
                  <p className="text-xs text-[var(--color-outline)] mt-2">
                    {t('bulkDecommissionDetail')}
                  </p>
                </div>
              </div>
              <div className="bg-[var(--color-error-container)]/10 border border-[var(--color-error)]/20 px-4 py-3 max-h-32 overflow-y-auto">
                <p className="text-[10px] text-[var(--color-error)] uppercase tracking-widest font-bold mb-2">
                  {t('bulkServersToDecommission')}
                </p>
                <div className="flex flex-wrap gap-1">
                  {snsArray.map((sn) => (
                    <span key={sn} className="text-xs font-mono text-[var(--color-on-surface)] bg-[var(--color-surface-highest)] px-2 py-0.5">
                      {sn}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary" size="sm">{tCommon('cancel')}</Button>
            </DialogClose>
            <Button
              type="button"
              size="sm"
              disabled={bulkDecommissionMutation.isPending}
              onClick={() => bulkDecommissionMutation.mutate()}
              className="bg-[var(--color-error-container)] text-[var(--color-on-error-container)] hover:brightness-110"
              icon={bulkDecommissionMutation.isPending ? 'hourglass_empty' : 'delete_forever'}
            >
              {bulkDecommissionMutation.isPending ? t('processing') : t('bulkDecommissionConfirmBtn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clear Selection */}
      <button
        type="button"
        onClick={onClear}
        disabled={isLoading}
        className="px-4 py-2 text-[10px] font-bold font-headline tracking-widest uppercase text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors disabled:opacity-40"
      >
        {t('bulkClear')}
      </button>
    </div>
  )
}
