import * as XLSX from 'xlsx'

/**
 * Export an array of objects as an Excel (.xlsx) file.
 */
export function exportToExcel(
  data: readonly Record<string, unknown>[],
  filename: string,
  sheetName = 'Sheet1',
): void {
  const ws = XLSX.utils.json_to_sheet(data as Record<string, unknown>[])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  XLSX.writeFile(wb, `${filename}.xlsx`)
}

/**
 * Export data as a multi-sheet Excel (.xlsx) file.
 */
export function exportToExcelMultiSheet(
  sheets: readonly { readonly name: string; readonly data: readonly Record<string, unknown>[] }[],
  filename: string,
): void {
  const wb = XLSX.utils.book_new()
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(sheet.data as Record<string, unknown>[])
    XLSX.utils.book_append_sheet(wb, ws, sheet.name)
  }
  XLSX.writeFile(wb, `${filename}.xlsx`)
}

/**
 * Export an array of objects as a CSV file.
 */
export function exportToCSV(
  data: readonly Record<string, unknown>[],
  filename: string,
): void {
  const ws = XLSX.utils.json_to_sheet(data as Record<string, unknown>[])
  const csv = XLSX.utils.sheet_to_csv(ws)
  downloadBlob(csv, `${filename}.csv`, 'text/csv')
}

/**
 * Export arbitrary data as a JSON file.
 */
export function exportToJSON(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2)
  downloadBlob(json, `${filename}.json`, 'application/json')
}

/**
 * Build an ISO date string (YYYY-MM-DD) for use in filenames.
 */
export function todayStamp(): string {
  return new Date().toISOString().slice(0, 10)
}

function downloadBlob(content: string, filename: string, type: string): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
