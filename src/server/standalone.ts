import 'dotenv/config'
import { serve } from '@hono/node-server'
import { createApp } from './index.js'
import { scheduleRevokedTokenCleanup } from './lib/token-cleanup.js'

const PORT = Number(process.env.API_PORT ?? '3333')

const app = createApp()

scheduleRevokedTokenCleanup()

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`DAMS API server running on http://localhost:${info.port}`)
})
