import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'

import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh.json'

const flattenKeys = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return child && typeof child === 'object'
      ? flattenKeys(child, path)
      : [path]
  })

const interpolation = {
  count: 1,
  course: 'Course',
  date: '2030-01-01',
  due: '2030-01-01',
  email: 'learner@example.com',
  learners: 1,
  minutes: 60,
  name: 'Learner',
  page: 1,
  publishedCourses: 1,
  results: 1,
  seconds: 60,
  teacher: 'Teacher',
  time: '10:00',
  timezone: 'Asia/Shanghai',
  title: 'Title',
  topic: 'Topic',
  total: 1,
  years: 1
}

describe('i18n catalogue', () => {
  it('keeps the English and Chinese catalogue structures identical', () => {
    expect(flattenKeys(en).sort()).toEqual(flattenKeys(zh).sort())
  })

  it.each([
    ['en', en],
    ['zh', zh]
  ])(
    'compiles every %s message without runtime syntax errors',
    (locale, messages) => {
      const i18n = createI18n({
        legacy: false,
        locale,
        fallbackLocale: 'en',
        messages: { en, zh }
      })

      for (const key of flattenKeys(messages)) {
        expect(() => i18n.global.t(key, interpolation), key).not.toThrow()
      }

      expect(i18n.global.t('auth.placeholders.email')).toBe('you@example.com')
    }
  )
})
