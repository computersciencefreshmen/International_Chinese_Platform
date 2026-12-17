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

async function mockWorkspaceApi(
  page,
  role,
  {
    courses: initialCourses,
    dialogues: initialDialogues,
    assignmentOverride,
    notifications = [],
    onAction
  } = {}
) {
  const activeProfile = profiles[role]
  let coursesState = structuredClone(initialCourses || [sampleCourse])
  let dialoguesState = structuredClone(initialDialogues || [sampleDialogue])
  const actions = []
  const record = (entry) => {
    actions.push(entry)
    if (onAction) onAction(entry)
  }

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
            items: notifications,
            unread: notifications.filter((item) => !item.isRead).length,
            pagination: {
              page: 1,
              pageSize: 12,
              total: notifications.length,
              totalPages: notifications.length ? 1 : 0
            }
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

    if (pathname === '/api/v1/teachers' && method === 'GET') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [
              {
                id: ids.teacher,
                displayName: 'Li Mei',
                title: 'Senior Lecturer',
                school: 'Shanghai Language Institute',
                verified: true,
                specialties: ['生活口语', '商务汉语'],
                languages: ['中文', '英语'],
                hourlyRateCents: 18800,
                publishedCourseCount: 1
              }
            ],
            pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 }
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
            items: coursesState,
            pagination: {
              page: 1,
              pageSize: 10,
              total: coursesState.length,
              totalPages: coursesState.length ? 1 : 0
            }
          }
        })
      )
      return
    }

    const courseMatch = pathname.match(/^\/api\/v1\/courses\/([^/]+)$/)
    if (courseMatch && method === 'GET') {
      const target =
        coursesState.find((c) => c.id === courseMatch[1]) || coursesState[0]
      if (!target) {
        await route.fulfill(json({ code: 404, msg: 'Course not found' }, 404))
        return
      }
      await route.fulfill(json({ code: 0, data: target }))
      return
    }

    if (courseMatch && method === 'DELETE') {
      record({ type: 'delete-course', id: courseMatch[1] })
      coursesState = coursesState.filter((c) => c.id !== courseMatch[1])
      await route.fulfill(
        json({ code: 0, data: { deletedId: courseMatch[1] } })
      )
      return
    }

    const archiveMatch = pathname.match(
      /^\/api\/v1\/courses\/([^/]+)\/archive$/
    )
    if (archiveMatch && method === 'POST') {
      record({ type: 'archive-course', id: archiveMatch[1] })
      coursesState = coursesState.map((c) =>
        c.id === archiveMatch[1] ? { ...c, status: 'archived' } : c
      )
      const archived = coursesState.find((c) => c.id === archiveMatch[1])
      await route.fulfill(json({ code: 0, data: archived || sampleCourse }))
      return
    }

    if (
      pathname === `/api/v1/courses/${ids.course}/assignments` &&
      method === 'GET'
    ) {
      const item = assignmentOverride || sampleAssignment
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [item],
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
      await route.fulfill(
        json({ code: 0, data: assignmentOverride || sampleAssignment })
      )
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
            items: dialoguesState.map((d) => ({
              id: d.id,
              title: d.title,
              keywords: d.keywords,
              provider: d.provider,
              turnCount: d.turns.length,
              lastMessage: d.turns.at(-1)?.content || d.lastMessage,
              createdAt: d.createdAt,
              updatedAt: d.updatedAt
            })),
            pagination: {
              page: 1,
              pageSize: 50,
              total: dialoguesState.length,
              totalPages: dialoguesState.length ? 1 : 0
            }
          }
        })
      )
      return
    }

    const dialogueMatch = pathname.match(/^\/api\/v1\/dialogues\/([^/]+)$/)
    if (dialogueMatch && method === 'GET') {
      const target =
        dialoguesState.find((d) => d.id === dialogueMatch[1]) ||
        dialoguesState[0]
      await route.fulfill(json({ code: 0, data: target }))
      return
    }

    if (dialogueMatch && method === 'DELETE') {
      record({ type: 'delete-dialogue', id: dialogueMatch[1] })
      dialoguesState = dialoguesState.filter((d) => d.id !== dialogueMatch[1])
      await route.fulfill(
        json({ code: 0, data: { deletedId: dialogueMatch[1] } })
      )
      return
    }

    const dialogueMsgMatch = pathname.match(
      /^\/api\/v1\/dialogues\/([^/]+)\/messages$/
    )
    if (dialogueMsgMatch && method === 'POST') {
      const body = request.postDataJSON() || {}
      record({ type: 'send-dialogue', id: dialogueMsgMatch[1], body })
      const coaching = {
        pinyin: 'Bù kèqi, yì bēi měishì kāfēi 28 yuán.',
        tips: ['Try adding size or temperature (热的 / 冰的).'],
        suggestedReplies: ['我要热的，谢谢。', '请问可以刷卡吗？'],
        matchedKeywords: ['咖啡']
      }
      const turns = [
        {
          id: 'turn-student-2',
          position: 2,
          speaker: 'student',
          content: body.message || '',
          createdAt: '2026-03-01T09:06:00.000Z'
        },
        {
          id: 'turn-tutor-3',
          position: 3,
          speaker: 'tutor',
          content: '不客气，一杯美式咖啡 28 元。您要热的还是冰的？',
          coaching,
          createdAt: '2026-03-01T09:06:01.000Z'
        }
      ]
      const target = dialoguesState.find((d) => d.id === dialogueMsgMatch[1])
      if (target) target.turns.push(...turns)
      await route.fulfill(
        json({
          code: 0,
          data: {
            provider: 'local',
            turns,
            coaching
          }
        })
      )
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

  return actions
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
    route: '/student/home',
    role: 'student',
    enText: 'Good to see you',
    zhText: '今天继续把中文用起来',
    contentText: sampleCourse.title
  },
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
    route: '/teacher/home',
    role: 'teacher',
    enText: 'Li Mei',
    zhText: '工作台',
    contentText: 'Li Mei'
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

