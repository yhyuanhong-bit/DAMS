import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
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

export function createApp(): Hono {
  const app = new Hono()

  app.use('/*', cors())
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
