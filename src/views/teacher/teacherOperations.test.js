import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { describe, expect, it } from 'vitest'

import teacherEn from '@/i18n/locales/teacher.en.json'
import teacherZh from '@/i18n/locales/teacher.zh.json'

const componentSource = (relativePath) =>
  readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8')

describe('teacher operations experience', () => {
  it('ships matching bilingual teacher and account catalogues', () => {
    expect(teacherEn).toHaveProperty('teacherOperations')
    expect(teacherZh).toHaveProperty('teacherOperations')
    expect(teacherEn).toHaveProperty('accountOperations')
    expect(teacherZh).toHaveProperty('accountOperations')
    expect(Object.keys(teacherEn)).toEqual(Object.keys(teacherZh))
  })

  it('loads appointments and courses as independent dashboard resources', () => {
    const source = componentSource('./teacherHomePage/teacherHomePage.vue')

    expect(source).toContain('Promise.allSettled')
    expect(source).toContain('appointmentError')
    expect(source).toContain('courseError')
    expect(source).not.toContain('loadError')
  })

  it('keeps appointment filters and pagination on the server and in the URL', () => {
    const source = componentSource(
      './TeachingDockingPage/teachingDockingPage.vue'
    )

    expect(source).toContain('useRoute')
    expect(source).toContain('useRouter')
    expect(source).toContain('pageSize: pageSize.value')
    expect(source).toContain('search: appliedSearch.value')
    expect(source).toContain('status: activeStatus.value')
    expect(source).not.toContain('pageSize: 100')
    expect(source).not.toContain('filteredAppointments')
  })

  it('keeps course filters and pagination shareable through the URL', () => {
    const source = componentSource('./OnlineCoursesPage/OnlineCoursesPage.vue')

    expect(source).toContain('useRoute')
    expect(source).toContain('route.query')
    expect(source).toContain('router.push')
    expect(source).not.toContain('mt-36')
  })

  it('localizes the shared profile and notification surfaces', () => {
    const profile = componentSource('../../components/account/ProfileForm.vue')
    const notifications = componentSource(
      '../../components/account/NotificationCenter.vue'
    )

    expect(profile).toContain('useI18n')
    expect(profile).toContain('accountOperations.profile')
    expect(notifications).toContain('useI18n')
    expect(notifications).toContain('accountOperations.notifications')
  })
})
