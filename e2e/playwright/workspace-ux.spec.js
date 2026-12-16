import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ browserName: 'chromium' })

const ids = {
  student: '00000000-0000-4000-8000-000000000001',
  teacher: '00000000-0000-4000-8000-000000000002',
  admin: '00000000-0000-4000-8000-000000000003',
  course: '00000000-0000-4000-8000-000000000101',
  assignment: '00000000-0000-4000-8000-000000000201',
  question: '00000000-0000-4000-8000-000000000202',
  dialogue: '00000000-0000-4000-8000-000000000301'
}

const profiles = {
  student: {
    id: ids.student,
    role: 'student',
    email: 'student@example.com',
    displayName: 'Alex Morgan',
    avatarUrl: '',
    country: 'Canada',
    region: 'Toronto',
    age: 26,
    chineseLevel: 'HSK3',
    bio: 'Practising everyday and business Chinese.',
    mustResetPassword: false
  },
  teacher: {
    id: ids.teacher,
    role: 'teacher',
    email: 'teacher@example.com',
    displayName: 'Li Mei',
    avatarUrl: '',
    country: 'China',
    region: 'Shanghai',
    bio: 'Practical Mandarin teacher.',
    mustResetPassword: false,
    teacherProfile: {
      school: 'Shanghai Language Institute',
      title: 'Senior Lecturer',
      experienceYears: 8,
      hourlyRateCents: 18800,
      specialties: ['生活口语', '商务汉语'],
      certificates: ['国际中文教师证书'],
      teachingStyle: ['情景互动'],
      languages: ['中文', '英语'],
      verifiedAt: '2026-01-01T00:00:00.000Z'
    }
  },
  administrator: {
    id: ids.admin,
    role: 'administrator',
    email: 'admin@example.com',
    displayName: 'Platform Admin',
    avatarUrl: '',
    mustResetPassword: false
  }
}

const sampleCourse = {
  id: ids.course,
  title: 'Practical Business Chinese',
  summary: 'Real meetings, negotiations and workplace idioms.',
  description: 'Structured practice for everyday workplace communication.',
  category: '综合汉语',
  level: 'intermediate',
  durationMinutes: 60,
  capacity: 12,
  priceCents: 12800,
  status: 'published',
  publishedAt: '2026-02-01T08:00:00.000Z',
  updatedAt: '2026-02-01T08:00:00.000Z',
  teacher: {
    id: ids.teacher,
    displayName: 'Li Mei',
    title: 'Senior Lecturer',
    school: 'Shanghai Language Institute',
    verified: true
  }
}

const sampleAssignment = {
  id: ids.assignment,
  courseId: ids.course,
  teacherId: ids.teacher,
  title: 'Unit 1 Workplace Introductions',
  instructions: 'Answer the prompt clearly.',
  dueAt: '2030-05-01T12:00:00.000Z',
  maxScore: 100,
  status: 'published',
  questionCount: 1,
  course: {
    id: ids.course,
    title: sampleCourse.title,
    status: 'published'
  },
  questions: [
    {
      id: ids.question,
      position: 1,
      type: 'text',
      prompt: 'Write two sentences introducing your role.',
      options: null,
      points: 100
    }
  ],
  submission: null
}

const sampleDialogue = {
  id: ids.dialogue,
  title: 'Ordering Coffee in Shanghai',
  keywords: ['咖啡', '点单', '谢谢'],
  provider: 'local',
  turnCount: 1,
  lastMessage: '你好，请问想喝点什么？',
  createdAt: '2026-03-01T09:00:00.000Z',
  updatedAt: '2026-03-01T09:05:00.000Z',
  turns: [
    {
      id: 'turn-1',
      position: 1,
      speaker: 'tutor',
      content: '你好，请问想喝点什么？',
      createdAt: '2026-03-01T09:00:00.000Z'
    }
  ]
}

const json = (data, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(data)
})

