import { useState, useRef, useCallback } from 'react'

export interface ParsedRow {
  readonly sn: string
  readonly brand: string
  readonly model: string
  readonly ip: string
  readonly dc: string
  readonly type: string
  readonly org: string
  readonly memory: string
  readonly storage: string
  readonly [key: string]: string
}

interface ParseProgress {
  readonly current: number
  readonly total: number
}

interface UseFileParserReturn {
  readonly parsedRows: readonly ParsedRow[] | null
  readonly progress: ParseProgress | null
  readonly error: string | null
  readonly isParsing: boolean
  readonly parseFile: (file: File) => void
  readonly reset: () => void
}

const ACCEPTED_EXTENSIONS = new Set(['.xlsx', '.xls', '.csv', '.json'])
const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

function getFileFormat(name: string): string | null {
  const ext = name.toLowerCase().slice(name.lastIndexOf('.'))
  if (ext === '.json') return 'json'
  if (ext === '.csv' || ext === '.xlsx' || ext === '.xls') return 'excel'
  return null
}

export function useFileParser(): UseFileParserReturn {
  const [parsedRows, setParsedRows] = useState<readonly ParsedRow[] | null>(null)
  const [progress, setProgress] = useState<ParseProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const workerRef = useRef<Worker | null>(null)

  const reset = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate()
      workerRef.current = null
    }
    setParsedRows(null)
    setProgress(null)
    setError(null)
    setIsParsing(false)
  }, [])

  const parseFile = useCallback((file: File) => {
    // Validate extension
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'))
    if (!ACCEPTED_EXTENSIONS.has(ext)) {
      setError(`Unsupported file type: ${ext}. Accepted: .xlsx, .csv, .json`)
      return
    }

    // Validate size
    if (file.size > MAX_FILE_SIZE) {
      setError(`File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum: 50 MB.`)
      return
    }

    const format = getFileFormat(file.name)
    if (!format) {
      setError('Could not determine file format')
      return
    }

    // Reset state
    setParsedRows(null)
    setProgress(null)
    setError(null)
    setIsParsing(true)

    // Terminate previous worker if any
    if (workerRef.current) {
      workerRef.current.terminate()
    }

    const worker = new Worker(
      new URL('./workers/parse-worker.ts', import.meta.url),
      { type: 'module' },
    )
    workerRef.current = worker

    worker.onmessage = (event: MessageEvent) => {
      const msg = event.data as { type: string; current?: number; total?: number; rows?: readonly ParsedRow[]; message?: string }

      switch (msg.type) {
        case 'progress':
          setProgress({ current: msg.current ?? 0, total: msg.total ?? 0 })
          break
        case 'complete':
          setParsedRows(msg.rows ?? [])
          setProgress({ current: msg.total ?? 0, total: msg.total ?? 0 })
          setIsParsing(false)
          worker.terminate()
          workerRef.current = null
          break
        case 'error':
          setError(msg.message ?? 'Unknown parsing error')
          setIsParsing(false)
          worker.terminate()
          workerRef.current = null
          break
      }
    }

    worker.onerror = (event: ErrorEvent) => {
      setError(event.message || 'Worker error')
      setIsParsing(false)
      worker.terminate()
      workerRef.current = null
    }

    // Read file and send to worker
    const reader = new FileReader()
    reader.onload = () => {
      worker.postMessage({ file: reader.result, format })
    }
    reader.onerror = () => {
      setError('Failed to read file')
      setIsParsing(false)
    }
    reader.readAsArrayBuffer(file)
  }, [])

  return { parsedRows, progress, error, isParsing, parseFile, reset }
}
