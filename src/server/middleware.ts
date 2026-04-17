import type { Context, Next } from 'hono'
import { verifyToken } from './auth.js'
import { prisma } from './db.js'
import { ErrorCode, errorResponse } from './lib/errors.js'

interface AuthUser {
  readonly userId: string
  readonly role: string
  readonly orgCode: string
  readonly jti: string
}

export async function authMiddleware(c: Context, next: Next): Promise<Response | void> {
  const authHeader = c.req.header('Authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(c, ErrorCode.UNAUTHORIZED, 'Missing or invalid authorization header', 401)
  }

  const token = authHeader.slice(7)
  const payload = verifyToken(token)

  if (!payload) {
    return errorResponse(c, ErrorCode.TOKEN_EXPIRED, 'Invalid or expired token', 401)
  }

  // Revocation check: if this jti is in the blacklist, reject even if the
  // signature is valid and the token is not yet expired.
  const revoked = await prisma.revokedToken.findUnique({
    where: { jti: payload.jti },
    select: { jti: true },
  })
  if (revoked) {
    return errorResponse(c, ErrorCode.TOKEN_EXPIRED, 'Token has been revoked', 401)
  }

  // Fetch user for scope filtering + account-state checks. Soft-deleted or
  // deactivated accounts cannot use their token even if the signature is valid.
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { orgCode: true, active: true, deletedAt: true },
  })

  if (!user || user.deletedAt || !user.active) {
    return errorResponse(c, ErrorCode.ACCOUNT_INACTIVE, 'Account is no longer active', 401)
  }

  c.set('user', {
    userId: payload.userId,
    role: payload.role,
    orgCode: user.orgCode,
    jti: payload.jti,
  } satisfies AuthUser)
  await next()
}

export function getUser(c: Context): AuthUser {
  return c.get('user') as AuthUser
}
