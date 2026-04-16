import type { Context, Next } from 'hono'
import { verifyToken } from './auth.js'
import { prisma } from './db.js'

interface AuthUser {
  readonly userId: string
  readonly role: string
  readonly orgCode: string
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

  // Fetch orgCode from database for scope filtering
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { orgCode: true },
  })

  c.set('user', {
    userId: payload.userId,
    role: payload.role,
    orgCode: user?.orgCode ?? '',
  } satisfies AuthUser)
  await next()
}

export function getUser(c: Context): AuthUser {
  return c.get('user') as AuthUser
}
