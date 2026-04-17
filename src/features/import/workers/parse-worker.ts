import * as XLSX from 'xlsx'

interface ParsedRow {
  readonly sn: string
  readonly brand: string
  readonly model: string
  readonly ip: string
  readonly dc: string
  readonly type: string
  readonly org: string
  readonly memory: string
  readonly storage: string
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
  readonly [key: string]: string
}

interface ProgressMessage {
  readonly type: 'progress'
  readonly current: number
  readonly total: number
}

interface CompleteMessage {
  readonly type: 'complete'
  readonly rows: readonly ParsedRow[]
  readonly total: number
}

interface ErrorMessage {
  readonly type: 'error'
  readonly message: string
}

type WorkerMessage = ProgressMessage | CompleteMessage | ErrorMessage

function normalizeHeader(header: string): string {
  const h = header.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  const map: Record<string, string> = {
    sn: 'sn',
    serialnumber: 'sn',
    serial: 'sn',
    assetid: 'sn',
    asset: 'sn',
    brand: 'brand',
    manufacturer: 'brand',
    vendor: 'brand',
    make: 'brand',
    model: 'model',
    modelname: 'model',
    ip: 'ip',
    ipaddress: 'ip',
    mgmtip: 'ip',
    managementip: 'ip',
    dc: 'dc',
    datacenter: 'dc',
    datacentre: 'dc',
    location: 'dc',
    facility: 'dc',
    type: 'type',
    servertype: 'type',
    assettype: 'type',
    org: 'org',
    organization: 'org',
    organisation: 'org',
    department: 'org',
    dept: 'org',
    unit: 'org',
    memory: 'memory',
    ram: 'memory',
    mem: 'memory',
    storage: 'storage',
    disk: 'storage',
    hdd: 'storage',
    ssd: 'storage',
    country: 'country',
    // Hardware spec columns
    cpumodel: 'cpuModel',
    cpu: 'cpuModel',
    cpucores: 'cpuCores',
    cores: 'cpuCores',
    cputhreads: 'cpuThreads',
    threads: 'cpuThreads',
    cpuclock: 'cpuClockGhz',
    cpughz: 'cpuClockGhz',
    clockghz: 'cpuClockGhz',
    memorytb: 'memoryTotalTb',
    memorytotal: 'memoryTotalTb',
    ramtb: 'memoryTotalTb',
    memorytype: 'memoryType',
    memtype: 'memoryType',
    memorymodules: 'memoryModules',
    storagetb: 'storageTotalTb',
    storagetotal: 'storageTotalTb',
    storagetype: 'storageType',
    disktype: 'storageType',
    raid: 'storageRaidConfig',
    raidconfig: 'storageRaidConfig',
  }
  return map[h] ?? h
}

function parseRows(data: unknown[][]): readonly ParsedRow[] {
  if (data.length < 2) return []

  const headers = (data[0] as string[]).map(normalizeHeader)
  const total = data.length - 1
  const rows: ParsedRow[] = []

  for (let i = 1; i < data.length; i++) {
    const raw = data[i]
    const row: Record<string, string> = {
      sn: '',
      brand: '',
      model: '',
      ip: '',
      dc: '',
      type: '',
      org: '',
      memory: '',
      storage: '',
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
    }

    for (let j = 0; j < headers.length; j++) {
      const val: unknown = raw[j]
      // Explicitly narrow before stringifying — some xlsx cells come back as Date/Object.
      if (val == null) {
        row[headers[j]] = ''
      } else if (typeof val === 'string') {
        row[headers[j]] = val.trim()
      } else if (typeof val === 'number' || typeof val === 'boolean') {
        row[headers[j]] = String(val).trim()
      } else if (val instanceof Date) {
        row[headers[j]] = val.toISOString()
      } else {
        row[headers[j]] = JSON.stringify(val)
      }
    }

    // Skip completely empty rows
    if (!row.sn && !row.brand && !row.model) continue

    rows.push(row as unknown as ParsedRow)

    // Post progress every 500 rows
    if (i % 500 === 0) {
      self.postMessage({ type: 'progress', current: i, total } satisfies WorkerMessage)
    }
  }

  return rows
}

self.onmessage = (event: MessageEvent) => {
  try {
    const { file, format } = event.data as { file: ArrayBuffer; format: string }

    self.postMessage({ type: 'progress', current: 0, total: 0 } satisfies WorkerMessage)

    let rawData: unknown[][]

    if (format === 'json') {
      const text = new TextDecoder().decode(file)
      const parsed = JSON.parse(text) as unknown
      if (Array.isArray(parsed)) {
        // Array of objects -> convert to 2D array with headers
        const items = parsed as Record<string, unknown>[]
        if (items.length === 0) {
          self.postMessage({ type: 'complete', rows: [], total: 0 } satisfies WorkerMessage)
          return
        }
        const keys = Object.keys(items[0])
        rawData = [keys, ...items.map((item) => keys.map((k) => item[k] ?? ''))]
      } else {
        self.postMessage({ type: 'error', message: 'JSON file must contain an array of objects' } satisfies WorkerMessage)
        return
      }
    } else {
      // xlsx or csv
      const workbook = XLSX.read(file, { type: 'array' })
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
      rawData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })
    }

    if (!rawData || rawData.length === 0) {
      self.postMessage({ type: 'error', message: 'File contains no data' } satisfies WorkerMessage)
      return
    }

    const rows = parseRows(rawData)

    self.postMessage({ type: 'complete', rows, total: rows.length } satisfies WorkerMessage)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to parse file'
    self.postMessage({ type: 'error', message } satisfies WorkerMessage)
  }
}
