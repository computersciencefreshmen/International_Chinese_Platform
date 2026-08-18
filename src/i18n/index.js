import { createI18n } from 'vue-i18n'
import zh from '@/i18n/locales/zh.json'
import en from '@/i18n/locales/en.json'
import teacherEn from '@/i18n/locales/teacher.en.json'
import teacherZh from '@/i18n/locales/teacher.zh.json'
import administratorEn from '@/i18n/locales/administrator.en.json'
import administratorZh from '@/i18n/locales/administrator.zh.json'
import courseEn from '@/i18n/locales/course.en.json'
import courseZh from '@/i18n/locales/course.zh.json'

export const supportedLocales = ['zh', 'en']

export function normalizeLocale(value) {
  const locale = String(value || '').toLowerCase()
  return locale.startsWith('zh') ? 'zh' : locale.startsWith('en') ? 'en' : null
}

export function detectInitialLocale() {
  if (typeof window === 'undefined') return 'en'

  try {
    const stored = normalizeLocale(window.localStorage.getItem('lang'))
    if (stored) return stored
  } catch {
    // Storage may be unavailable in privacy mode; browser detection still works.
  }

  const candidates = Array.isArray(window.navigator.languages)
    ? window.navigator.languages
    : [window.navigator.language]
  return candidates.some((locale) => normalizeLocale(locale) === 'zh')
    ? 'zh'
    : 'en'
}

const initialLocale = detectInitialLocale()

export const messages = {
  zh: { ...zh, ...teacherZh, ...administratorZh, ...courseZh },
  en: { ...en, ...teacherEn, ...administratorEn, ...courseEn }
}

const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages
})

export default i18n
