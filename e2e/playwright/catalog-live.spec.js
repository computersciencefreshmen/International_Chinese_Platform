import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ browserName: 'chromium' })

const json = (data, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(data)
})

const simulatedTeachers = [
  {
    id: '11111111-1111-4111-8111-111111111001',
    displayName: '林清晏 · Lin Qingyan',
    avatarUrl: '/catalog/teachers/lin-qingyan.webp',
    country: 'China',
    region: 'Beijing',
    bio: '11 years teaching HSK 3.0 & Business Chinese.',
    school: '北京语言大学 · Beijing Language and Culture University',
    title: 'Senior CTCSOL Instructor & HSK Examiner',
    experienceYears: 11,
    rating: 4.96,
    hourlyRateCents: 22000,
    specialties: ['HSK 3.0 备考', '正音纠偏', '商务汉语 BCT'],
    certificates: ['国际中文教师证书 (CTCSOL)', '普通话一级甲等'],
    teachingStyle: ['任务型情景教学', '声调可视化纠音'],
    languages: ['普通话', 'English', 'Français'],
    verified: true,
    verifiedAt: '2026-01-15T08:00:00.000Z',
    publishedCourseCount: 2,
    completedLessons: 1480,
    isSimulated: true
  },
  {
    id: '11111111-1111-4111-8111-111111111002',
    displayName: '陈思远 · Chen Siyuan',
    avatarUrl: '/catalog/teachers/chen-siyuan.webp',
    country: 'China',
    region: 'Shanghai',
    bio: 'Executive Business Chinese & cross-cultural negotiation coach.',
    school: '复旦大学 · Fudan University',
    title: 'Business Chinese (BCT) & Cross-Cultural Lead',
    experienceYears: 9,
    rating: 4.94,
    hourlyRateCents: 24000,
    specialties: ['商务汉语 BCT', '职场谈判'],
    certificates: ['CTCSOL', 'BCT 商务汉语培训师'],
    teachingStyle: ['商业案例研讨'],
    languages: ['普通话', 'English', '日本語'],
    verified: true,
    verifiedAt: '2026-01-18T08:00:00.000Z',
    publishedCourseCount: 2,
    completedLessons: 1210,
    isSimulated: true
  },
  {
    id: '11111111-1111-4111-8111-111111111003',
    displayName: '苏明月 · Su Mingyue',
    avatarUrl: '/catalog/teachers/su-mingyue.webp',
    country: 'China',
    region: 'Shanghai',
    bio: 'Beginner Pinyin & Everyday Survival Mandarin specialist.',
    school: '华东师范大学 · East China Normal University',
    title: 'Beginner Pinyin & Survival Mandarin Specialist',
    experienceYears: 7,
    rating: 4.92,
    hourlyRateCents: 16800,
    specialties: ['生活口语', '拼音声调'],
    certificates: ['CTCSOL', '普通话一级乙等'],
    teachingStyle: ['零基础友好引导'],
    languages: ['普通话', 'English', 'Español'],
    verified: true,
    verifiedAt: '2026-01-20T08:00:00.000Z',
    publishedCourseCount: 2,
    completedLessons: 980,
    isSimulated: true
  }
]

