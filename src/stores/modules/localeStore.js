import { defineStore } from 'pinia'
import i18n, { detectInitialLocale, normalizeLocale } from '@/i18n'

function applyDocumentLanguage(locale) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
}

export const useLocaleStore = defineStore('locale', {
  state: () => ({
    locale: detectInitialLocale()
  }),
  actions: {
    initialize() {
      this.setLocale(this.locale, { persist: false })
    },
    setLocale(locale, { persist = true } = {}) {
      const nextLocale = normalizeLocale(locale) || 'en'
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
    }
  }
})
