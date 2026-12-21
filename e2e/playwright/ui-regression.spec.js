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
  dialogue: '00000000-0000-4000-8000-000000000301',
  appointment: '00000000-0000-4000-8000-000000000401'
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

const sampleTeacher = {
  id: ids.teacher,
  displayName: 'Li Mei',
  title: 'Senior Lecturer',
  school: 'Shanghai Language Institute',
  location: 'Shanghai, China',
  verified: true,
  bio: 'I help adult learners use Chinese confidently in everyday situations.',
  specialties: ['Conversation', 'HSK preparation'],
  languages: ['Chinese', 'English'],
  teachingStyle: ['Scenario practice', 'Clear feedback'],
  experienceYears: 8,
  publishedCourseCount: 1,
  hourlyRateCents: 18800,
  rating: 4.9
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
  turnCount: 2,
  lastMessage: '不客气，一杯美式咖啡 28 元。',
  createdAt: '2026-03-01T09:00:00.000Z',
  updatedAt: '2026-03-01T09:05:00.000Z',
  turns: [
    {
      id: 'turn-1',
      position: 1,
      speaker: 'tutor',
      content: '你好，请问想喝点什么？',
      createdAt: '2026-03-01T09:00:00.000Z'
    },
    {
      id: 'turn-2',
      position: 2,
      speaker: 'student',
      content: '我要一杯美式咖啡，谢谢！',
      createdAt: '2026-03-01T09:02:00.000Z'
    }
  ]
}

const sampleAppointment = {
  id: ids.appointment,
  status: 'accepted',
  topic: 'Everyday conversation practice',
  scheduledStart: '2026-08-12T02:00:00.000Z',
  scheduledEnd: '2026-08-12T03:00:00.000Z',
  durationMinutes: 60,
  student: {
    id: ids.student,
    displayName: 'Alex Morgan',
    email: 'student@example.com'
  },
  teacher: sampleTeacher,
  classroom: {
    id: 'demo',
    roomCode: 'RM-101',
    status: 'open'
  }
}

const json = (data, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(data)
})

