import { authHandlers } from './auth'
import { dashboardHandlers } from './dashboard'
import { serverHandlers } from './servers'
import { dataCenterHandlers } from './data-centers'
import { organizationHandlers } from './organizations'
import { dictionaryHandlers } from './dictionary'
import { importHandlers } from './import'
import { settingsHandlers } from './settings'

export const handlers = [
  ...authHandlers,
  ...dashboardHandlers,
  ...serverHandlers,
  ...dataCenterHandlers,
  ...organizationHandlers,
  ...dictionaryHandlers,
  ...importHandlers,
  ...settingsHandlers,
]
