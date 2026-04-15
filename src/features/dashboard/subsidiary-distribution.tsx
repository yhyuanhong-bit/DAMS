import { useTranslation } from 'react-i18next'
import type { OrgDistribution } from '@/types'

interface SubsidiaryDistributionProps {
  readonly data: readonly OrgDistribution[]
}

export function SubsidiaryDistribution({ data }: SubsidiaryDistributionProps) {
  const { t } = useTranslation('dashboard')

  const totalServers = data.reduce((sum, org) => sum + org.serverCount, 0)

  return (
    <div className="bg-[var(--color-surface-low)] p-6">
      <h3 className="text-sm font-headline font-bold text-[var(--color-on-surface)] uppercase tracking-wider mb-4">
        {t('subsidiaryDistribution')}
      </h3>
      <table className="w-full text-left">
        <thead>
          <tr className="text-[10px] font-headline uppercase text-[var(--color-outline)] tracking-widest">
            <th className="pb-3 font-medium">{t('organization')}</th>
            <th className="pb-3 font-medium text-right">{t('servers')}</th>
            <th className="pb-3 font-medium text-right">{t('share')}</th>
          </tr>
        </thead>
        <tbody className="text-xs">
          {data.map((org) => {
            const percentage = totalServers > 0
              ? Math.round((org.serverCount / totalServers) * 1000) / 10
              : 0
            return (
              <tr
                key={org.orgCode}
                className="border-t border-[var(--color-outline-variant)]/10"
              >
                <td className="py-3 text-[var(--color-on-surface)]">{org.orgName}</td>
                <td className="py-3 text-right text-[var(--color-on-surface-variant)]">
                  {org.serverCount.toLocaleString()}
                </td>
                <td className="py-3 text-right text-[var(--color-primary)]">
                  {percentage}%
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
