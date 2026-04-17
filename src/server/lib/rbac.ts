import type { Context, Next } from 'hono'
import { getUser } from '../middleware.js'
import {
  getPermissions,
  type PermissionKey,
  type RolePermissions,
} from '../../shared/permissions.js'
import { ErrorCode, errorResponse } from './errors.js'

export { getPermissions }
export type { PermissionKey, RolePermissions }

export function requirePermission(permission: PermissionKey) {
  return async (c: Context, next: Next): Promise<Response | void> => {
    const { role } = getUser(c)
    const perms = getPermissions(role)
    const value = perms[permission]

    if (value === false || value === 'restricted') {
      return errorResponse(
        c,
        ErrorCode.FORBIDDEN,
        `Forbidden: insufficient permission (${permission})`,
        403,
      )
    }

    await next()
  }
}

export function requireRole(...roles: readonly string[]) {
  return async (c: Context, next: Next): Promise<Response | void> => {
    const { role } = getUser(c)

    if (!roles.includes(role)) {
      return errorResponse(
        c,
        ErrorCode.FORBIDDEN,
        `Forbidden: requires role ${roles.join(' or ')}`,
        403,
      )
    }

    await next()
  }
}
