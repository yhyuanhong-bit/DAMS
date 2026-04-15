import { Hono } from 'hono'
import { prisma } from '../db.js'
import { generateToken, comparePassword } from '../auth.js'
import { authMiddleware, getUser } from '../middleware.js'

const auth = new Hono()

auth.post('/login', async (c) => {
  const body = await c.req.json<{ username?: string; password?: string }>()

  if (!body.username || !body.password) {
    return c.json({ success: false, error: 'Username and password are required' }, 400)
  }

  const user = await prisma.user.findUnique({
    where: { username: body.username },
  })

  if (!user || !user.active) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401)
  }

  const valid = await comparePassword(body.password, user.passwordHash)
  if (!valid) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401)
  }

  const token = generateToken(user.id, user.role)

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

auth.post('/logout', (c) => {
  return c.json({ success: true, data: { message: 'Logged out successfully' } })
})

auth.get('/me', authMiddleware, async (c) => {
  const { userId } = getUser(c)

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { org: true },
  })

  if (!user) {
    return c.json({ success: false, error: 'User not found' }, 404)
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
