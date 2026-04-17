import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { prisma } from '../db.js'
import { generateToken, comparePassword, verifyToken } from '../auth.js'
import { authMiddleware, getUser } from '../middleware.js'
import { loginSchema } from '../schemas.js'
import { ErrorCode, errorResponse } from '../lib/errors.js'

const auth = new Hono()

auth.post('/login', zValidator('json', loginSchema), async (c) => {
  const body = c.req.valid('json')

  const user = await prisma.user.findUnique({
    where: { username: body.username },
  })

  // Note: return identical generic 'Invalid credentials' message for inactive/nonexistent/wrong-pw
  // to avoid user enumeration. The `code` differentiates for logging/ops, not for UI messaging.
  // Soft-deleted users are treated exactly like nonexistent — no hint that
  // the account ever existed.
  if (!user || user.deletedAt) {
    return errorResponse(c, ErrorCode.INVALID_CREDENTIALS, 'Invalid credentials', 401)
  }
  if (!user.active) {
    return errorResponse(c, ErrorCode.ACCOUNT_INACTIVE, 'Invalid credentials', 401)
  }

  const valid = await comparePassword(body.password, user.passwordHash)
  if (!valid) {
    return errorResponse(c, ErrorCode.INVALID_CREDENTIALS, 'Invalid credentials', 401)
  }

  const { token } = generateToken(user.id, user.role)

  await prisma.auditLog.create({
    data: {
      action: 'login',
      entity: 'user',
      entityId: user.id,
      actor: user.username,
      detail: `User login: ${user.username}`,
    },
  })

  return c.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.name,
        role: user.role,
        orgCode: user.orgCode,
        clearanceLevel: user.clearanceLevel,
      },
    },
  })
})

auth.post('/logout', async (c) => {
  // Revoke the current token so it cannot be reused even if the client keeps
  // the bearer string. Uses Authorization header directly (not authMiddleware)
  // so a malformed/already-expired token still gets a clean 200 response.
  const authHeader = c.req.header('Authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7)
    const payload = verifyToken(token)
    if (payload) {
      const expiresAt = new Date(payload.exp * 1000)
      // upsert — idempotent if the client calls logout twice.
      await prisma.revokedToken.upsert({
        where: { jti: payload.jti },
        create: { jti: payload.jti, userId: payload.userId, expiresAt },
        update: {},
      })
    }
  }
  return c.json({ success: true, data: { message: 'Logged out successfully' } })
})

auth.get('/me', authMiddleware, async (c) => {
  const { userId } = getUser(c)

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { org: true },
  })

  if (!user || user.deletedAt) {
    return errorResponse(c, ErrorCode.NOT_FOUND, 'User not found', 404)
  }

  return c.json({
    success: true,
    data: {
      id: user.id,
      username: user.username,
      displayName: user.name,
      role: user.role,
      orgCode: user.orgCode,
      orgName: user.org?.name ?? null,
      clearanceLevel: user.clearanceLevel,
    },
  })
})

export default auth
