import { useState, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { qk } from '@/lib/query-keys'
import { useFileParser } from './use-file-parser'
import type { ParsedRow } from './use-file-parser'

interface UploadSummary {
  readonly batchId: string
  readonly totalRows: number
  readonly ready: number
  readonly autoCorrected: number
  readonly actionRequired: number
}

interface UploadZoneProps {
  readonly onUploadComplete?: (summary: UploadSummary) => void
}

const ACCEPTED_TYPES = '.xlsx,.xls,.csv,.json'

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const { t } = useTranslation('import')
  const queryClient = useQueryClient()
  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { parsedRows, progress, error: parseError, isParsing, parseFile, reset } = useFileParser()

  const uploadMutation = useMutation({
    mutationFn: (rows: readonly ParsedRow[]) =>
      api.post<{ success: boolean; data: UploadSummary }>('/api/import/upload', {
        rows: rows.map((row) => ({
          assetId: row.sn,
          type: row.type || 'Server',
          location: row.dc,
          sourceAlias: row.brand,
          brand: row.brand,
          model: row.model,
          ip: row.ip,
          org: row.org,
          memory: row.memory,
          storage: row.storage,
        })),
      }),
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: qk.import.all })
      const summary = (response as { data: UploadSummary }).data
      onUploadComplete?.(summary)
    },
  })

  const handleFile = useCallback((file: File) => {
    setSelectedFile(file)
    parseFile(file)
  }, [parseFile])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const file = e.dataTransfer.files[0]
    if (file) {
      handleFile(file)
    }
  }, [handleFile])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFile(file)
    }
    // Reset input so the same file can be re-selected
    e.target.value = ''
  }, [handleFile])

  const handleUpload = useCallback(() => {
    if (parsedRows && parsedRows.length > 0) {
      uploadMutation.mutate(parsedRows)
    }
  }, [parsedRows, uploadMutation])

  const handleReset = useCallback(() => {
    reset()
    setSelectedFile(null)
    uploadMutation.reset()
  }, [reset, uploadMutation])

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const isUploading = uploadMutation.isPending
  const isComplete = uploadMutation.isSuccess

  return (
    <div className="col-span-8 bg-surface-container-low p-8 border-l-4 border-primary animate-wipe-in-v">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        onChange={handleFileChange}
        className="hidden"
      />
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !selectedFile && fileInputRef.current?.click()}
        className={`border-2 border-dashed p-12 flex flex-col items-center justify-center group transition-colors ${
          isDragOver
            ? 'border-primary bg-primary/5'
            : selectedFile
              ? 'border-outline-variant/30 cursor-default'
              : 'border-outline-variant/50 cursor-pointer hover:border-primary/50'
        }`}
      >
        <span className={`material-symbols-outlined text-5xl transition-colors ${
          isDragOver ? 'text-primary' : 'text-outline group-hover:text-primary'
        }`}>
          cloud_upload
        </span>
        <p className="mt-4 font-headline font-bold text-on-surface tracking-widest">
          {isDragOver ? 'Drop file here' : t('dragDropAssetManifest')}
        </p>
        <p className="text-[10px] text-outline mt-2">
          {t('supportedFormats')} (max 50 MB)
        </p>

        {/* File selected / parsing / parsed state */}
        {selectedFile && (
          <div className="mt-6 flex flex-col items-center gap-3 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 bg-surface-container px-4 py-2 border border-outline-variant/20">
              <span className="material-symbols-outlined text-primary text-sm">description</span>
              <span className="text-xs font-mono text-on-surface">{selectedFile.name}</span>
              <span className="text-[10px] text-outline">({formatSize(selectedFile.size)})</span>
              <button
                type="button"
                onClick={handleReset}
                className="material-symbols-outlined text-sm text-outline hover:text-error ml-2"
              >
                close
              </button>
            </div>

            {/* Parse error */}
            {parseError && (
              <div className="text-xs text-error bg-error/10 px-4 py-2 border border-error/20 w-full text-center">
                {parseError}
              </div>
            )}

            {/* Parsing progress */}
            {isParsing && (
              <div className="w-full space-y-1">
                <div className="flex justify-between text-[10px] text-outline">
                  <span>Parsing...</span>
                  <span>{progress ? `${progress.current.toLocaleString()} rows` : t('readingFile')}</span>
                </div>
                <div className="h-1 w-full bg-surface-container-highest">
                  <div className="h-full bg-primary animate-pulse" style={{ width: '60%' }} />
                </div>
              </div>
            )}

            {/* Parsed successfully */}
            {parsedRows && !isParsing && (
              <div className="w-full space-y-3">
                <div className="text-xs text-primary-container bg-primary-container/10 px-4 py-2 border border-primary-container/20 text-center">
                  Parsed {parsedRows.length.toLocaleString()} rows successfully
                </div>

                {/* Upload error */}
                {uploadMutation.isError && (
                  <div className="text-xs text-error bg-error/10 px-4 py-2 border border-error/20 text-center">
                    Upload failed: {uploadMutation.error instanceof Error ? uploadMutation.error.message : t('unknownError')}
                  </div>
                )}

                {/* Upload success */}
                {isComplete && (
                  <div className="text-xs text-primary bg-primary/10 px-4 py-2 border border-primary/20 text-center font-bold">
                    Upload complete. Check staging table below.
                  </div>
                )}

                {/* Upload button */}
                {!isComplete && (
                  <button
                    type="button"
                    onClick={handleUpload}
                    disabled={isUploading || parsedRows.length === 0}
                    className="w-full bg-primary text-on-primary px-8 py-3 font-headline font-bold text-xs tracking-widest hover:brightness-110 transition-all disabled:opacity-50"
                  >
                    {isUploading
                      ? 'Processing & Matching...'
                      : `Upload & Match ${parsedRows.length.toLocaleString()} Rows`}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Browse button when no file selected */}
        {!selectedFile && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              fileInputRef.current?.click()
            }}
            className="mt-8 bg-primary text-on-primary px-8 py-3 font-headline font-bold text-xs tracking-widest hover:brightness-110 transition-all"
          >
            {t('browseLocalFiles')}
          </button>
        )}
      </div>
    </div>
  )
}
