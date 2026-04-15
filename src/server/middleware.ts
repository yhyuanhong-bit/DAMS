import type { Context, Next } from 'hono'
import { verifyToken } from './auth.js'

interface AuthUser {
  readonly userId: string
  readonly role: string
}

export async function authMiddleware(c: Context, next: Next): Promise<Response | void> {
  const authHeader = c.req.header('Authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, error: 'Missing or invalid authorization header' }, 401)
  }

  const token = authHeader.slice(7)
  const payload = verifyToken(token)

  if (!payload) {
    return c.json({ success: false, error: 'Invalid or expired token' }, 401)
  }

  c.set('user', { userId: payload.userId, role: payload.role } satisfies AuthUser)
  await next()
}

export function getUser(c: Context): AuthUser {
  return c.get('user') as AuthUser
}
