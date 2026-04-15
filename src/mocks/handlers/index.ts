import { authHandlers } from './auth'
import { dashboardHandlers } from './dashboard'
import { serverHandlers } from './servers'

export const handlers = [...authHandlers, ...dashboardHandlers, ...serverHandlers]
