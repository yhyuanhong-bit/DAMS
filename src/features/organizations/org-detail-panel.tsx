import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { OrgFormDialog } from './org-form-dialog'
import { api } from '@/lib/api'
import type { OrgNode } from '@/types'

interface Contact {
  readonly initials: string
  readonly name: string
  readonly role: string
}

interface OrgDetailPanelProps {
  readonly name: string
  readonly totalAssets: string
  readonly inventoryCount: string
  readonly primaryRegion: string
  readonly contacts: readonly Contact[]
  readonly orgNode?: OrgNode
}

export function OrgDetailPanel({
  name,
  totalAssets,
  inventoryCount,
  primaryRegion,
  contacts,
  orgNode,
}: OrgDetailPanelProps) {
  const { t } = useTranslation('organizations')
  const [transferNotice, setTransferNotice] = useState(false)
  const [decommConfirm, setDecommConfirm] = useState(false)
  const queryClient = useQueryClient()

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete<{ success: boolean }>(`/api/organizations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      setDecommConfirm(false)
    },
  })

  // Build a sub-unit version of orgNode with parentId pre-set
  const subUnitOrg: OrgNode | undefined = orgNode
    ? { id: '', name: '', code: '', level: 'BU', parentId: orgNode.id }
    : undefined

  return (
    <aside className="w-96 flex flex-col gap-6 shrink-0">
      <div className="bg-surface-container p-6 border-t-4 border-primary-container">
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="text-[10px] text-outline uppercase font-bold tracking-widest">
              {t('activeNode')}
            </div>
            <h2 className="text-xl font-headline font-bold text-primary mt-1">{name}</h2>
          </div>
          <span
            className="material-symbols-outlined text-primary-container"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            verified
          </span>
        </div>
        <div className="space-y-6">
          <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
            <span className="text-xs text-outline uppercase">{t('totalAssets')}</span>
            <span className="text-sm font-mono font-bold">{totalAssets}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
            <span className="text-xs text-outline uppercase">{t('inventoryCount')}</span>
            <span className="text-sm font-mono font-bold">{inventoryCount}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
            <span className="text-xs text-outline uppercase">{t('primaryRegion')}</span>
            <span className="text-sm font-bold">{primaryRegion}</span>
          </div>
          <div className="pt-2">
            <span className="text-xs text-outline uppercase block mb-3">{t('adminContacts')}</span>
            <div className="space-y-3">
              {contacts.map((contact) => (
                <div key={contact.initials} className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-surface-container-highest flex items-center justify-center text-[10px] font-bold">
                    {contact.initials}
                  </div>
                  <div>
                    <div className="text-xs font-bold">{contact.name}</div>
                    <div className="text-[10px] text-outline">{contact.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="bg-surface-container-low p-6 flex flex-col gap-3">
        <div className="text-[10px] text-outline uppercase font-bold tracking-widest mb-2">
          {t('managementActions')}
        </div>
        {subUnitOrg ? (
          <OrgFormDialog
            mode="create"
            org={subUnitOrg}
            trigger={
              <button
                type="button"
                className="w-full flex items-center justify-between px-4 py-3 bg-primary text-on-primary font-bold text-xs uppercase tracking-tighter hover:opacity-90 transition-opacity"
              >
                <span>{t('addSubUnit')}</span>
                <span className="material-symbols-outlined text-sm">add_box</span>
              </button>
            }
          />
        ) : (
          <button
            type="button"
            className="w-full flex items-center justify-between px-4 py-3 bg-primary text-on-primary font-bold text-xs uppercase tracking-tighter hover:opacity-90 transition-opacity"
          >
            <span>{t('addSubUnit')}</span>
            <span className="material-symbols-outlined text-sm">add_box</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setTransferNotice(true)
            setTimeout(() => setTransferNotice(false), 3000)
          }}
          className="w-full flex items-center justify-between px-4 py-3 border border-outline text-outline font-bold text-xs uppercase tracking-tighter hover:bg-surface-container-highest hover:text-white transition-all"
        >
          <span>{t('transferAssetOwnership')}</span>
          <span className="material-symbols-outlined text-sm">move_item</span>
        </button>
        {orgNode ? (
          <OrgFormDialog
            mode="edit"
            org={orgNode}
            trigger={
              <button
                type="button"
                className="w-full flex items-center justify-between px-4 py-3 border border-outline text-outline font-bold text-xs uppercase tracking-tighter hover:bg-surface-container-highest hover:text-white transition-all"
              >
                <span>{t('editUnitMetadata')}</span>
                <span className="material-symbols-outlined text-sm">edit_note</span>
              </button>
            }
          />
        ) : (
          <button
            type="button"
            className="w-full flex items-center justify-between px-4 py-3 border border-outline text-outline font-bold text-xs uppercase tracking-tighter hover:bg-surface-container-highest hover:text-white transition-all"
          >
            <span>{t('editUnitMetadata')}</span>
            <span className="material-symbols-outlined text-sm">edit_note</span>
          </button>
        )}
        {decommConfirm ? (
          <div className="flex flex-col gap-2 mt-4 p-3 border border-error/30 bg-error-container/10">
            <p className="text-xs text-error font-bold">Confirm decommission of {name}?</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => orgNode && deleteMutation.mutate(orgNode.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2 bg-error text-on-error text-[10px] font-bold uppercase"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setDecommConfirm(false)}
                className="flex-1 py-2 bg-surface-container-highest text-outline text-[10px] font-bold uppercase"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setDecommConfirm(true)}
            className="w-full flex items-center justify-between px-4 py-3 mt-4 text-secondary font-bold text-xs uppercase tracking-tighter hover:bg-error-container/10 transition-colors"
          >
            <span>{t('decommissionNode')}</span>
            <span className="material-symbols-outlined text-sm">delete_forever</span>
          </button>
        )}
      </div>
      {transferNotice && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-surface-container-highest text-on-surface px-6 py-3 text-sm font-bold border border-outline-variant/30 shadow-lg">
          Asset ownership transfer will be available in a future update.
        </div>
      )}
    </aside>
  )
}
