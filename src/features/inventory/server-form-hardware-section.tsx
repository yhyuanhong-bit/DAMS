import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { HardwareFormState } from './server-form-utils'

interface Props {
  readonly hardware: HardwareFormState
  readonly expanded: boolean
  readonly onToggle: () => void
  readonly onUpdate: (field: keyof HardwareFormState, value: string) => void
}

export function ServerFormHardwareSection({ hardware, expanded, onToggle, onUpdate }: Props) {
  const { t } = useTranslation('inventory')

  return (
    <div className="border border-[var(--color-outline-variant)] bg-[var(--color-surface)]">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest hover:bg-[var(--color-surface-variant)]/30 transition-colors"
      >
        <span
          className="material-symbols-outlined text-sm transition-transform"
          style={{ transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
        >
          chevron_right
        </span>
        {t('hardwareSpecsOptional')}
      </button>

      {expanded ? (
        <div className="px-3 pb-4 pt-2 space-y-4 border-t border-[var(--color-outline-variant)]">
          {/* CPU */}
          <div>
            <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">CPU</div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t('cpuModel')}
                value={hardware.cpuModel}
                onChange={(e) => onUpdate('cpuModel', e.target.value)}
                placeholder={t('cpuModelPlaceholder')}
                className="bg-[var(--color-surface-lowest)]"
              />
              <div className="grid grid-cols-3 gap-2">
                <Input
                  label={t('cpuCores')}
                  type="number"
                  value={hardware.cpuCores}
                  onChange={(e) => onUpdate('cpuCores', e.target.value)}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('cpuThreads')}
                  type="number"
                  value={hardware.cpuThreads}
                  onChange={(e) => onUpdate('cpuThreads', e.target.value)}
                  className="bg-[var(--color-surface-lowest)]"
                />
                <Input
                  label={t('cpuClockGhz')}
                  type="number"
                  step="0.1"
                  value={hardware.cpuClockGhz}
                  onChange={(e) => onUpdate('cpuClockGhz', e.target.value)}
                  className="bg-[var(--color-surface-lowest)]"
                />
              </div>
            </div>
          </div>

          {/* Memory */}
          <div>
            <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">{t('hardwareProfileMemory')}</div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label={t('memoryTotal')}
                type="number"
                step="0.1"
                value={hardware.memoryTotalTb}
                onChange={(e) => onUpdate('memoryTotalTb', e.target.value)}
                className="bg-[var(--color-surface-lowest)]"
              />
              <Input
                label={t('memoryTypeName')}
                value={hardware.memoryType}
                onChange={(e) => onUpdate('memoryType', e.target.value)}
                placeholder={t('memoryTypePlaceholder')}
                className="bg-[var(--color-surface-lowest)]"
              />
              <Input
                label={t('memoryModulesLabel')}
                value={hardware.memoryModules}
                onChange={(e) => onUpdate('memoryModules', e.target.value)}
                placeholder={t('memoryModulesPlaceholder')}
                className="bg-[var(--color-surface-lowest)]"
              />
            </div>
          </div>

          {/* Storage */}
          <div>
            <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">{t('hardwareProfileStorage')}</div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label={t('storageTotal')}
                type="number"
                step="0.01"
                value={hardware.storageTotalTb}
                onChange={(e) => onUpdate('storageTotalTb', e.target.value)}
                className="bg-[var(--color-surface-lowest)]"
              />
              <Input
                label={t('storageTypeName')}
                value={hardware.storageType}
                onChange={(e) => onUpdate('storageType', e.target.value)}
                placeholder={t('storageTypePlaceholder')}
                className="bg-[var(--color-surface-lowest)]"
              />
              <Input
                label={t('raidConfig')}
                value={hardware.storageRaidConfig}
                onChange={(e) => onUpdate('storageRaidConfig', e.target.value)}
                placeholder={t('raidConfigPlaceholder')}
                className="bg-[var(--color-surface-lowest)]"
              />
            </div>
          </div>

          {/* Network */}
          <div>
            <div className="text-[9px] font-bold text-[var(--color-outline)] uppercase tracking-widest mb-2">{t('hardwareProfileNetwork')}</div>
            <Textarea
              label={t('networkInterfacesLabel')}
              value={hardware.networkInterfaces}
              onChange={(e) => onUpdate('networkInterfaces', e.target.value)}
              placeholder={t('networkInterfacesPlaceholder')}
              mono
              className="bg-[var(--color-surface-lowest)] min-h-[60px]"
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
