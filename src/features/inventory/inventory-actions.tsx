import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ServerFormDialog } from './server-form-dialog'

interface InventoryActionsProps {
  readonly totalNodes: number
}

export function InventoryActions({ totalNodes }: InventoryActionsProps) {
  const { t } = useTranslation('inventory')

  return (
    <div className="flex justify-between items-end">
      <div>
        <h1 className="text-4xl font-black font-headline tracking-tighter text-[var(--color-on-surface)] uppercase">
          {t('title')}
        </h1>
        <p className="text-[var(--color-outline)] text-sm mt-1 font-mono">
          {t('breadcrumb')}{' '}
          <span className="text-[var(--color-primary-fixed)]">[{t('nodesActive', { count: totalNodes })}]</span>
        </p>
      </div>
      <div className="flex gap-4">
        <Button
          variant="secondary"
          icon="download"
          className="px-6 py-2 text-xs font-bold font-headline tracking-widest uppercase"
        >
          {t('batchExport')}
        </Button>
        <ServerFormDialog
          mode="create"
          trigger={
            <Button
              variant="primary"
              icon="add"
              className="px-6 py-2 text-xs font-bold font-headline tracking-widest uppercase shadow-[0_0_20px_rgba(0,229,255,0.1)]"
            >
              New Server
            </Button>
          }
        />
      </div>
    </div>
  )
}