async function mockRegressionApi(page, role = null) {
  if (role === 'student') {
    await page.routeWebSocket('**/ws/**', (ws) => {
      ws.onMessage((message) => {
        try {
          const parsed = JSON.parse(String(message))
          if (parsed.type === 'ping') {
            ws.send(JSON.stringify({ type: 'pong', nonce: parsed.nonce }))
          }
        } catch {
          // Ignore malformed test socket payloads.
        }
      })
      setTimeout(() => {
        try {
          ws.send(
            JSON.stringify({
              type: 'presence.snapshot',
              onlineUserIds: [ids.student, ids.teacher],
              raisedHands: [],
              sharedNote: {
                content: '声调练习',
                updatedAt: '2026-03-10T09:00:00.000Z',
                updatedBy: ids.teacher
              }
            })
          )
        } catch {
          // Socket may close during fast navigation.
        }
      }, 40)
    })
  }

  await page.route('**/api/v1/**', async (route) => {
    const { pathname } = new URL(route.request().url())

    if (pathname === '/api/v1/auth/session') {
      if (role && profiles[role]) {
        await route.fulfill(json({ code: 0, data: profiles[role] }))
      } else {
        await route.fulfill(
          json({ code: 401, msg: 'Authentication required' }, 401)
        )
      }
      return
    }

    if (pathname === '/api/v1/me') {
      await route.fulfill(json({ code: 0, data: profiles[role] }))
      return
    }

    if (pathname === '/api/v1/notifications') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [],
            unread: 0,
            pagination: { page: 1, pageSize: 12, total: 0, totalPages: 0 }
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/appointments') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [sampleAppointment],
            pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/teachers') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [sampleTeacher],
            pagination: { page: 1, pageSize: 9, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (pathname === `/api/v1/teachers/${ids.teacher}`) {
      await route.fulfill(
        json({
          code: 0,
          data: {
            ...sampleTeacher,
            courses: [sampleCourse]
          }
        })
      )
      return
    }

    if (pathname === `/api/v1/teachers/${ids.teacher}/availability`) {
      await route.fulfill(
        json({ code: 0, data: { teacherId: ids.teacher, busySlots: [] } })
      )
      return
    }

    if (pathname === '/api/v1/courses') {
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

    if (pathname === `/api/v1/courses/${ids.course}/assignments`) {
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

    if (pathname === `/api/v1/assignments/${ids.assignment}`) {
      await route.fulfill(json({ code: 0, data: sampleAssignment }))
      return
    }

    if (pathname === '/api/v1/me/submissions') {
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

    if (pathname === '/api/v1/dialogues') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [sampleDialogue],
            pagination: { page: 1, pageSize: 50, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (pathname === `/api/v1/dialogues/${ids.dialogue}`) {
      await route.fulfill(json({ code: 0, data: sampleDialogue }))
      return
    }

    if (pathname === '/api/v1/classrooms/demo/join-info') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            classroomId: 'demo',
            appointmentId: ids.appointment,
            status: 'open',
            topic: 'Everyday conversation practice',
            participants: [
              { id: ids.student, displayName: 'Alex Morgan', role: 'student' },
              { id: ids.teacher, displayName: 'Li Mei', role: 'teacher' }
            ],
            iceServers: []
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/classrooms/demo/messages') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [
              {
                id: 'msg-1',
                senderId: ids.teacher,
                senderName: 'Li Mei',
                content: '你好 Alex！欢迎来到实时课堂。',
                createdAt: '2026-03-10T09:00:00.000Z'
              }
            ],
            hasMore: false,
            nextBefore: null
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/classrooms/demo/ticket') {
      await route.fulfill(
        json({
          code: 0,
          data: { websocketPath: '/ws/classrooms/demo?ticket=mock' }
        })
      )
      return
    }

    if (pathname === '/api/v1/admin/course-reviews') {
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

    if (pathname === '/api/v1/admin/teacher-verifications') {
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

async function expectTouchTargetsAtLeast44(locator, label) {
  const count = await locator.count()
  expect(count, `${label} should exist`).toBeGreaterThan(0)
  for (let i = 0; i < count; i += 1) {
    const target = locator.nth(i)
    await expect(target, `${label}[${i}] visible`).toBeVisible()
    const box = await target.boundingBox()
    expect(box, `${label}[${i}] boundingBox`).not.toBeNull()
    expect(
      box.width,
      `${label}[${i}] width=${box.width} < 44`
    ).toBeGreaterThanOrEqual(43.5)
    expect(
      box.height,
      `${label}[${i}] height=${box.height} < 44`
    ).toBeGreaterThanOrEqual(43.5)
  }
}

function boxesOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  )
}

test('administrator courseDocking pagination has zero critical/serious axe violations and >=44px prev/next buttons', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'zh')
  })
  await mockRegressionApi(page, 'administrator')

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/administrator/courseDocking')
  await expect(page.locator('.pagination-footer .el-pagination')).toBeVisible()

  await page.addStyleTag({
    content:
      '*, *::before, *::after { animation: none !important; transition: none !important; }'
  })
  const axeResult = await new AxeBuilder({ page })
    .include('#app')
    .exclude('.vue-devtools__anchor-btn')
    .analyze()
  const highImpact = axeResult.violations.filter(({ impact }) =>
    ['serious', 'critical'].includes(impact)
  )
  expect(highImpact, JSON.stringify(highImpact, null, 2)).toEqual([])

  await expectTouchTargetsAtLeast44(
    page.locator('.el-pagination .btn-prev, .el-pagination .btn-next'),
    'courseDocking pagination prev/next'
  )
})

test('liveClass at 390x844 prevents PiP/controls overlap, styles dark .el-input__count, and keeps >=44px side tabs', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'zh')
  })
  await mockRegressionApi(page, 'student')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/student/liveClass?classroomId=demo')
  await expect(page.locator('.local-stage')).toBeVisible()
  await expect(page.locator('.media-controls')).toBeVisible()

  const localBox = await page.locator('.local-stage').boundingBox()
  const controlsBox = await page.locator('.media-controls').boundingBox()
  expect(localBox).not.toBeNull()
  expect(controlsBox).not.toBeNull()
  expect(
    boxesOverlap(localBox, controlsBox),
    `local-stage ${JSON.stringify(localBox)} overlaps media-controls ${JSON.stringify(controlsBox)}`
  ).toBe(false)

  const placeholderText = page
    .locator('.participant-placeholder strong, .participant-placeholder span')
    .first()
  if (await placeholderText.isVisible()) {
    const textBox = await placeholderText.boundingBox()
    if (textBox) {
      expect(
        boxesOverlap(localBox, textBox),
        `local-stage ${JSON.stringify(localBox)} overlaps participant placeholder text ${JSON.stringify(textBox)}`
      ).toBe(false)
    }
  }

  const countBg = await page
    .locator('.chat-composer .el-input__count')
    .evaluate((el) => window.getComputedStyle(el).backgroundColor)
  expect(countBg).not.toBe('rgb(255, 253, 248)')
  expect(countBg).not.toBe('rgb(255, 255, 255)')

  await expectTouchTargetsAtLeast44(
    page.locator('.side-tabs button, .export-btn'),
    'liveClass side-tabs and export button'
  )
})

