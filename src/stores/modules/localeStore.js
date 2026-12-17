import { defineStore } from 'pinia'
import i18n, {
  detectInitialLocale,
  ensureLocaleLoaded,
  normalizeLocale
} from '@/i18n'

function applyDocumentLanguage(locale) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
}

let latestLocaleRequest = 0

export const useLocaleStore = defineStore('locale', {
  state: () => ({
    locale: detectInitialLocale(),
    initialized: false
  }),
  actions: {
    async initialize() {
      if (this.initialized) {
        await ensureLocaleLoaded(this.locale)
        return this.locale
      }
      const resolved = await this.setLocale(this.locale, { persist: false })
      this.initialized = true
      return resolved
    },
    async setLocale(locale, { persist = true } = {}) {
      const nextLocale = normalizeLocale(locale) || 'en'
      const requestId = ++latestLocaleRequest

      await ensureLocaleLoaded(nextLocale)
      if (requestId !== latestLocaleRequest) return this.locale

      this.locale = nextLocale
      i18n.global.locale.value = nextLocale
      applyDocumentLanguage(nextLocale)

      if (persist && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('lang', nextLocale)
        } catch {
          // The active locale still works when persistent storage is blocked.
        }
      }

      return nextLocale
    }
  }
})
