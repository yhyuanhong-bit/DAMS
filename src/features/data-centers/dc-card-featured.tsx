import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { DcFormDialog } from './dc-form-dialog'
import type { DataCenter } from '@/types'

interface DcCardFeaturedProps {
  readonly name: string
  readonly location: string
  readonly status: string
  readonly activeUnits: number
  readonly factory: string
  readonly building: string
  readonly floor: string
  readonly ownerUnit: string
  readonly teamAvatars: readonly string[]
  readonly dataCenter?: DataCenter
  readonly dcId?: string
}

export function DcCardFeatured({
  name,
  location,
  status,
  activeUnits,
  factory,
  building,
  floor,
  ownerUnit,
  teamAvatars,
  dataCenter,
  dcId,
}: DcCardFeaturedProps) {
  const { t } = useTranslation('dataCenters')

  return (
    <div className="col-span-8 bg-surface-container-low p-1 transition-all duration-300 hover:bg-surface-container-highest">
      <div className="bg-surface p-8 h-full flex flex-col border border-outline-variant/10">
        <div className="flex justify-between items-start mb-8">
          <div>
            <span className="bg-primary-container text-on-primary-container text-[10px] font-bold px-3 py-1 uppercase tracking-widest mb-4 inline-block">
              {status}
            </span>
            <div className="flex items-center gap-3">
              <h3 className="text-3xl font-headline font-semibold text-primary">{name}</h3>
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
                      <span className="material-symbols-outlined text-lg">edit</span>
                    </button>
                  }
                />
              )}
            </div>
            <p className="text-outline text-sm">{location}</p>
          </div>
          <div className="text-right">
            <span className="text-4xl font-headline font-light text-white">
              {activeUnits.toLocaleString()}
            </span>
            <p className="text-outline text-[10px] uppercase tracking-widest">{t('activeUnits')}</p>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4 mt-auto py-8 border-y border-outline-variant/15">
          <div>
            <p className="text-outline text-[10px] uppercase tracking-widest mb-2">{t('factory')}</p>
            <p className="font-headline text-white">{factory}</p>
          </div>
          <div>
            <p className="text-outline text-[10px] uppercase tracking-widest mb-2">{t('building')}</p>
            <p className="font-headline text-white">{building}</p>
          </div>
          <div>
            <p className="text-outline text-[10px] uppercase tracking-widest mb-2">{t('floor')}</p>
            <p className="font-headline text-white">{floor}</p>
          </div>
          <div>
            <p className="text-outline text-[10px] uppercase tracking-widest mb-2">{t('ownerUnit')}</p>
            <p className="font-headline text-white">{ownerUnit}</p>
          </div>
        </div>
        <div className="mt-8 flex justify-between items-center">
          <div className="flex -space-x-2">
            {teamAvatars.map((avatar) => (
              <div
                key={avatar}
                className="w-6 h-6 bg-surface-container-highest border border-surface flex items-center justify-center text-[8px] font-bold text-outline"
              >
                {avatar}
              </div>
            ))}
          </div>
          <Link to="/inventory" search={{ dc: dcId ?? dataCenter?.id }} className="text-primary text-[10px] font-bold uppercase tracking-widest flex items-center">
            {t('viewRackMap')}
            <span className="material-symbols-outlined text-sm ml-2">chevron_right</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
