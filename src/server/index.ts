import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { secureHeaders } from 'hono/secure-headers'
import { bodyLimit } from 'hono/body-limit'
import authRoutes from './routes/auth.js'
import dashboardRoutes from './routes/dashboard.js'
import serverRoutes from './routes/servers.js'
import dataCenterRoutes from './routes/data-centers.js'
import organizationRoutes from './routes/organizations.js'
import dictionaryRoutes from './routes/dictionary.js'
import importRoutes from './routes/import.js'
import settingsRoutes from './routes/settings.js'
import searchRoutes from './routes/search.js'
import auditRoutes from './routes/audit.js'

const MAX_BODY_BYTES = 10 * 1024 * 1024 // 10 MB

function parseAllowedOrigins(raw: string | undefined): readonly string[] {
  if (!raw) return ['http://localhost:5173', 'http://localhost:3000']
  return raw.split(',').map((s) => s.trim()).filter(Boolean)
}

export function createApp(): Hono {
  const app = new Hono()

  const allowedOrigins = parseAllowedOrigins(process.env.ALLOWED_ORIGINS)

  app.use(
    '/*',
    cors({
      origin: (origin) => (allowedOrigins.includes(origin) ? origin : null),
      credentials: true,
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type'],
      maxAge: 600,
    }),
  )

  app.use(
    '/*',
    secureHeaders({
      strictTransportSecurity: 'max-age=31536000; includeSubDomains',
      xContentTypeOptions: 'nosniff',
      xFrameOptions: 'DENY',
      referrerPolicy: 'strict-origin-when-cross-origin',
      xPermittedCrossDomainPolicies: 'none',
      crossOriginOpenerPolicy: 'same-origin',
      crossOriginResourcePolicy: 'same-origin',
    }),
  )

  app.use(
    '/api/*',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) =>
        c.json(
          {
            success: false,
            error: `Request body exceeds ${MAX_BODY_BYTES} bytes`,
            code: 'PAYLOAD_TOO_LARGE',
          },
          413,
        ),
    }),
  )

  app.use('/*', logger())

  app.route('/api/auth', authRoutes)
  app.route('/api/dashboard', dashboardRoutes)
  app.route('/api/servers', serverRoutes)
  app.route('/api/data-centers', dataCenterRoutes)
  app.route('/api/organizations', organizationRoutes)
  app.route('/api/dictionary', dictionaryRoutes)
  app.route('/api/import', importRoutes)
  app.route('/api/settings', settingsRoutes)
  app.route('/api/search', searchRoutes)
  app.route('/api/audit-log', auditRoutes)

  app.get('/api/health', (c) => {
    return c.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } })
  })

  return app
}
