import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useLocaleStore } from '@/stores/modules/localeStore'
import i18n, {
  detectInitialLocale,
  ensureLocaleLoaded,
  isLocaleLoaded,
  normalizeLocale
} from './index'

describe('locale detection', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('normalizes supported locale variants', () => {
    expect(normalizeLocale('zh-CN')).toBe('zh')
    expect(normalizeLocale('en-US')).toBe('en')
    expect(normalizeLocale('fr-FR')).toBeNull()
  })

  it('prefers a saved locale over browser languages', () => {
    window.localStorage.setItem('lang', 'zh')
    Object.defineProperty(window.navigator, 'languages', {
      configurable: true,
      value: ['en-US']
    })

    expect(detectInitialLocale()).toBe('zh')
  })

  it('uses English for a first visit outside a Chinese browser', () => {
    Object.defineProperty(window.navigator, 'languages', {
      configurable: true,
      value: ['fr-FR', 'en-US']
    })

    expect(detectInitialLocale()).toBe('en')
  })

  it('uses Chinese when any preferred browser language is Chinese', () => {
    Object.defineProperty(window.navigator, 'languages', {
      configurable: true,
      value: ['en-US', 'zh-CN']
    })

    expect(detectInitialLocale()).toBe('zh')
  })

  it('lazy-loads target locale messages when switching via localeStore', async () => {
    setActivePinia(createPinia())
    const localeStore = useLocaleStore()

    await localeStore.setLocale('en')
    expect(isLocaleLoaded('en')).toBe(true)
    expect(i18n.global.locale.value).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(window.localStorage.getItem('lang')).toBe('en')
    expect(i18n.global.t('public.nav.home')).toBe('Home')

    const [firstLoad, secondLoad] = await Promise.all([
      ensureLocaleLoaded('zh'),
      ensureLocaleLoaded('zh')
    ])
    expect(firstLoad).toEqual(secondLoad)

    await localeStore.setLocale('zh')
    expect(isLocaleLoaded('zh')).toBe(true)
    expect(i18n.global.locale.value).toBe('zh')
    expect(document.documentElement.lang).toBe('zh-CN')
    expect(window.localStorage.getItem('lang')).toBe('zh')
    expect(i18n.global.t('public.nav.home')).toBe('首页')
  })
})