async function mockWorkspaceApi(page, role) {
  const activeProfile = profiles[role]

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const method = request.method()

    if (pathname === '/api/v1/auth/session') {
      await route.fulfill(json({ code: 0, data: activeProfile }))
      return
    }

    if (pathname === '/api/v1/me' && method === 'GET') {
      await route.fulfill(json({ code: 0, data: activeProfile }))
      return
    }

    if (pathname === '/api/v1/notifications' && method === 'GET') {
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

    if (pathname === '/api/v1/courses' && method === 'GET') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [sampleCourse],
            pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (pathname === `/api/v1/courses/${ids.course}` && method === 'GET') {
      await route.fulfill(json({ code: 0, data: sampleCourse }))
      return
    }

    if (
      pathname === `/api/v1/courses/${ids.course}/assignments` &&
      method === 'GET'
    ) {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [sampleAssignment],
            pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (
      pathname === `/api/v1/assignments/${ids.assignment}` &&
      method === 'GET'
    ) {
      await route.fulfill(json({ code: 0, data: sampleAssignment }))
      return
    }

    if (pathname === '/api/v1/me/submissions' && method === 'GET') {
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

    if (pathname === '/api/v1/dialogues' && method === 'GET') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [
              {
                id: sampleDialogue.id,
                title: sampleDialogue.title,
                keywords: sampleDialogue.keywords,
                provider: sampleDialogue.provider,
                turnCount: sampleDialogue.turnCount,
                lastMessage: sampleDialogue.lastMessage,
                createdAt: sampleDialogue.createdAt,
                updatedAt: sampleDialogue.updatedAt
              }
            ],
            pagination: { page: 1, pageSize: 50, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (pathname === `/api/v1/dialogues/${ids.dialogue}` && method === 'GET') {
      await route.fulfill(json({ code: 0, data: sampleDialogue }))
      return
    }

    if (pathname === '/api/v1/admin/course-reviews' && method === 'GET') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [
              {
                course: { ...sampleCourse, status: 'pending' },
                submittedAt: '2026-02-01T08:00:00.000Z',
                latestReview: null
              }
            ],
            pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (
      pathname === '/api/v1/admin/teacher-verifications' &&
      method === 'GET'
    ) {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [],
            pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 }
          }
        })
      )
      return
    }

    await route.fulfill(json({ code: 404, msg: 'Not found' }, 404))
  })
}

async function expectNoHighImpactA11yViolations(page) {
  await page.addStyleTag({
    content:
      '*, *::before, *::after { animation: none !important; transition: none !important; }'
  })
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(resolve)
        )
      )
  )

  const result = await new AxeBuilder({ page })
    .include('#app')
    .exclude('.vue-devtools__anchor-btn')
    .analyze()
  const highImpact = result.violations.filter(({ impact }) =>
    ['serious', 'critical'].includes(impact)
  )
  expect(highImpact, JSON.stringify(highImpact, null, 2)).toEqual([])
}

async function expectNoHorizontalOverflow(page, route) {
  const dimensions = await page.evaluate(() => ({
    bodyClientWidth: document.body.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    rootClientWidth: document.documentElement.clientWidth,
    rootScrollWidth: document.documentElement.scrollWidth
  }))

  expect(
    dimensions.rootScrollWidth,
    `${route} root overflow: ${JSON.stringify(dimensions)}`
  ).toBeLessThanOrEqual(dimensions.rootClientWidth + 1)
  expect(
    dimensions.bodyScrollWidth,
    `${route} body overflow: ${JSON.stringify(dimensions)}`
  ).toBeLessThanOrEqual(dimensions.bodyClientWidth + 1)
}

const workspaceCases = [
  {
    route: '/student/homeWork',
    role: 'student',
    enText: 'Assignments',
    zhText: '我的作业',
    contentText: sampleAssignment.questions[0].prompt,
    extraEnText: '1 Qs · 100 pts'
  },
  {
    route: '/student/chatTurn',
    role: 'student',
    enText: 'Conversation',
    zhText: '对话练习',
    contentText: sampleDialogue.turns[0].content,
    extraEnText: 'LOCAL READY'
  },
  {
    route: '/student/course',
    role: 'student',
    enText: 'Courses',
    zhText: '网络课程',
    contentText: sampleCourse.title
  },
  {
    route: '/student/center/info',
    role: 'student',
    enText: 'Profile',
    zhText: '个人资料',
    contentText: profiles.student.email
  },
  {
    route: '/teacher/onlineCourses',
    role: 'teacher',
    enText: 'Courses',
    zhText: '网络课程',
    contentText: sampleCourse.title
  },
  {
    route: '/administrator/auditCenter',
    role: 'administrator',
    enText: 'Review center',
    zhText: '审核中心',
    contentText: sampleCourse.title
  }
]

for (const entry of workspaceCases) {
  test(`${entry.route} supports bilingual switching, keyboard focus, axe a11y, and zero overflow at 1440px and 390px`, async ({
    page
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('lang', 'en')
    })
    await mockWorkspaceApi(page, entry.role)

    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(entry.route)
    await expect(page.locator('main')).toBeVisible()
    await expect(page.getByText(entry.enText).first()).toBeVisible()
    await expect(page.getByText(entry.contentText).first()).toBeVisible()
    if (entry.extraEnText) {
      await expect(page.getByText(entry.extraEnText).first()).toBeVisible()
    }
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    await expectNoHorizontalOverflow(page, `${entry.route}@1440-en`)
    await expectNoHighImpactA11yViolations(page)

    await page.keyboard.press('Tab')
    const focusedTag = await page.evaluate(
      () => document.activeElement?.tagName ?? ''
    )
    expect(focusedTag).not.toBe('BODY')

    const zhButton = page
      .locator('.app-header__tools .language-toggle')
      .getByRole('button', { name: '中文', exact: true })
    await zhButton.click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await expect(page.getByText(entry.zhText).first()).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    await expectNoHorizontalOverflow(page, `${entry.route}@390-zh`)
    await expectNoHighImpactA11yViolations(page)
  })
}
