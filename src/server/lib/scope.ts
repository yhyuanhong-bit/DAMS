import { prisma } from '../db.js'
import { getPermissions } from './rbac.js'
import type { Prisma } from '../../generated/prisma/client.js'

interface ScopeUser {
  readonly userId: string
  readonly role: string
  readonly orgCode: string
}

/**
 * Retrieve the orgCode for a user from the database.
 */
export async function getUserOrgCode(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { orgCode: true },
  })
  return user?.orgCode ?? ''
}

/**
 * Find all child org codes under a given org (recursively).
 */
async function getChildOrgCodes(orgCode: string): Promise<readonly string[]> {
  const org = await prisma.organization.findUnique({
    where: { code: orgCode },
    select: { id: true, deletedAt: true },
  })

  if (!org || org.deletedAt) return [orgCode]

  const allOrgs = await prisma.organization.findMany({
    where: { deletedAt: null },
    select: { id: true, code: true, parentId: true },
  })

  const codes: string[] = [orgCode]
  const queue = [org.id]

  while (queue.length > 0) {
    const parentId = queue.shift()!
    for (const child of allOrgs) {
      if (child.parentId === parentId) {
        codes.push(child.code)
        queue.push(child.id)
      }
    }
  }

  return codes
}

/**
 * Build a Prisma where clause for server queries based on data scope.
 */
export async function serverScopeFilter(
  user: ScopeUser,
): Promise<Prisma.ServerWhereInput> {
  const perms = getPermissions(user.role)

  // Soft-delete default: every scope hides deletedAt != null. Admin views that
  // want to include deleted rows should override this by not calling the helper.
  const base: Prisma.ServerWhereInput = { deletedAt: null }

  switch (perms.dataScope) {
    case 'global':
      return base

    case 'subgroup': {
      const codes = await getChildOrgCodes(user.orgCode)
      return {
        ...base,
        OR: [
          { uploaderUnitCode: { in: [...codes] } },
          { businessGroup: { in: [...codes] } },
          { subGroup: { in: [...codes] } },
        ],
      }
    }

    case 'own_bu':
      return {
        ...base,
        OR: [
          { uploaderUnitCode: user.orgCode },
          { businessGroup: user.orgCode },
          { subGroup: user.orgCode },
        ],
      }

    case 'restricted':
      return {
        ...base,
        OR: [
          { uploaderUnitCode: user.orgCode },
          { businessGroup: user.orgCode },
          { subGroup: user.orgCode },
        ],
      }

    default:
      return { ...base, uploaderUnitCode: '__none__' }
  }
}

/**
 * Build a Prisma where clause for data center queries based on data scope.
 */
export async function dataCenterScopeFilter(
  user: ScopeUser,
): Promise<Prisma.DataCenterWhereInput> {
  const perms = getPermissions(user.role)
  const base: Prisma.DataCenterWhereInput = { deletedAt: null }

  switch (perms.dataScope) {
    case 'global':
      return base

    case 'subgroup': {
      const codes = await getChildOrgCodes(user.orgCode)
      return { ...base, ownerUnitCode: { in: [...codes] } }
    }

    case 'own_bu':
      return { ...base, ownerUnitCode: user.orgCode }

    case 'restricted':
      return { ...base, ownerUnitCode: user.orgCode }

    default:
      return { ...base, ownerUnitCode: '__none__' }
  }
}

/**
 * Build a Prisma where clause for audit log queries based on data scope.
 * Returns a Promise for symmetry with serverScopeFilter/dataCenterScopeFilter
 * (both of which may do async org-hierarchy lookups).
 */
export function auditLogScopeFilter(
  user: ScopeUser,
): Promise<Prisma.AuditLogWhereInput> {
  const perms = getPermissions(user.role)

  switch (perms.dataScope) {
    case 'global':
      return Promise.resolve({})

    case 'subgroup':
      return Promise.resolve({ actor: user.userId })

    case 'own_bu':
      return Promise.resolve({ actor: user.userId })

    default:
      return Promise.resolve({ actor: '__none__' })
  }
}