const simulatedCourses = [
  {
    id: '22222222-2222-4222-8222-222222222001',
    teacherId: simulatedTeachers[2].id,
    teacher: {
      id: simulatedTeachers[2].id,
      displayName: simulatedTeachers[2].displayName,
      avatarUrl: simulatedTeachers[2].avatarUrl,
      school: simulatedTeachers[2].school,
      title: simulatedTeachers[2].title,
      rating: simulatedTeachers[2].rating
    },
    title: '零基础拼音与四声突破 · Pinyin & Four-Tone Mastery',
    summary: 'Master 21 initials, 36 finals, and tone sandhi rules.',
    description:
      'Systematic foundation covering 55/35/214/51 pitch contours and third-tone sandhi.',
    level: 'beginner',
    category: '语音声调',
    coverUrl: '/catalog/courses/pinyin-tones.webp',
    durationMinutes: 45,
    priceCents: 9900,
    capacity: 6,
    status: 'published',
    hskLevel: 'HSK 1',
    textbookAlignment: 'HSK Standard Course 1',
    lessonsCount: 12,
    learningOutcomes: [
      'Distinguish all four Mandarin tones accurately',
      'Apply third-tone sandhi in natural speech'
    ],
    syllabus: [
      {
        module: 'Module 1',
        title: 'Four Tones & Neutral Tone',
        focus: '55/35/214/51 pitch contours'
      },
      {
        module: 'Module 2',
        title: 'Tone Sandhi & Daily Greetings',
        focus: 'nǐ hǎo -> ní hǎo and yī/bù rules'
      }
    ],
    targetAudience: 'Absolute beginners starting Mandarin.',
    isSimulated: true
  },
  {
    id: '22222222-2222-4222-8222-222222222007',
    teacherId: simulatedTeachers[1].id,
    teacher: {
      id: simulatedTeachers[1].id,
      displayName: simulatedTeachers[1].displayName,
      avatarUrl: simulatedTeachers[1].avatarUrl,
      school: simulatedTeachers[1].school,
      title: simulatedTeachers[1].title,
      rating: simulatedTeachers[1].rating
    },
    title:
      '商务汉语 BCT：会议与谈判 · Business Chinese: Meetings & Negotiations',
    summary: 'BCT-aligned meetings, pricing discussions and follow-up.',
    description:
      'Practical executive scenarios built on New Silk Road Business Chinese.',
    level: 'intermediate',
    category: '商务汉语',
    coverUrl: '/catalog/courses/business-bct-meetings.webp',
    durationMinutes: 60,
    priceCents: 21800,
    capacity: 4,
    status: 'published',
    hskLevel: 'BCT B',
    textbookAlignment: 'New Silk Road Business Chinese',
    lessonsCount: 16,
    learningOutcomes: [
      'Lead bilingual project briefings in Mandarin',
      'Negotiate terms and timelines diplomatically'
    ],
    syllabus: [
      {
        module: 'Module 1',
        title: 'Executive Introductions & Agenda',
        focus: 'Formal register and title etiquette'
      }
    ],
    targetAudience: 'Working professionals with HSK 3+.',
    isSimulated: true
  }
]

const realCourse = {
  id: '00000000-0000-4000-8000-000000000101',
  teacherId: '00000000-0000-4000-8000-000000000002',
  teacher: {
    id: '00000000-0000-4000-8000-000000000002',
    displayName: 'Wang Laoshi',
    title: 'Practical Chinese Tutor',
    school: 'Demo Academy',
    rating: 4.9
  },
  title: 'Real DB Everyday Chinese',
  summary: 'Database-backed course for homework checks.',
  description: 'Backed by PostgreSQL.',
  level: 'elementary',
  category: '生活口语',
  durationMinutes: 60,
  priceCents: 12800,
  capacity: 6,
  status: 'published',
  isSimulated: false
}

const studentProfile = {
  id: '00000000-0000-4000-8000-000000000001',
  role: 'student',
  email: 'learner@example.com',
  displayName: 'Alex Morgan',
  chineseLevel: 'HSK3',
  mustResetPassword: false
}

function attachRuntimeErrorCollector(page, { ignore404 = false } = {}) {
  const errors = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (
      msg.type() === 'error' &&
      !msg.text().includes('status of 401 (Unauthorized)') &&
      !(ignore404 && msg.text().includes('status of 404 (Not Found)'))
    ) {
      errors.push(`console.error: ${msg.text()}`)
    }
  })
  page.on('response', (res) => {
    if (res.status() >= 500) {
      errors.push(`5xx: ${res.status()} ${res.url()}`)
    }
  })
  return errors
}

