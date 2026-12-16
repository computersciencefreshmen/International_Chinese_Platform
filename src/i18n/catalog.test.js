import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'

import { messages } from '@/i18n'
import administratorEn from '@/i18n/locales/administrator.en.json'
import administratorZh from '@/i18n/locales/administrator.zh.json'
import courseEn from '@/i18n/locales/course.en.json'
import courseZh from '@/i18n/locales/course.zh.json'
import enBase from '@/i18n/locales/en.json'
import teacherEn from '@/i18n/locales/teacher.en.json'
import teacherZh from '@/i18n/locales/teacher.zh.json'
import zhBase from '@/i18n/locales/zh.json'

const { en, zh } = messages

const flattenEntries = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return child && typeof child === 'object'
      ? flattenEntries(child, path)
      : [[path, child]]
  })

const flattenKeys = (value, prefix = '') =>
  flattenEntries(value, prefix).map(([path]) => path)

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
  it('keeps the English and Chinese catalogue structures identical across all namespaces', () => {
    expect(flattenKeys(en).sort()).toEqual(flattenKeys(zh).sort())
    expect(flattenKeys(enBase).sort()).toEqual(flattenKeys(zhBase).sort())
    expect(flattenKeys(teacherEn).sort()).toEqual(flattenKeys(teacherZh).sort())
    expect(flattenKeys(courseEn).sort()).toEqual(flattenKeys(courseZh).sort())
    expect(flattenKeys(administratorEn).sort()).toEqual(
      flattenKeys(administratorZh).sort()
    )
  })

  it.each([
    ['en', en],
    ['zh', zh]
  ])(
    'ensures every %s translation value is a non-empty string',
    (locale, catalogue) => {
      for (const [key, value] of flattenEntries(catalogue)) {
        expect(typeof value, `${locale}.${key} type`).toBe('string')
        expect(
          value.trim().length,
          `${locale}.${key} non-empty`
        ).toBeGreaterThan(0)
      }
    }
  )

  it.each([
    ['en', en],
    ['zh', zh]
  ])(
    'compiles every %s message without runtime syntax errors',
    (locale, catalogue) => {
      const i18n = createI18n({
        legacy: false,
        locale,
        fallbackLocale: 'en',
        messages
      })

      for (const key of flattenKeys(catalogue)) {
        expect(() => i18n.global.t(key, interpolation), key).not.toThrow()
      }

      expect(i18n.global.t('auth.placeholders.email')).toBe('you@example.com')
    }
  )
})