function collectRuntimeErrors(page) {
  const errors = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
  })
  page.on('response', (res) => {
    if (res.status() >= 500) {
      errors.push(`5xx: ${res.status()} ${res.url()}`)
    }
  })
  return errors
}

for (const entry of workspaceCases) {
  test(`${entry.route} supports bilingual switching, keyboard focus, axe a11y, and zero overflow at 1440px and 360px`, async ({
    page
  }) => {
    const runtimeErrors = collectRuntimeErrors(page)
    await page.addInitScript(() => {
      window.localStorage.setItem('lang', 'en')
    })
    await mockWorkspaceApi(page, entry.role)

    await page.setViewportSize({ width: 1440, height: 900 })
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

    await page.setViewportSize({ width: 360, height: 800 })
    await expectNoHorizontalOverflow(page, `${entry.route}@360-zh`)
    await expectNoHighImpactA11yViolations(page)
    expect(runtimeErrors).toEqual([])
  })
}

test('student chatTurn renders coaching strip, tracks mastered keywords, and deletes sessions', async ({
  page
}) => {
  const runtimeErrors = collectRuntimeErrors(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  const actions = await mockWorkspaceApi(page, 'student')

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/student/chatTurn')
  await expect(page.locator('.coaching-strip')).toBeVisible()
  await expect(
    page.getByText('Send a Chinese reply to unlock real-time pinyin')
  ).toBeVisible()

  await page
    .getByRole('textbox', { name: /Reply|发送|reply/i })
    .or(page.locator('.composer textarea'))
    .first()
    .fill('请问咖啡多少钱？')
  await page
    .locator('.composer button[type="submit"], .composer .el-button')
    .last()
    .click()

  await expect(
    page.getByText('Bù kèqi, yì bēi měishì kāfēi 28 yuán.').first()
  ).toBeVisible()
  await expect(
    page.getByText('Try adding size or temperature (热的 / 冰的).')
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: '我要热的，谢谢。' })
  ).toBeVisible()
  await expect(page.locator('.keyword-pill.mastered')).toContainText('咖啡')

  await page.getByRole('button', { name: 'Pinyin & coaching: On' }).click()
  await expect(page.locator('.coaching-strip')).toHaveCount(0)

  await page
    .getByRole('button', {
      name: `Delete dialogue: ${sampleDialogue.title}`
    })
    .click()
  const confirmBox = page.locator('.el-message-box')
  await expect(confirmBox).toBeVisible()
  await confirmBox.getByRole('button', { name: 'Delete', exact: true }).click()

  await expect
    .poll(() => actions.some((a) => a.type === 'delete-dialogue'))
    .toBe(true)
  await expect(page.locator('.session-item')).toHaveCount(0)
  expect(runtimeErrors).toEqual([])
})

