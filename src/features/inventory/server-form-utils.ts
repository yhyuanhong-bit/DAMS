export interface HardwareFormState {
  readonly cpuModel: string
  readonly cpuCores: string
  readonly cpuThreads: string
  readonly cpuClockGhz: string
  readonly memoryTotalTb: string
  readonly memoryType: string
  readonly memoryModules: string
  readonly storageTotalTb: string
  readonly storageType: string
  readonly storageRaidConfig: string
  readonly networkInterfaces: string
}

export const INITIAL_HARDWARE: HardwareFormState = {
  cpuModel: '',
  cpuCores: '',
  cpuThreads: '',
  cpuClockGhz: '',
  memoryTotalTb: '',
  memoryType: '',
  memoryModules: '',
  storageTotalTb: '',
  storageType: '',
  storageRaidConfig: '',
  networkInterfaces: '',
}

export function formatNetworkInterfaces(interfaces: unknown): string {
  if (!interfaces || !Array.isArray(interfaces)) return ''
  return (interfaces as Array<{ name?: string; ip?: string; speed?: string }>)
    .map((iface) => [iface.name, iface.ip, iface.speed].filter(Boolean).join(':'))
    .join(', ')
}

export function parseNetworkInterfaces(text: string): Array<{ name: string; ip: string; speed: string }> {
  if (!text.trim()) return []
  return text.split(',').map((entry) => {
    const parts = entry.trim().split(':')
    return {
      name: parts[0]?.trim() ?? '',
      ip: parts[1]?.trim() ?? '',
      speed: parts[2]?.trim() ?? '',
    }
  }).filter((iface) => iface.name || iface.ip)
}