test('student chatTurn keeps .rail-header__top and .composer-meta children separated on desktop and mobile', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'zh')
  })
  await mockRegressionApi(page, 'student')

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 }
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/student/chatTurn')
    await expect(page.locator('.rail-header__top')).toBeVisible()
    await expect(page.locator('.composer-meta')).toBeVisible()

    for (const selector of ['.rail-header__top', '.composer-meta']) {
      const boxes = await page.locator(`${selector} > *`).evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect()
          return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }
        })
      )
      expect(boxes.length).toBeGreaterThanOrEqual(2)
      const [first, second] = boxes
      const horizontalGap = second.x - first.right
      const stackedVertically = second.y >= first.bottom - 1
      expect(
        horizontalGap >= 4 || stackedVertically,
        `${selector} @${viewport.width}: children collide (${JSON.stringify(boxes)})`
      ).toBe(true)
    }
  }
})

test('interactive controls meet >=44px touch target requirements across workspaces and public views', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'zh')
  })

  await mockRegressionApi(page, 'student')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/student/homeWork')
  await expect(page.locator('.rail-filters')).toBeVisible()
  await expectTouchTargetsAtLeast44(
    page.locator('.rail-filters button'),
    'student homeWork rail-filters'
  )
  await expectTouchTargetsAtLeast44(
    page.locator('a.app-header__brand'),
    'mobile AppHeader brand'
  )

  await page.unroute('**/api/v1/**')
  await mockRegressionApi(page, 'teacher')
  await page.goto('/teacher/onlineCourses')
  await expect(page.locator('button.course-lifecycle').first()).toBeVisible()
  await expectTouchTargetsAtLeast44(
    page.locator('button.course-lifecycle'),
    'teacher course-lifecycle buttons'
  )

  await page.unroute('**/api/v1/**')
  await mockRegressionApi(page, null)
  await page.goto('/login?mode=register')
  await expect(page.locator('.login-switch button')).toBeVisible()
  await expectTouchTargetsAtLeast44(
    page.locator('.login-switch button'),
    'register inline login switch button'
  )

  await page.goto(`/teachers/${ids.teacher}`)
  await expect(page.locator('.detail-breadcrumb a').first()).toBeVisible()
  await expectTouchTargetsAtLeast44(
    page.locator('.detail-breadcrumb a'),
    'teacher detail breadcrumb links'
  )
})

test('keyboard :focus-visible on solid primary el-button preserves dark solid background', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'zh')
  })
  await mockRegressionApi(page, 'administrator')

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/administrator/auditCenter')
  const searchInput = page.locator('.search-form .el-input__inner')
  const primaryButton = page.locator('.search-form .el-button--primary')
  await expect(primaryButton).toBeVisible()

  await searchInput.focus()
  let focused = false
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press('Tab')
    focused = await primaryButton.evaluate(
      (el) => document.activeElement === el && el.matches(':focus-visible')
    )
    if (focused) break
  }
  expect(focused, 'primary button should receive keyboard :focus-visible').toBe(
    true
  )

  const styles = await primaryButton.evaluate((el) => {
    const cs = window.getComputedStyle(el)
    return {
      backgroundColor: cs.backgroundColor,
      color: cs.color
    }
  })
  expect(styles.backgroundColor).not.toBe('rgb(242, 237, 225)')
  expect(styles.backgroundColor).not.toBe('rgb(255, 253, 248)')
  expect(styles.color).toBe('rgb(255, 253, 248)')
})