test('student homeWork renders graded reference answer and explanation review in en and zh', async ({
  page
}) => {
  const runtimeErrors = collectRuntimeErrors(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })

  const gradedAssignment = {
    ...sampleAssignment,
    questions: [
      {
        ...sampleAssignment.questions[0],
        correctAnswer: '我每天早上练习中文。',
        explanation: 'Use 每天 before the verb to express a daily habit.'
      }
    ],
    submission: {
      id: '00000000-0000-4000-8000-000000000501',
      status: 'graded',
      score: 94,
      feedback: 'Clear sentence structure and natural word order.',
      gradedAt: '2026-03-02T10:00:00.000Z',
      answers: {
        [ids.question]: '我每天练习说中文。'
      }
    }
  }

  await mockWorkspaceApi(page, 'student', {
    assignmentOverride: gradedAssignment
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/student/homeWork')

  await expect(page.locator('.feedback-card')).toContainText('94')
  await expect(page.locator('.feedback-card')).toContainText(
    'Clear sentence structure and natural word order.'
  )
  const reviewBox = page.locator('.answer-review-box')
  await expect(reviewBox).toBeVisible()
  await expect(reviewBox).toContainText('Answer & explanation review')
  await expect(reviewBox).toContainText('我每天练习说中文。')
  await expect(reviewBox).toContainText('我每天早上练习中文。')
  await expect(reviewBox).toContainText(
    'Use 每天 before the verb to express a daily habit.'
  )

  await page
    .locator('.app-header__tools .language-toggle')
    .getByRole('button', { name: '中文', exact: true })
    .click()
  await expect(reviewBox).toContainText('答案与讲评对比')
  await expect(reviewBox).toContainText('参考答案')
  await expect(reviewBox).toContainText('题目解析')
  expect(runtimeErrors).toEqual([])
})

test('teacher course lifecycle archives published and deletes draft courses, with bilingual CourseDetailsPage', async ({
  page
}) => {
  const runtimeErrors = collectRuntimeErrors(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })

  const draftCourseId = '00000000-0000-4000-8000-000000000102'
  const actions = await mockWorkspaceApi(page, 'teacher', {
    courses: [
      sampleCourse,
      {
        ...sampleCourse,
        id: draftCourseId,
        title: 'Draft Tone Workshop',
        status: 'draft'
      }
    ]
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/teacher/onlineCourses')

  const publishedCard = page
    .locator('article.course-card')
    .filter({ hasText: sampleCourse.title })
  await publishedCard
    .getByRole('button', { name: 'Archive', exact: true })
    .click()
  await page
    .locator('.el-message-box')
    .getByRole('button', { name: 'Archive course', exact: true })
    .click()
  await expect
    .poll(() =>
      actions.some(
        (a) => a.type === 'archive-course' && a.id === sampleCourse.id
      )
    )
    .toBe(true)

  const draftCard = page
    .locator('article.course-card')
    .filter({ hasText: 'Draft Tone Workshop' })
  await draftCard.getByRole('button', { name: 'Delete', exact: true }).click()
  await page
    .locator('.el-message-box')
    .getByRole('button', { name: 'Delete course', exact: true })
    .click()
  await expect
    .poll(() =>
      actions.some((a) => a.type === 'delete-course' && a.id === draftCourseId)
    )
    .toBe(true)
  await expect(draftCard).toHaveCount(0)

  await page.goto(`/teacher/courseDetails?id=${sampleCourse.id}`)
  await expect(page.getByText(sampleCourse.title).first()).toBeVisible()
  await page
    .locator('.app-header__tools .language-toggle')
    .getByRole('button', { name: '中文', exact: true })
    .click()
  await expect(page.getByText('COURSE FILE')).toHaveCount(0)
  await expect(page.getByText('COURSE OVERVIEW')).toHaveCount(0)
  await expect(page.getByText('ASSIGNMENT WORKFLOW')).toHaveCount(0)
  expect(runtimeErrors).toEqual([])
})

test('administrator auditCenter syncs tab, status, and search to URL query across reloads', async ({
  page
}) => {
  const runtimeErrors = collectRuntimeErrors(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  await mockWorkspaceApi(page, 'administrator')

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/administrator/auditCenter')

  // Verify localized drawer eyebrow without hardcoded English string in zh mode
  await page
    .locator('.desktop-table')
    .getByRole('button', { name: 'View details' })
    .first()
    .click()
  await expect(page.locator('.drawer-eyebrow')).toBeVisible()
  await page.keyboard.press('Escape')

  await page
    .locator('.status-tabs')
    .getByRole('tab', { name: 'Published', exact: true })
    .click()
  await expect(page).toHaveURL(/status=published/)

  const searchInput = page.locator('form[role="search"] input')
  await searchInput.fill('Business')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/q=Business/)

  await page.reload()
  await expect(page).toHaveURL(/status=published/)
  await expect(page).toHaveURL(/q=Business/)
  await expect(searchInput).toHaveValue('Business')

  await page
    .getByRole('button', { name: 'Teacher verification', exact: true })
    .click()
  await expect(page).toHaveURL(/tab=teachers/)
  await page.reload()
  await expect(page.locator('section.teacher-verification')).toBeVisible()

  await page
    .locator('.app-header__tools .language-toggle')
    .getByRole('button', { name: '中文', exact: true })
    .click()
  await expect(page.getByText('REVIEW DETAILS')).toHaveCount(0)
  expect(runtimeErrors).toEqual([])
})

test('student NotificationCenter translates Chinese DB notifications cleanly in en mode', async ({
  page
}) => {
  const runtimeErrors = collectRuntimeErrors(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  await mockWorkspaceApi(page, 'student', {
    notifications: [
      {
        id: '00000000-0000-4000-8000-000000000801',
        type: 'assignment.submitted',
        title: '收到新的作业提交',
        body: '学生提交了作业《Unit 1》，点击查看并批阅。',
        payload: { assignmentTitle: 'Unit 1' },
        link: '/student/homeWork',
        isRead: false,
        createdAt: '2026-08-10T09:30:00.000Z'
      },
      {
        id: '00000000-0000-4000-8000-000000000802',
        type: 'submission.graded',
        title: '作业已批阅',
        body: '作业《Unit 1》已批阅，得分 95/100。',
        payload: { assignmentTitle: 'Unit 1', score: 95, maxScore: 100 },
        link: '/student/homeWork',
        isRead: true,
        createdAt: '2026-08-10T10:30:00.000Z'
      }
    ]
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/student/center/message')
  const cards = page.locator('article.notice-item')
  await expect(cards).toHaveCount(2)
  const text = await page.locator('.notice-list').innerText()
  expect(text).toContain('New assignment submission')
  expect(text).toContain('Assignment graded')
  expect(text).toContain('95/100')
  expect(text).not.toMatch(/[\u3400-\u9fff]/u)
  expect(runtimeErrors).toEqual([])
})
