import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import enCommon from './locales/en/common.json'
import enSidebar from './locales/en/sidebar.json'
import enAuth from './locales/en/auth.json'
import enDashboard from './locales/en/dashboard.json'
import enInventory from './locales/en/inventory.json'
import enDataCenters from './locales/en/dataCenters.json'
import enOrganizations from './locales/en/organizations.json'
import enDictionary from './locales/en/dictionary.json'
import enImport from './locales/en/import.json'
import enSettings from './locales/en/settings.json'
import enAudit from './locales/en/audit.json'

import zhTWCommon from './locales/zh-TW/common.json'
import zhTWSidebar from './locales/zh-TW/sidebar.json'
import zhTWAuth from './locales/zh-TW/auth.json'
import zhTWDashboard from './locales/zh-TW/dashboard.json'
import zhTWInventory from './locales/zh-TW/inventory.json'
import zhTWDataCenters from './locales/zh-TW/dataCenters.json'
import zhTWOrganizations from './locales/zh-TW/organizations.json'
import zhTWDictionary from './locales/zh-TW/dictionary.json'
import zhTWImport from './locales/zh-TW/import.json'
import zhTWSettings from './locales/zh-TW/settings.json'
import zhTWAudit from './locales/zh-TW/audit.json'

import zhCNCommon from './locales/zh-CN/common.json'
import zhCNSidebar from './locales/zh-CN/sidebar.json'
import zhCNAuth from './locales/zh-CN/auth.json'
import zhCNDashboard from './locales/zh-CN/dashboard.json'
import zhCNInventory from './locales/zh-CN/inventory.json'
import zhCNDataCenters from './locales/zh-CN/dataCenters.json'
import zhCNOrganizations from './locales/zh-CN/organizations.json'
import zhCNDictionary from './locales/zh-CN/dictionary.json'
import zhCNImport from './locales/zh-CN/import.json'
import zhCNSettings from './locales/zh-CN/settings.json'
import zhCNAudit from './locales/zh-CN/audit.json'

const resources = {
  en: {
    common: enCommon,
    sidebar: enSidebar,
    auth: enAuth,
    dashboard: enDashboard,
    inventory: enInventory,
    dataCenters: enDataCenters,
    organizations: enOrganizations,
    dictionary: enDictionary,
    import: enImport,
    settings: enSettings,
    audit: enAudit,
  },
  'zh-TW': {
    common: zhTWCommon,
    sidebar: zhTWSidebar,
    auth: zhTWAuth,
    dashboard: zhTWDashboard,
    inventory: zhTWInventory,
    dataCenters: zhTWDataCenters,
    organizations: zhTWOrganizations,
    dictionary: zhTWDictionary,
    import: zhTWImport,
    settings: zhTWSettings,
    audit: zhTWAudit,
  },
  'zh-CN': {
    common: zhCNCommon,
    sidebar: zhCNSidebar,
    auth: zhCNAuth,
    dashboard: zhCNDashboard,
    inventory: zhCNInventory,
    dataCenters: zhCNDataCenters,
    organizations: zhCNOrganizations,
    dictionary: zhCNDictionary,
    import: zhCNImport,
    settings: zhCNSettings,
    audit: zhCNAudit,
  },
} as const

void i18n.use(initReactI18next).init({
  resources,
  lng: 'zh-TW',
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: [
    'common',
    'sidebar',
    'auth',
    'dashboard',
    'inventory',
    'dataCenters',
    'organizations',
    'dictionary',
    'import',
    'settings',
    'audit',
  ],
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
