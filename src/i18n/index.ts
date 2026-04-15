import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import enCommon from './locales/en/common.json'
import enSidebar from './locales/en/sidebar.json'
import enAuth from './locales/en/auth.json'
import enDashboard from './locales/en/dashboard.json'
import enInventory from './locales/en/inventory.json'

import zhTWCommon from './locales/zh-TW/common.json'
import zhTWSidebar from './locales/zh-TW/sidebar.json'
import zhTWAuth from './locales/zh-TW/auth.json'
import zhTWDashboard from './locales/zh-TW/dashboard.json'
import zhTWInventory from './locales/zh-TW/inventory.json'

import zhCNCommon from './locales/zh-CN/common.json'
import zhCNSidebar from './locales/zh-CN/sidebar.json'
import zhCNAuth from './locales/zh-CN/auth.json'
import zhCNDashboard from './locales/zh-CN/dashboard.json'
import zhCNInventory from './locales/zh-CN/inventory.json'

const resources = {
  en: {
    common: enCommon,
    sidebar: enSidebar,
    auth: enAuth,
    dashboard: enDashboard,
    inventory: enInventory,
  },
  'zh-TW': {
    common: zhTWCommon,
    sidebar: zhTWSidebar,
    auth: zhTWAuth,
    dashboard: zhTWDashboard,
    inventory: zhTWInventory,
  },
  'zh-CN': {
    common: zhCNCommon,
    sidebar: zhCNSidebar,
    auth: zhCNAuth,
    dashboard: zhCNDashboard,
    inventory: zhCNInventory,
  },
} as const

i18n.use(initReactI18next).init({
  resources,
  lng: 'zh-TW',
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'sidebar', 'auth', 'dashboard', 'inventory'],
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
