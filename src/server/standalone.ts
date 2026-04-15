import 'dotenv/config'
import { serve } from '@hono/node-server'
import { createApp } from './index.js'

const PORT = Number(process.env.API_PORT ?? '3333')

const app = createApp()

serve({ fetch: app.fetch, port: PORT }, (info) => {
  // eslint-disable-next-line no-console
  console.log(`DAMS API server running on http://localhost:${info.port}`)
})
