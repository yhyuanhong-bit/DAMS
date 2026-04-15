import Fuse from 'fuse.js'

interface DictEntry {
  readonly id: string
  readonly category: string
  readonly standardVal: string
  readonly aliasVals: readonly string[]
  readonly autoMap: boolean
}

export interface FuzzyMatchResult {
  readonly matched: boolean
  readonly standardVal: string | null
  readonly confidence: number
  readonly original: string
  readonly status: 'ready' | 'auto_corrected' | 'action_required'
}

/** Uppercase, collapse whitespace to hyphens, strip non-alphanumeric except hyphens */
export function sanitizeSN(sn: string): string {
  return sn.trim().toUpperCase().replace(/\s+/g, '-')
}

/** Strip whitespace and anything that is not a digit or dot */
export function sanitizeIP(ip: string): string {
  return ip.trim().replace(/\s+/g, '').replace(/[^\d.]/g, '')
}

/** Normalize memory/storage units: "32G" | "32gb" | "32 G" -> "32GB" */
export function normalizeUnit(value: string): string {
  const match = value.match(/(\d+)\s*(gb|tb|mb|g|t|m)\b/i)
  if (!match) return value.trim()
  const [, num, rawUnit] = match
  const unitUpper = rawUnit.toUpperCase()
  const unitMap: Record<string, string> = {
    G: 'GB',
    GB: 'GB',
    T: 'TB',
    TB: 'TB',
    M: 'MB',
    MB: 'MB',
  }
  return `${num}${unitMap[unitUpper] ?? unitUpper}`
}

/** Build a Fuse index for a set of dictionary entries in a given category */
function buildFuseIndex(entries: readonly DictEntry[]): Fuse<{ value: string; standardVal: string }> {
  const searchItems: Array<{ value: string; standardVal: string }> = []

  for (const entry of entries) {
    searchItems.push({ value: entry.standardVal, standardVal: entry.standardVal })
    for (const alias of entry.aliasVals) {
      searchItems.push({ value: alias, standardVal: entry.standardVal })
    }
  }

  return new Fuse(searchItems, {
    keys: ['value'],
    threshold: 0.4,
    includeScore: true,
    isCaseSensitive: false,
    minMatchCharLength: 2,
  })
}

/** Cache Fuse indices by category to avoid rebuilding on every row */
const fuseCache = new Map<string, { index: Fuse<{ value: string; standardVal: string }>; hash: string }>()

function getCategoryHash(entries: readonly DictEntry[]): string {
  return entries.map((e) => `${e.id}:${e.standardVal}:${e.aliasVals.join(',')}`).join('|')
}

/**
 * Fuzzy-match an input value against dictionary entries for a specific category.
 *
 * Matching tiers:
 * - Exact match (input is standardVal or in aliasVals) -> ready, confidence 1.0
 * - Fuse score > 0.85 equivalent -> auto_corrected
 * - Fuse score 0.60-0.85 -> action_required (with suggestion)
 * - Below 0.60 -> action_required (no suggestion)
 */
export function fuzzyMatch(
  input: string,
  category: string,
  dictionary: readonly DictEntry[],
): FuzzyMatchResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { matched: false, standardVal: null, confidence: 0, original: input, status: 'action_required' }
  }

  const entriesForCategory = dictionary.filter((e) => e.category === category)
  if (entriesForCategory.length === 0) {
    return { matched: false, standardVal: null, confidence: 0, original: input, status: 'action_required' }
  }

  const lowerInput = trimmed.toLowerCase()

  // Tier 1: Exact match against standardVal or aliasVals
  for (const entry of entriesForCategory) {
    if (entry.standardVal.toLowerCase() === lowerInput) {
      return { matched: true, standardVal: entry.standardVal, confidence: 1.0, original: input, status: 'ready' }
    }
    for (const alias of entry.aliasVals) {
      if (alias.toLowerCase() === lowerInput) {
        return { matched: true, standardVal: entry.standardVal, confidence: 1.0, original: input, status: 'ready' }
      }
    }
  }

  // Tier 2+3: Fuzzy match via Fuse.js
  const hash = getCategoryHash(entriesForCategory)
  const cached = fuseCache.get(category)
  const fuse = (cached && cached.hash === hash)
    ? cached.index
    : (() => {
        const idx = buildFuseIndex(entriesForCategory)
        fuseCache.set(category, { index: idx, hash })
        return idx
      })()

  const results = fuse.search(trimmed)

  if (results.length === 0) {
    return { matched: false, standardVal: null, confidence: 0, original: input, status: 'action_required' }
  }

  const best = results[0]
  // Fuse score is 0 = perfect match, 1 = no match. Convert to confidence percentage.
  const confidence = Math.round((1 - (best.score ?? 1)) * 100) / 100

  if (confidence >= 0.85) {
    return {
      matched: true,
      standardVal: best.item.standardVal,
      confidence,
      original: input,
      status: 'auto_corrected',
    }
  }

  if (confidence >= 0.60) {
    return {
      matched: false,
      standardVal: best.item.standardVal,
      confidence,
      original: input,
      status: 'action_required',
    }
  }

  return {
    matched: false,
    standardVal: best.item.standardVal,
    confidence,
    original: input,
    status: 'action_required',
  }
}

/** Clear the Fuse cache (useful after dictionary updates) */
export function clearFuseCache(): void {
  fuseCache.clear()
}
