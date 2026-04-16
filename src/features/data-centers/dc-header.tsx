import { useTranslation } from 'react-i18next'
import { DcFormDialog } from './dc-form-dialog'
import { useAuthStore } from '@/stores/auth-store'
import { hasPermission } from '@/lib/permissions'
import type { UserRole } from '@/types'

export function DcHeader() {
  const { t } = useTranslation('dataCenters')
  const user = useAuthStore((s) => s.user)
  const role = (user?.role ?? 'guest_viewer') as UserRole
  const canEditDCs = hasPermission(role, 'canEditDataCenters')

  return (
    <div className="flex justify-between items-end mb-16">
      <div>
        <h2 className="text-5xl font-headline font-bold tracking-tighter text-white mb-2">
          {t('facilityDirectory')}
        </h2>
        <p className="text-outline font-body tracking-wide uppercase text-xs">
          {t('globalInfraManagement')}
        </p>
      </div>
      {canEditDCs ? (
        <DcFormDialog
          mode="create"
          trigger={
            <button
              type="button"
              className="bg-primary text-on-primary font-headline font-bold py-4 px-8 flex items-center space-x-3 transition-all duration-300 hover:bg-primary-container active:scale-95"
            >
              <span className="material-symbols-outlined">add</span>
              <span className="uppercase text-sm tracking-widest">{t('newDataCenter')}</span>
            </button>
          }
        />
      ) : null}
    </div>
  )
}
