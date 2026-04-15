import { Button } from '@/components/ui/button'

interface InventoryActionsProps {
  readonly totalNodes: number
}

export function InventoryActions({ totalNodes }: InventoryActionsProps) {
  return (
    <div className="flex justify-between items-end">
      <div>
        <h1 className="text-4xl font-black font-headline tracking-tighter text-[var(--color-on-surface)] uppercase">
          Hardware Inventory
        </h1>
        <p className="text-[var(--color-outline)] text-sm mt-1 font-mono">
          ROOT/ASSETS/SERVER_LIST{' '}
          <span className="text-[var(--color-primary-fixed)]">[{totalNodes} NODES ACTIVE]</span>
        </p>
      </div>
      <div className="flex gap-4">
        <Button
          variant="secondary"
          icon="download"
          className="px-6 py-2 text-xs font-bold font-headline tracking-widest uppercase"
        >
          Batch Export
        </Button>
        <Button
          variant="primary"
          icon="edit"
          className="px-6 py-2 text-xs font-bold font-headline tracking-widest uppercase shadow-[0_0_20px_rgba(0,229,255,0.1)]"
        >
          Multi-Edit
        </Button>
      </div>
    </div>
  )
}
