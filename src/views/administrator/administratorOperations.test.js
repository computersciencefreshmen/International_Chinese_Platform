import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { describe, expect, it } from 'vitest'

import administratorEn from '@/i18n/locales/administrator.en.json'
import administratorZh from '@/i18n/locales/administrator.zh.json'

const componentSource = (relativePath) =>
  readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8')

describe('administrator operations experience', () => {
  it('ships matching bilingual administrator catalogues', () => {
    expect(administratorEn).toHaveProperty('administratorOperations')
    expect(administratorZh).toHaveProperty('administratorOperations')
    expect(Object.keys(administratorEn)).toEqual(Object.keys(administratorZh))
  })

  it('keeps appointment filtering and pagination on the server', () => {
    const source = componentSource('./courseDocking/courseDocking.vue')

    expect(source).toContain('useRoute')
    expect(source).toContain('useRouter')
    expect(source).toContain('pageSize: pageSize.value')
    expect(source).toContain('scheduleBounds(period.value)')
    expect(source).toContain('route.query.q')
    expect(source).not.toContain('pageSize: 100')
    expect(source).not.toContain('.slice(start, start + pageSize.value)')
  })

  it('keeps the review and verification queues usable on narrow screens', () => {
    const audit = componentSource('./auditCenter/auditCenter.vue')
    const verification = componentSource(
      './auditCenter/teacherVerificationPanel.vue'
    )

    expect(audit).toContain('administratorOperations.audit')
    expect(audit).toContain('class="mobile-cards"')
    expect(verification).toContain('administratorOperations.verification')
    expect(verification).toContain('class="mobile-cards"')
  })

  it('removes the legacy persisted admin tab state from account navigation', () => {
    const source = componentSource('./personalCenter/personalCenter.vue')

    expect(source).toContain('administratorOperations.account')
    expect(source).not.toContain('useAdminStore')
    expect(source).not.toContain('TabSwitch')
  })
})
