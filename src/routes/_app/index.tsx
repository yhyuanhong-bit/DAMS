import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

export const Route = createFileRoute('/_app/')({
  component: DashboardPage,
})

function DashboardPage() {
  const { t } = useTranslation('dashboard')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-xl font-semibold text-[var(--color-primary)]">
          {t('title')}
        </h1>
        <div className="text-xs font-mono text-[var(--color-outline)]">
          LIVE — {new Date().toLocaleDateString('zh-TW')}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('totalServers'), value: '12,847', icon: 'dns' },
          { label: t('activeServers'), value: '11,293', icon: 'check_circle' },
          { label: t('totalDataCenters'), value: '42', icon: 'domain' },
          { label: t('totalOrganizations'), value: '18', icon: 'account_tree' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/10 p-4 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-outline)]">
                {stat.label}
              </span>
              <span className="material-symbols-outlined text-[18px] text-[var(--color-primary-container)]">
                {stat.icon}
              </span>
            </div>
            <div className="font-headline text-2xl font-semibold text-[var(--color-on-surface)]">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/10 p-4 h-64 flex items-center justify-center">
          <span className="text-sm text-[var(--color-outline)]">
            {t('serversByStatus')} — Chart Placeholder
          </span>
        </div>
        <div className="bg-[var(--color-surface-low)] border border-[var(--color-outline-variant)]/10 p-4 h-64 flex items-center justify-center">
          <span className="text-sm text-[var(--color-outline)]">
            {t('orgDistribution')} — Chart Placeholder
          </span>
        </div>
      </div>
    </div>
  )
}
