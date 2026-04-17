/**
 * Centralized React Query key factory.
 *
 * Rules:
 *   - Every resource has a top-level `all` tuple that invalidates the whole branch.
 *   - `list()` / `detail()` / scoped variants share the same prefix so a single
 *     `invalidateQueries({ queryKey: qk.<resource>.all })` clears every dependent cache.
 *   - Never hand-write queryKey arrays in features — always go through `qk`.
 */

type FiltersRecord = Readonly<Record<string, unknown>>

export const qk = {
  servers: {
    all: ['servers'] as const,
    list: (filters: FiltersRecord) => ['servers', 'list', filters] as const,
    detail: (sn: string) => ['servers', 'detail', sn] as const,
  },
  dataCenters: {
    all: ['data-centers'] as const,
    list: () => ['data-centers', 'list'] as const,
    detail: (id: string) => ['data-centers', 'detail', id] as const,
  },
  organizations: {
    all: ['organizations'] as const,
    list: () => ['organizations', 'list'] as const,
    detail: (id: string) => ['organizations', 'detail', id] as const,
  },
  dictionary: {
    all: ['dictionary'] as const,
    entries: (category?: string) =>
      (category ? (['dictionary', 'entries', category] as const) : (['dictionary', 'entries'] as const)),
    requests: (status?: string) =>
      (status ? (['dictionary', 'requests', status] as const) : (['dictionary', 'requests'] as const)),
    auditLog: () => ['dictionary', 'audit-log'] as const,
  },
  dashboard: {
    all: ['dashboard'] as const,
    stats: () => ['dashboard', 'stats'] as const,
    anomalies: () => ['dashboard', 'anomalies'] as const,
    recentImports: () => ['dashboard', 'recent-imports'] as const,
    orgDistribution: () => ['dashboard', 'org-distribution'] as const,
  },
  pendingActions: {
    all: ['pending-actions'] as const,
    requests: () => ['pending-actions', 'requests'] as const,
    staging: () => ['pending-actions', 'staging'] as const,
    stale: () => ['pending-actions', 'stale'] as const,
    activeImports: () => ['pending-actions', 'active-imports'] as const,
  },
  import: {
    all: ['import'] as const,
    staging: (batchId?: string | null) =>
      (batchId ? (['import', 'staging', batchId] as const) : (['import', 'staging'] as const)),
  },
  settings: {
    all: ['settings'] as const,
    rbac: () => ['settings', 'rbac'] as const,
  },
  auditLog: {
    all: ['audit-log'] as const,
    list: (filters: FiltersRecord) => ['audit-log', 'list', filters] as const,
  },
  search: {
    all: ['search'] as const,
    query: (q: string) => ['search', 'query', q] as const,
  },
} as const
