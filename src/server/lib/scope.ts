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
    select: { id: true },
  })

  if (!org) return [orgCode]

  const allOrgs = await prisma.organization.findMany({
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

  switch (perms.dataScope) {
    case 'global':
      return {}

    case 'subgroup': {
      const codes = await getChildOrgCodes(user.orgCode)
      return {
        OR: [
          { uploaderUnitCode: { in: [...codes] } },
          { businessGroup: { in: [...codes] } },
          { subGroup: { in: [...codes] } },
        ],
      }
    }

    case 'own_bu':
      return {
        OR: [
          { uploaderUnitCode: user.orgCode },
          { businessGroup: user.orgCode },
          { subGroup: user.orgCode },
        ],
      }

    case 'restricted':
      return {
        OR: [
          { uploaderUnitCode: user.orgCode },
          { businessGroup: user.orgCode },
          { subGroup: user.orgCode },
        ],
      }

    default:
      return { uploaderUnitCode: '__none__' }
  }
}

/**
 * Build a Prisma where clause for data center queries based on data scope.
 */
export async function dataCenterScopeFilter(
  user: ScopeUser,
): Promise<Prisma.DataCenterWhereInput> {
  const perms = getPermissions(user.role)

  switch (perms.dataScope) {
    case 'global':
      return {}

    case 'subgroup': {
      const codes = await getChildOrgCodes(user.orgCode)
      return { ownerUnitCode: { in: [...codes] } }
    }

    case 'own_bu':
      return { ownerUnitCode: user.orgCode }

    case 'restricted':
      return { ownerUnitCode: user.orgCode }

    default:
      return { ownerUnitCode: '__none__' }
  }
}

/**
 * Build a Prisma where clause for audit log queries based on data scope.
 */
export async function auditLogScopeFilter(
  user: ScopeUser,
): Promise<Prisma.AuditLogWhereInput> {
  const perms = getPermissions(user.role)

  switch (perms.dataScope) {
    case 'global':
      return {}

    case 'subgroup':
      return { actor: user.userId }

    case 'own_bu':
      return { actor: user.userId }

    default:
      return { actor: '__none__' }
  }
}
