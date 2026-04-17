#!/usr/bin/env node
/**
 * i18n completeness checker
 * Scans all .tsx files for hardcoded English strings that should use t()
 * Run: node scripts/check-i18n.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.join(__dirname, '..', 'src')

// Skip generated, backend, mock, and route-tree files when scanning for i18n strings.
const EXCLUDED_DIR_NAMES = new Set(['generated', 'server', 'mocks', 'i18n', 'assets', 'styles'])
const EXCLUDED_FILE_NAMES = new Set(['routeTree.gen.ts', 'vite-env.d.ts'])

function findTsxFiles(dir) {
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.')) continue
      if (entry.name === 'node_modules') continue
      if (EXCLUDED_DIR_NAMES.has(entry.name)) continue
      results.push(...findTsxFiles(full))
    } else if (entry.name.endsWith('.tsx')) {
      if (EXCLUDED_FILE_NAMES.has(entry.name)) continue
      results.push(full)
    }
  }
  return results
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
  const lines = content.split('\n')
  const issues = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineNum = i + 1

    // Skip non-content lines
    if (line.trim().startsWith('import') || line.trim().startsWith('//') ||
        line.trim().startsWith('*') || line.trim().startsWith('type ') ||
        line.trim().startsWith('interface ') || line.trim().startsWith('export type') ||
        line.trim().startsWith('export interface')) continue
    if (line.includes('className') || line.includes('material-symbols') ||
        line.includes('queryKey') || line.includes('mutationFn')) continue

    // 1. ?? 'English Fallback'
    for (const m of line.matchAll(/\?\?\s*['"]([A-Z][a-z]+(?:\s+[A-Za-z]+)*)['"/]/g)) {
      issues.push({ line: lineNum, type: 'fallback', text: m[1] })
    }

    // 2. Standalone 'Multi Word English' not in t()
    for (const m of line.matchAll(/'([A-Z][a-z]+(?:\s+[A-Za-z.]+)+(?:\.\.\.)?)'(?!\s*[,\]])/g)) {
      if (m[1].length < 5) continue
      if (line.includes('t(') || line.includes("to='") || line.includes('to="') ||
          line.includes('queryKey') || line.includes('console.')) continue
      issues.push({ line: lineNum, type: 'string', text: m[1] })
    }

    // 3. Hardcoded title/placeholder/aria-label attributes
    for (const m of line.matchAll(/(title|placeholder|aria-label)=['"]([A-Za-z][A-Za-z\s]{3,})['"]/g)) {
      if (line.includes('{')) continue
      issues.push({ line: lineNum, type: 'attr', text: `${m[1]}="${m[2]}"` })
    }

    // 4. label: 'English' in arrays (except language names)
    for (const m of line.matchAll(/label:\s*['"]([A-Z][a-z]+(?:\s+[A-Za-z]+)*)['"/]/g)) {
      if (line.includes('t(')) continue
      // Allow language native names
      if (['English', '繁體中文', '简体中文'].includes(m[1])) continue
      issues.push({ line: lineNum, type: 'label', text: m[1] })
    }
  }

  return issues
}

// Check locale key alignment
function checkLocaleAlignment() {
  const localeDir = path.join(srcDir, 'i18n', 'locales')
  const langs = ['en', 'zh-TW', 'zh-CN']
  const issues = []

  const enDir = path.join(localeDir, 'en')
  if (!fs.existsSync(enDir)) return issues

  const namespaces = fs.readdirSync(enDir).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''))

  for (const ns of namespaces) {
    const data = {}
    for (const lang of langs) {
      const file = path.join(localeDir, lang, `${ns}.json`)
      try {
        data[lang] = JSON.parse(fs.readFileSync(file, 'utf8'))
      } catch {
        issues.push(`MISSING FILE: ${lang}/${ns}.json`)
      }
    }

    if (!data.en) continue
    const enKeys = new Set(Object.keys(data.en))

    for (const lang of ['zh-TW', 'zh-CN']) {
      if (!data[lang]) continue
      const langKeys = new Set(Object.keys(data[lang]))
      for (const k of enKeys) {
        if (!langKeys.has(k)) issues.push(`MISSING KEY: ${lang}/${ns}.${k}`)
      }
      for (const k of langKeys) {
        if (!enKeys.has(k)) issues.push(`EXTRA KEY: ${lang}/${ns}.${k}`)
      }
    }

    // Check untranslated (same as English)
    // Skip keys that are intentionally the same (technical formats, placeholders with no linguistic content)
    const allowSameKeys = new Set([
      'serialNumberPlaceholder', 'mgmtIpPlaceholder', 'networkInterfacesPlaceholder',
      'cpuModelPlaceholder', 'modelPlaceholder', 'namePlaceholder',
    ])
    for (const [k, v] of Object.entries(data.en)) {
      if (typeof v !== 'string' || v.length <= 3) continue
      if (allowSameKeys.has(k)) continue
      // Skip if value contains mostly non-alpha (technical: IPs, formats, codes)
      if (/^[\d.\-:\/x,\s]+$/.test(v)) continue
      for (const lang of ['zh-TW', 'zh-CN']) {
        if (data[lang]?.[k] === v) {
          issues.push(`UNTRANSLATED: ${lang}/${ns}.${k} = "${v}"`)
        }
      }
    }
  }

  return issues
}

// Main — scan entire src/ tree; EXCLUDED_DIR_NAMES filters out generated/server/mocks/etc.
const dirs = [srcDir]

let totalIssues = 0

console.log('🔍 Scanning for hardcoded English strings...\n')

for (const dir of dirs) {
  if (!fs.existsSync(dir)) continue
  const files = findTsxFiles(dir)
  for (const file of files) {
    const issues = scanFile(file)
    if (issues.length > 0) {
      const rel = path.relative(path.join(__dirname, '..'), file)
      console.log(`❌ ${rel}`)
      for (const issue of issues) {
        console.log(`   L${issue.line}: [${issue.type}] ${issue.text}`)
      }
      totalIssues += issues.length
    }
  }
}

console.log('\n🔍 Checking locale file alignment...\n')

const localeIssues = checkLocaleAlignment()
for (const issue of localeIssues) {
  console.log(`❌ ${issue}`)
}
totalIssues += localeIssues.length

console.log('')
if (totalIssues === 0) {
  console.log('✅ i18n check passed — 0 issues')
  process.exit(0)
} else {
  console.log(`❌ ${totalIssues} i18n issues found`)
  process.exit(1)
}
