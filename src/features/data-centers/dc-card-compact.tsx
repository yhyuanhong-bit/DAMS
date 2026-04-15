import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { DcFormDialog } from './dc-form-dialog'
import type { DataCenter } from '@/types'

interface DcCardCompactProps {
  readonly name: string
  readonly location: string
  readonly status: string
  readonly factory: string
  readonly servers: string
  readonly ownerUnit: string
  readonly dataCenter?: DataCenter
  readonly dcId?: string
}

const STATUS_STYLES: Record<string, string> = {
  operational: 'bg-primary-container text-on-primary-container',
  maintenance: 'bg-tertiary-container text-on-tertiary-container',
}

export function DcCardCompact({
  name,
  location,
  status,
  factory,
  servers,
  ownerUnit,
  dataCenter,
  dcId,
}: DcCardCompactProps) {
  const { t } = useTranslation('dataCenters')
  const badgeStyle = STATUS_STYLES[status] ?? 'bg-surface-container-highest text-outline'

  return (
    <div className="col-span-4 bg-surface-container-low p-1 transition-all duration-300 hover:bg-surface-container-highest">
      <div className="bg-surface p-8 h-full flex flex-col border border-outline-variant/10">
        <div className="mb-8">
          <span
            className={`${badgeStyle} text-[10px] font-bold px-3 py-1 uppercase tracking-widest mb-4 inline-block`}
          >
            {status}
          </span>
          <div className="flex items-center gap-2">
            <h3 className="text-2xl font-headline font-semibold text-white">{name}</h3>
            {dataCenter && (
              <DcFormDialog
                mode="edit"
                dataCenter={dataCenter}
                trigger={
                  <button
                    type="button"
                    className="text-outline hover:text-primary transition-colors"
                    title="Edit data center"
                  >
                    <span className="material-symbols-outlined text-base">edit</span>
                  </button>
                }
              />
            )}
          </div>
          <p className="text-outline text-sm">{location}</p>
        </div>
        <div className="space-y-4 mb-8">
          <div className="flex justify-between border-b border-outline-variant/10 pb-2">
            <span className="text-outline text-[10px] uppercase">{t('factory')}</span>
            <span className="text-white text-xs font-bold">{factory}</span>
          </div>
          <div className="flex justify-between border-b border-outline-variant/10 pb-2">
            <span className="text-outline text-[10px] uppercase">{t('servers')}</span>
            <span className="text-white text-xs font-bold">{servers}</span>
          </div>
          <div className="flex justify-between border-b border-outline-variant/10 pb-2">
            <span className="text-outline text-[10px] uppercase">{t('owner')}</span>
            <span className="text-white text-xs font-bold">{ownerUnit}</span>
          </div>
        </div>
        <Link to="/inventory" search={{ dc: dcId ?? dataCenter?.id }} className="mt-auto w-full py-3 border border-outline hover:bg-surface-container-high transition-colors text-[10px] font-bold uppercase tracking-widest text-on-surface block text-center">
          {t('manageAssets')}
        </Link>
      </div>
    </div>
  )
}
