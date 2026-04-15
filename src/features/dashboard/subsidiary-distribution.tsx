import type { OrgDistribution } from '@/types'

interface SubsidiaryDistributionProps {
  readonly data: readonly OrgDistribution[]
}

export function SubsidiaryDistribution({ data }: SubsidiaryDistributionProps) {
  return (
    <div className="bg-[var(--color-surface-low)] p-6">
      <h3 className="text-sm font-headline font-bold text-[var(--color-on-surface)] uppercase tracking-wider mb-4">
        Subsidiary Distribution
      </h3>
      <table className="w-full text-left">
        <thead>
          <tr className="text-[10px] font-headline uppercase text-[var(--color-outline)] tracking-widest">
            <th className="pb-3 font-medium">Organization</th>
            <th className="pb-3 font-medium text-right">Servers</th>
            <th className="pb-3 font-medium text-right">Share</th>
          </tr>
        </thead>
        <tbody className="text-xs">
          {data.map((org) => (
            <tr
              key={org.orgId}
              className="border-t border-[var(--color-outline-variant)]/10"
            >
              <td className="py-3 text-[var(--color-on-surface)]">{org.orgName}</td>
              <td className="py-3 text-right text-[var(--color-on-surface-variant)]">
                {org.serverCount.toLocaleString()}
              </td>
              <td className="py-3 text-right text-[var(--color-primary)]">
                {org.percentage}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