async function setupCatalogRoutes(
  page,
  { authenticated = false, includeRealCourse = false } = {}
) {
  const assignmentRequests = []

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const { pathname, searchParams } = url
    const method = request.method()

    if (pathname === '/api/v1/auth/session') {
      if (authenticated) {
        await route.fulfill(json({ code: 0, data: studentProfile }))
      } else {
        await route.fulfill(json({ code: 401, msg: 'Unauthorized' }, 401))
      }
      return
    }

    if (pathname === '/api/v1/teachers') {
      const search = (searchParams.get('search') || '').trim().toLowerCase()
      const specialty = (searchParams.get('specialty') || '').trim()
      const filtered = simulatedTeachers.filter((t) => {
        if (
          search &&
          ![t.displayName, t.school, t.title, t.bio, ...t.specialties]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          return false
        }
        if (specialty && !t.specialties.includes(specialty)) return false
        return true
      })
      await route.fulfill(
        json({
          code: 0,
          msg: '操作成功',
          data: {
            items: filtered,
            facets: {
              specialties: [
                'HSK 3.0 备考',
                '商务汉语 BCT',
                '生活口语',
                '拼音声调'
              ]
            },
            pagination: {
              page: 1,
              pageSize: 12,
              total: filtered.length,
              totalPages: filtered.length ? 1 : 0
            }
          }
        })
      )
      return
    }

    if (
      pathname.startsWith('/api/v1/teachers/') &&
      pathname.endsWith('/availability')
    ) {
      const teacherId = pathname.split('/')[4]
      await route.fulfill(
        json({ code: 0, msg: '操作成功', data: { teacherId, busySlots: [] } })
      )
      return
    }

    if (pathname.startsWith('/api/v1/teachers/')) {
      const teacherId = pathname.split('/')[4]
      const teacher = simulatedTeachers.find((t) => t.id === teacherId)
      if (!teacher) {
        await route.fulfill(json({ code: 404, msg: 'Teacher not found' }, 404))
        return
      }
      const courses = simulatedCourses.filter((c) => c.teacherId === teacher.id)
      await route.fulfill(
        json({
          code: 0,
          msg: '操作成功',
          data: { ...teacher, courses }
        })
      )
      return
    }

    if (pathname === '/api/v1/courses') {
      const base = includeRealCourse
        ? [realCourse, ...simulatedCourses]
        : simulatedCourses
      const search = (searchParams.get('search') || '').trim().toLowerCase()
      const category = (searchParams.get('category') || '').trim()
      const level = (searchParams.get('level') || '').trim()
      const filtered = base.filter((c) => {
        if (
          search &&
          ![c.title, c.summary, c.description, c.teacher?.displayName]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          return false
        }
        if (category && c.category !== category) return false
        if (level && level !== 'all' && c.level !== level) return false
        return true
      })
      await route.fulfill(
        json({
          code: 0,
          msg: '操作成功',
          data: {
            items: filtered,
            facets: {
              categories: ['语音声调', '商务汉语'],
              levels: ['beginner', 'intermediate']
            },
            pagination: {
              page: 1,
              pageSize: 12,
              total: filtered.length,
              totalPages: filtered.length ? 1 : 0
            }
          }
        })
      )
      return
    }

    if (/^\/api\/v1\/courses\/[^/]+\/assignments$/.test(pathname)) {
      assignmentRequests.push(pathname)
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [],
            pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 }
          }
        })
      )
      return
    }

    if (pathname.startsWith('/api/v1/courses/')) {
      const courseId = pathname.split('/')[4]
      const found = [realCourse, ...simulatedCourses].find(
        (c) => c.id === courseId
      )
      if (!found) {
        await route.fulfill(json({ code: 404, msg: 'Course not found' }, 404))
        return
      }
      await route.fulfill(json({ code: 0, msg: '操作成功', data: found }))
      return
    }

    if (pathname === '/api/v1/appointments' && method === 'POST') {
      const body = request.postDataJSON()
      const isSimulatedTeacher = simulatedTeachers.some(
        (t) => t.id === body?.teacherId
      )
      if (isSimulatedTeacher) {
        await route.fulfill(json({ code: 404, msg: 'Teacher not found' }, 404))
        return
      }
      await route.fulfill(
        json({
          code: 0,
          data: {
            id: '00000000-0000-4000-8000-000000000201',
            status: 'pending',
            ...body
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/appointments' && method === 'GET') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [],
            pagination: { page: 1, pageSize: 50, total: 0, totalPages: 0 }
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/notifications') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [],
            unread: 0,
            pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 }
          }
        })
      )
      return
    }

    await route.fulfill(json({ code: 404, msg: 'Not found' }, 404))
  })

  return { assignmentRequests }
}

