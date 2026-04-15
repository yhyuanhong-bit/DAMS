import { useTranslation } from 'react-i18next'

interface RbacRow {
  readonly permissionKey: string
  readonly roles: {
    readonly systemAdmin: string
    readonly siteManager: string
    readonly auditCompliance: string
    readonly inventoryOp: string
    readonly guestViewer: string
  }
}

interface RbacMatrixProps {
  readonly rows: readonly RbacRow[]
}

const ROLE_KEYS = [
  'systemAdmin',
  'siteManager',
  'auditCompliance',
  'inventoryOp',
  'guestViewer',
] as const

function PermissionCell({ access }: { readonly access: string }) {
  if (access === 'full') {
    return (
      <td className="p-4 text-center">
        <div className="mx-auto w-4 h-4 bg-primary-container" />
      </td>
    )
  }
  if (access === 'read') {
    return (
      <td className="p-4 text-center">
        <div className="mx-auto w-4 h-4 bg-secondary" />
      </td>
    )
  }
  return (
    <td className="p-4 text-center">
      <div className="mx-auto w-4 h-4 border border-outline/30" />
    </td>
  )
}

export function RbacMatrix({ rows }: RbacMatrixProps) {
  const { t } = useTranslation('settings')

  const roleHeaders = [
    t('systemAdmin'),
    t('siteManager'),
    t('auditCompliance'),
    t('inventoryOp'),
    t('guestViewer'),
  ]

  return (
    <div className="col-span-12 bg-surface-container-low border-b-4 border-primary">
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-headline font-bold text-xl tracking-tighter uppercase text-on-surface">
              {t('rbacMatrix')}
            </h2>
            <p className="text-outline text-xs mt-1">
              {t('rbacDescription')}
            </p>
          </div>
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-primary-container" />
              <span className="text-[10px] text-outline font-headline uppercase">{t('fullAccess')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-secondary" />
              <span className="text-[10px] text-outline font-headline uppercase">{t('readOnly')}</span>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="p-4 bg-surface-container-lowest border-r border-outline-variant/10 text-[10px] font-headline uppercase tracking-widest text-outline">
                  {t('permissionKey')}
                </th>
                {roleHeaders.map((header) => (
                  <th
                    key={header}
                    className="p-4 text-center text-[10px] font-headline uppercase tracking-widest text-on-surface"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-body">
              {rows.map((row) => (
                <tr key={row.permissionKey} className="border-t border-outline-variant/10">
                  <td className="p-4 bg-surface-container-lowest border-r border-outline-variant/10 text-xs font-bold text-on-surface">
                    {row.permissionKey}
                  </td>
                  {ROLE_KEYS.map((roleKey) => (
                    <PermissionCell key={roleKey} access={row.roles[roleKey]} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
