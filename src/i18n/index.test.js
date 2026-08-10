import { beforeEach, describe, expect, it } from 'vitest'
import { detectInitialLocale, normalizeLocale } from './index'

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
})
