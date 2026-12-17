import { createI18n } from 'vue-i18n'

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
const loadedLocales = new Set()
const pendingLocaleLoads = new Map()

const localeImporters = {
  zh: () =>
    Promise.all([
      import('@/i18n/locales/zh.json'),
      import('@/i18n/locales/teacher.zh.json'),
      import('@/i18n/locales/administrator.zh.json'),
      import('@/i18n/locales/course.zh.json')
    ]),
  en: () =>
    Promise.all([
      import('@/i18n/locales/en.json'),
      import('@/i18n/locales/teacher.en.json'),
      import('@/i18n/locales/administrator.en.json'),
      import('@/i18n/locales/course.en.json')
    ])
}

export async function loadLocaleMessages(locale) {
  const target = normalizeLocale(locale) || 'en'
  const [base, teacher, administrator, course] = await localeImporters[target]()
  return {
    ...base.default,
    ...teacher.default,
    ...administrator.default,
    ...course.default
  }
}

const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages: {}
})

export async function ensureLocaleLoaded(locale) {
  const target = normalizeLocale(locale) || 'en'
  if (loadedLocales.has(target)) {
    return i18n.global.getLocaleMessage(target)
  }

  if (pendingLocaleLoads.has(target)) {
    return pendingLocaleLoads.get(target)
  }

  const loadPromise = loadLocaleMessages(target)
    .then((bundle) => {
      i18n.global.setLocaleMessage(target, bundle)
      loadedLocales.add(target)
      return bundle
    })
    .finally(() => {
      pendingLocaleLoads.delete(target)
    })

  pendingLocaleLoads.set(target, loadPromise)
  return loadPromise
}

export function isLocaleLoaded(locale) {
  const target = normalizeLocale(locale)
  return target ? loadedLocales.has(target) : false
}

export default i18n