test('populated simulated teachers and courses render across /, /teachers, /courses, and detail pages', async ({
  page
}) => {
  const runtimeErrors = attachRuntimeErrorCollector(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  await setupCatalogRoutes(page)

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.getByText(simulatedTeachers[0].displayName)).toBeVisible()
  await expect(page.getByText(simulatedCourses[0].title)).toBeVisible()

  await page.goto('/teachers')
  await expect(page.getByText('4.96')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search teachers' }).fill('Fudan')
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page.getByText(simulatedTeachers[1].displayName)).toBeVisible()
  await expect(page.getByText(simulatedTeachers[0].displayName)).toHaveCount(0)

  await page.goto('/courses')
  await page.getByRole('searchbox', { name: 'Search courses' }).fill('Business')
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page.getByText(simulatedCourses[1].title)).toBeVisible()
  await expect(page.getByText(simulatedCourses[0].title)).toHaveCount(0)

  await page.goto(`/courses/${simulatedCourses[0].id}`)
  await expect(
    page.getByRole('heading', { level: 1, name: simulatedCourses[0].title })
  ).toBeVisible()
  await expect(page.getByText('Four Tones & Neutral Tone')).toBeVisible()

  expect(runtimeErrors).toEqual([])
})

test('simulated teacher booking handles 404 gracefully and student workspace skips assignment fetch for simulated courses', async ({
  page
}) => {
  const runtimeErrors = attachRuntimeErrorCollector(page, { ignore404: true })
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  const { assignmentRequests } = await setupCatalogRoutes(page, {
    authenticated: true,
    includeRealCourse: true
  })

  await page.goto(`/teachers/${simulatedTeachers[0].id}`)
  await page.getByRole('button', { name: 'Request a lesson' }).click()
  const dialog = page.getByRole('dialog', { name: 'Request a lesson' })
  await dialog.getByLabel('Learning topic').fill('HSK 3.0 tone check')
  await dialog.getByRole('button', { name: 'Send request' }).click()

  await expect(
    page.getByText(/preview|simulated|locally|演示|模拟/i).first()
  ).toBeVisible()

  await page.goto('/student/home')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('/student/homeWork')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  for (const simCourse of simulatedCourses) {
    expect(assignmentRequests).not.toContain(
      `/api/v1/courses/${simCourse.id}/assignments`
    )
  }
  expect(assignmentRequests).toContain(
    `/api/v1/courses/${realCourse.id}/assignments`
  )
  expect(runtimeErrors).toEqual([])
})

test('catalog directory and detail views pass axe a11y and zero horizontal overflow on 1440px and 360px', async ({
  page
}) => {
  const runtimeErrors = attachRuntimeErrorCollector(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  await setupCatalogRoutes(page)

  const routes = [
    '/teachers',
    `/teachers/${simulatedTeachers[0].id}`,
    '/courses',
    `/courses/${simulatedCourses[0].id}`
  ]

  for (const route of routes) {
    await page.goto(route)
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 360, height: 800 }
    ]) {
      await page.setViewportSize(viewport)
      const overflow = await page.evaluate(() => ({
        rootScroll: document.documentElement.scrollWidth,
        rootClient: document.documentElement.clientWidth
      }))
      expect(overflow.rootScroll).toBeLessThanOrEqual(overflow.rootClient + 1)

      const axe = await new AxeBuilder({ page })
        .include('#app')
        .exclude('.vue-devtools__anchor-btn')
        .analyze()
      expect(
        axe.violations.filter((v) =>
          ['serious', 'critical'].includes(v.impact)
        ),
        `Axe violations on ${route} at ${viewport.width}px`
      ).toEqual([])
    }
  }

  expect(runtimeErrors).toEqual([])
})
