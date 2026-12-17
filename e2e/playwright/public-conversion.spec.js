import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ browserName: 'chromium' })

const teacher = {
  id: '00000000-0000-4000-8000-000000000002',
  displayName: 'Li Mei',
  title: 'Practical Chinese teacher',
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

const course = {
  id: '00000000-0000-4000-8000-000000000101',
  title: 'Chinese for Everyday Life',
  summary: 'Build practical speaking confidence for daily life in China.',
  description:
    'Learn useful language for introductions, shopping, transport and social conversations.',
  category: 'Conversation',
  level: 'elementary',
  durationMinutes: 60,
  capacity: 6,
  priceCents: 12800,
  teacher: {
    id: teacher.id,
    displayName: teacher.displayName,
    title: teacher.title,
    school: teacher.school,
    verified: true
  }
}

const teacherDetail = {
  ...teacher,
  courses: [{ ...course, teacher: undefined }]
}

const studentProfile = {
  id: '00000000-0000-4000-8000-000000000001',
  role: 'student',
  email: 'learner@example.com',
  displayName: 'Alex Morgan',
  chineseLevel: 'HSK3',
  mustResetPassword: false
}

const appointment = {
  id: '00000000-0000-4000-8000-000000000201',
  status: 'accepted',
  topic: 'Everyday conversation practice',
  scheduledStart: '2026-08-12T02:00:00.000Z',
  scheduledEnd: '2026-08-12T03:00:00.000Z',
  durationMinutes: 60,
  teacher,
  classroom: {
    id: '00000000-0000-4000-8000-000000000301'
  }
}

const assignment = {
  id: '00000000-0000-4000-8000-000000000401',
  courseId: course.id,
  title: 'Introduce your neighbourhood',
  dueAt: '2026-08-15T12:00:00.000Z',
  status: 'published',
  submission: null
}

const json = (data, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(data)
})

async function mockPublicApi(
  page,
  {
    authenticated = false,
    sessionGate,
    conflictOnce = false,
    includeStudentWorkspace = false,
    cataloguePages = 1,
    busySlots = []
  } = {}
) {
  const state = {
    authenticated,
    appointmentRequests: [],
    appointmentAttempts: 0
  }

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const method = request.method()

    if (pathname === '/api/v1/auth/session') {
      if (sessionGate) await sessionGate
      if (state.authenticated) {
        await route.fulfill(json({ code: 0, data: studentProfile }))
      } else {
        await route.fulfill(
          json({ code: 401, msg: 'Authentication required' }, 401)
        )
      }
      return
    }

    if (pathname === '/api/v1/auth/login' && method === 'POST') {
      state.authenticated = true
      await route.fulfill(json({ code: 0, data: studentProfile }))
      return
    }

    if (pathname === '/api/v1/appointments' && method === 'POST') {
      state.appointmentAttempts += 1
      state.appointmentRequests.push(request.postDataJSON())
      if (conflictOnce && state.appointmentAttempts === 1) {
        await route.fulfill(
          json({ code: 409, msg: 'The requested time conflicts' }, 409)
        )
        return
      }
      await route.fulfill(
        json(
          {
            code: 0,
            data: {
              ...appointment,
              status: 'pending',
              classroom: null,
              ...request.postDataJSON()
            }
          },
          201
        )
      )
      return
    }

    if (pathname === '/api/v1/appointments' && method === 'GET') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: includeStudentWorkspace ? [appointment] : [],
            pagination: {
              page: 1,
              pageSize: 50,
              total: includeStudentWorkspace ? 1 : 0,
              totalPages: includeStudentWorkspace ? 1 : 0
            }
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/notifications' && method === 'GET') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: [],
            unread: 0,
            pagination: { page: 1, pageSize: 1, total: 0, totalPages: 0 }
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/teachers') {
      await route.fulfill(
        json({
          code: 200,
          data: {
            items: [teacher],
            pagination: {
              page: 1,
              pageSize: 9,
              total: cataloguePages === 1 ? 1 : cataloguePages * 9,
              totalPages: cataloguePages
            }
          }
        })
      )
      return
    }

    if (pathname === `/api/v1/teachers/${teacher.id}`) {
      await route.fulfill(json({ code: 200, data: teacherDetail }))
      return
    }

    if (pathname === `/api/v1/teachers/${teacher.id}/availability`) {
      await route.fulfill(
        json({
          code: 0,
          data: {
            teacherId: teacher.id,
            busySlots
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/courses') {
      await route.fulfill(
        json({
          code: 200,
          data: {
            items: [course],
            pagination: {
              page: 1,
              pageSize: 9,
              total: cataloguePages === 1 ? 1 : cataloguePages * 9,
              totalPages: cataloguePages
            }
          }
        })
      )
      return
    }

    if (pathname === `/api/v1/courses/${course.id}`) {
      await route.fulfill(json({ code: 200, data: course }))
      return
    }

    if (pathname === `/api/v1/courses/${course.id}/assignments`) {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: includeStudentWorkspace ? [assignment] : [],
            pagination: {
              page: 1,
              pageSize: 20,
              total: includeStudentWorkspace ? 1 : 0,
              totalPages: includeStudentWorkspace ? 1 : 0
            }
          }
        })
      )
      return
    }

    await route.fulfill(json({ code: 404, msg: 'Not found' }, 404))
  })

  return state
}

async function mockAnonymousPublicApi(page) {
  return mockPublicApi(page)
}

async function useEnglish(page) {
  await page.addInitScript(() => {
    if (window.localStorage.getItem('lang') === null) {
      window.localStorage.setItem('lang', 'en')
    }
  })
}

async function preparePublicPage(page) {
  await mockAnonymousPublicApi(page)
  await useEnglish(page)
}

async function resetPublicApi(page, options = {}) {
  await page.unroute('**/api/v1/**')
  return mockPublicApi(page, options)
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

function addDaysToLocalDateTime(value, days) {
  const date = new Date(value)
  date.setDate(date.getDate() + days)
  const part = (number) => String(number).padStart(2, '0')
  return [
    date.getFullYear(),
    '-',
    part(date.getMonth() + 1),
    '-',
    part(date.getDate()),
    'T',
    part(date.getHours()),
    ':',
    part(date.getMinutes())
  ].join('')
}

async function expectMinimumTouchTarget(locator, label) {
  await expect(locator, label + ' should be visible').toBeVisible()
  await locator.evaluate(async (element) => {
    const animationRoot = element.closest('[role="dialog"]') || element
    await Promise.allSettled(
      animationRoot
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished)
    )
    await new Promise((resolve) =>
      window.requestAnimationFrame(() => window.requestAnimationFrame(resolve))
    )
  })
  const box = await locator.boundingBox()
  expect(box, label + ' should have a rendered box').not.toBeNull()
  expect(box.width, label + ' width').toBeGreaterThanOrEqual(44)
  expect(box.height, label + ' height').toBeGreaterThanOrEqual(44)
}
async function expectVisualBaseline(page, name, width) {
  await page.locator('.vue-devtools__anchor-btn').evaluateAll((elements) =>
    elements.forEach((element) => {
      element.style.display = 'none'
    })
  )

  await expect(page).toHaveScreenshot(name + '-' + width + '.png', {
    animations: 'disabled',
    caret: 'hide',
    fullPage: true,
    maxDiffPixelRatio: 0.02
  })
}
async function expectNoHorizontalOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    bodyClientWidth: document.body.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    rootClientWidth: document.documentElement.clientWidth,
    rootScrollWidth: document.documentElement.scrollWidth
  }))

  expect(
    dimensions.rootScrollWidth,
    `document overflow: ${JSON.stringify(dimensions)}`
  ).toBeLessThanOrEqual(dimensions.rootClientWidth + 1)
  expect(
    dimensions.bodyScrollWidth,
    `body overflow: ${JSON.stringify(dimensions)}`
  ).toBeLessThanOrEqual(dimensions.bodyClientWidth + 1)
}

test.beforeEach(async ({ page }) => {
  await preparePublicPage(page)
})

test('public homepage explains the product and renders independent catalogue data', async ({
  page
}) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Learn Chinese for real life, with teachers you can trust.'
    })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: teacher.displayName })
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: course.title })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Find a teacher' }).first()
  ).toHaveAttribute('href', '/teachers')
})

test('teacher filters live in the URL and a public profile opens without authentication', async ({
  page
}) => {
  await page.goto('/teachers')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Find a teacher you can trust'
    })
  ).toBeVisible()

  await page.getByRole('searchbox', { name: 'Search teachers' }).fill('Li')
  await page.getByRole('textbox', { name: 'Speciality' }).fill('Conversation')
  await page
    .getByRole('combobox', { name: 'Minimum rating' })
    .selectOption('4.5')
  await page.getByRole('button', { name: 'Apply filters' }).click()

  await expect(page).toHaveURL(
    /\/teachers\?q=Li&specialty=Conversation&minRating=4\.5$/
  )
  await page
    .getByRole('link', { name: `View ${teacher.displayName}'s profile` })
    .click()

  await expect(page).toHaveURL(`/teachers/${teacher.id}`)
  await expect(
    page.getByRole('heading', { level: 1, name: teacher.displayName })
  ).toBeVisible()
  await expect(page.getByText('Verified teacher').first()).toBeVisible()
})

test('course filters live in the URL and a published course opens publicly', async ({
  page
}) => {
  await page.goto('/courses')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Choose a course for the Chinese you need'
    })
  ).toBeVisible()

  await page.getByRole('searchbox', { name: 'Search courses' }).fill('Everyday')
  await page.locator('input[name="category"]').fill('Conversation')
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/\/courses\?q=Everyday&category=Conversation$/)

  await page
    .getByRole('link', { name: course.title, exact: true })
    .first()
    .click()
  await expect(page).toHaveURL(`/courses/${course.id}`)
  await expect(
    page.getByRole('heading', { level: 1, name: course.title })
  ).toBeVisible()
  await expect(
    page.getByText(/does not process course purchases/)
  ).toBeVisible()
})

test('language choice updates the document and survives a reload', async ({
  page
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'ZH' }).click()

  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: '和可信赖的老师一起，把中文学到真实场景里。'
    })
  ).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('lang')))
    .toBe('zh')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: '和可信赖的老师一起，把中文学到真实场景里。'
    })
  ).toBeVisible()
})

test('an anonymous lesson request preserves a validated booking intent', async ({
  page
}) => {
  await page.goto(`/teachers/${teacher.id}`)
  await page
    .getByRole('button', { name: 'Sign in to request a lesson' })
    .click()

  await expect(page).toHaveURL(/\/login\?/)
  const destination = new URL(page.url())
  expect(destination.searchParams.get('mode')).toBe('login')
  expect(destination.searchParams.get('redirect')).toBe(
    `/teachers/${teacher.id}?intent=book`
  )
})

test('slow session recovery never blocks the public value proposition', async ({
  page
}) => {
  const { promise: sessionGate, resolve: finishRecovery } =
    Promise.withResolvers()
  await resetPublicApi(page, { sessionGate })
  const sessionResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/v1/auth/session'
  )

  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Learn Chinese for real life, with teachers you can trust.'
    })
  ).toBeVisible()

  finishRecovery()
  await sessionResponse
})

test('student sign-in restores the booking intent and submits the request', async ({
  page
}) => {
  const state = await resetPublicApi(page)
  await page.goto(`/teachers/${teacher.id}`)
  await page
    .getByRole('button', { name: 'Sign in to request a lesson' })
    .click()

  await page.getByLabel('Email address').fill(studentProfile.email)
  await page.locator('#login-password').fill('Correct-horse-123')
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Sign in', exact: true })
    .click()

  const dialog = page.getByRole('dialog', { name: 'Request a lesson' })
  await expect(dialog).toBeVisible()
  await expect(page).toHaveURL(`/teachers/${teacher.id}`)
  await dialog.getByLabel('Learning topic').fill('Ordering food politely')
  await dialog
    .getByLabel('Message to the teacher (optional)')
    .fill('Please help me practise a restaurant conversation.')
  await dialog.getByRole('button', { name: 'Send request' }).click()

  await expect(
    page.getByRole('dialog', { name: 'Lesson request sent' })
  ).toBeVisible()
  expect(state.appointmentRequests).toHaveLength(1)
  expect(state.appointmentRequests[0]).toMatchObject({
    teacherId: teacher.id,
    topic: 'Ordering food politely',
    durationMinutes: 60
  })
  expect(
    Number.isFinite(Date.parse(state.appointmentRequests[0].scheduledStart))
  ).toBe(true)
})

test('a 409 booking conflict stays recoverable and can be resubmitted', async ({
  page
}) => {
  const state = await resetPublicApi(page, {
    authenticated: true,
    conflictOnce: true
  })
  await page.goto(`/teachers/${teacher.id}`)
  const trigger = page.getByRole('button', { name: 'Request a lesson' })
  await expect(trigger).toBeVisible()
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Request a lesson' })
  const start = dialog.getByLabel('Preferred start time')
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(dialog.getByRole('alert')).toContainText(
    'That time is no longer available'
  )
  await expect(start).toBeEnabled()

  await start.fill(addDaysToLocalDateTime(await start.inputValue(), 1))
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Lesson request sent' })
  ).toBeVisible()
  expect(state.appointmentAttempts).toBe(2)
})

test('Auth and the booking dialog pass axe and preserve keyboard focus', async ({
  page
}) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectNoHighImpactA11yViolations(page)

  await page.goto('/login?mode=register')
  await expect(
    page.getByRole('heading', {
      level: 2,
      name: 'Start with a learning profile that fits you'
    })
  ).toBeVisible()
  await expectNoHighImpactA11yViolations(page)

  await resetPublicApi(page, { authenticated: true })
  await page.goto(`/teachers/${teacher.id}`)
  const trigger = page.getByRole('button', { name: 'Request a lesson' })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Request a lesson' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Course')).toBeFocused()
  await expectNoHighImpactA11yViolations(page)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('unknown routes show an explicit 404 instead of returning to sign-in', async ({
  page
}) => {
  await page.goto('/this-page-does-not-exist')

  await expect(page).toHaveURL(/\/404\?from=/)
  await expect(page.locator('.system-state__code')).toHaveText('404')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('core public navigation and filtering work from the keyboard', async ({
  page
}, testInfo) => {
  await page.goto('/')

  for (let attempt = 0; attempt < 6; attempt += 1) {
    await page.keyboard.press('Tab')
    const skipIsFocused = await page
      .locator('.public-shell__skip')
      .evaluate((element) => document.activeElement === element)
    if (skipIsFocused) break
  }
  await expect(page.locator('.public-shell__skip')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#public-main$/)

  const mobile = testInfo.project.name === 'mobile-chromium'
  if (mobile) {
    const menuButton = page.getByRole('button', {
      name: 'Toggle navigation menu'
    })
    await menuButton.focus()
    await page.keyboard.press('Enter')
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
  }

  const teachersLink = page
    .getByRole('navigation', {
      name: mobile ? 'Mobile navigation' : 'Primary navigation'
    })
    .getByRole('link', { name: 'Teachers' })
  await teachersLink.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/teachers')

  const search = page.getByRole('searchbox', { name: 'Search teachers' })
  await search.focus()
  await page.keyboard.type('HSK')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/teachers\?q=HSK$/)
})

test('public pages have no serious or critical automated accessibility violations', async ({
  page
}) => {
  test.setTimeout(90_000)
  const routes = [
    '/',
    '/practice',
    '/teachers',
    `/teachers/${teacher.id}`,
    '/courses',
    `/courses/${course.id}`,
    '/login',
    '/404'
  ]
  const problems = []

  for (const path of routes) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const result = await new AxeBuilder({ page })
      .include('#app')
      .exclude('.vue-devtools__anchor-btn')
      .analyze()
    const highImpact = result.violations.filter(({ impact }) =>
      ['serious', 'critical'].includes(impact)
    )

    problems.push(
      ...highImpact.map(({ id, impact, nodes }) => ({
        path,
        id,
        impact,
        targets: nodes.map(({ target }) => target)
      }))
    )
  }

  expect(problems, JSON.stringify(problems, null, 2)).toEqual([])
})

test('key public and Auth routes never overflow the supported viewport matrix', async ({
  page
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'desktop-chromium',
    'A single Chromium project covers the CSS breakpoint matrix.'
  )
  test.setTimeout(120_000)

  const viewports = [
    { width: 360, height: 800 },
    { width: 768, height: 900 },
    { width: 1024, height: 1000 },
    { width: 1280, height: 1000 },
    { width: 1440, height: 900 }
  ]
  const publicRoutes = [
    '/',
    '/practice',
    '/teachers',
    '/teachers/' + teacher.id,
    '/courses',
    '/courses/' + course.id,
    '/login',
    '/login?mode=register',
    '/404'
  ]

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await resetPublicApi(page)

    for (const path of publicRoutes) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expectNoHorizontalOverflow(page)
    }

    await resetPublicApi(page, {
      authenticated: true,
      includeStudentWorkspace: true
    })
    await page.goto('/student/home')
    await expect(
      page.getByRole('heading', { level: 1, name: /Good to see you/ })
    ).toBeVisible()
    await expectNoHorizontalOverflow(page)
  }
})

test('registration draft survives reload without persisting secrets', async ({
  page
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'desktop-chromium',
    'Registration persistence only needs one browser implementation.'
  )

  await page.goto('/login?mode=register')
  await page.evaluate(() => {
    window.sessionStorage.removeItem('gcep-registration-draft-v2')
  })
  await page.reload()

  await page.getByRole('radio', { name: /^Student/ }).check()
  await page.getByLabel('Email address').fill('learner@example.com')
  await page.getByLabel('Verification code').fill('123456')
  await page.locator('#register-password').fill('Correct-horse-123')
  await page.getByLabel('Confirm password').fill('Correct-horse-123')
  await page
    .getByRole('checkbox', {
      name: /I agree to the Terms of Service and Privacy Notice/
    })
    .check()
  await page.getByRole('button', { name: 'Continue' }).click()

  await page.getByLabel('Full name').fill('Alex Morgan')
  await page.getByLabel('Nationality').fill('Canadian')
  await page.getByLabel('Country or region').fill('Shanghai, China')
  await page.locator('#register-age').fill('24')
  await page.getByRole('button', { name: 'Continue' }).click()

  await page.getByText('HSK 3', { exact: true }).click()
  await page
    .getByLabel('What would you like to do in Chinese?')
    .fill('Speak confidently with colleagues and neighbours.')

  await expect
    .poll(() =>
      page.evaluate(() => {
        const value = window.sessionStorage.getItem(
          'gcep-registration-draft-v2'
        )
        return value ? JSON.parse(value) : null
      })
    )
    .toMatchObject({
      currentStep: 3,
      role: 'student',
      member: {
        name: 'Alex Morgan',
        nationality: 'Canadian',
        region: 'Shanghai, China',
        age: '24'
      },
      studentLevel: 'HSK3',
      learningGoal: 'Speak confidently with colleagues and neighbours.'
    })

  const storedDraft = await page.evaluate(() =>
    JSON.parse(
      window.sessionStorage.getItem('gcep-registration-draft-v2') || '{}'
    )
  )
  expect(storedDraft).not.toHaveProperty('password')
  expect(storedDraft).not.toHaveProperty('rePassword')
  expect(storedDraft).not.toHaveProperty('code')
  expect(JSON.stringify(storedDraft)).not.toContain('Correct-horse-123')
  expect(JSON.stringify(storedDraft)).not.toContain('123456')

  await page.reload()
  await expect(
    page.getByRole('heading', {
      level: 3,
      name: 'Shape your learning path'
    })
  ).toBeVisible()
  await expect(page.getByRole('radio', { name: /^HSK 3/ })).toBeChecked()
  await expect(
    page.getByLabel('What would you like to do in Chinese?')
  ).toHaveValue('Speak confidently with colleagues and neighbours.')

  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('Full name')).toHaveValue('Alex Morgan')
  await expect(page.getByLabel('Nationality')).toHaveValue('Canadian')
  await expect(page.getByLabel('Country or region')).toHaveValue(
    'Shanghai, China'
  )
  await expect(page.locator('#register-age')).toHaveValue('24')
})

test('critical mobile interactions provide at least 44px touch targets', async ({
  page
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'desktop-chromium',
    'One Chromium project exercises the 390px CSS viewport.'
  )
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 390, height: 844 })

  await page.goto('/')
  await expectMinimumTouchTarget(
    page.getByRole('button', { name: 'ZH', exact: true }),
    'public language switch'
  )
  await expectMinimumTouchTarget(
    page.getByRole('button', { name: 'Toggle navigation menu' }),
    'public navigation menu'
  )
  await expectMinimumTouchTarget(
    page.getByRole('link', { name: 'Find a teacher' }).first(),
    'homepage primary CTA'
  )

  await page.goto('/login')
  const authModeNavigation = page.getByRole('navigation', {
    name: 'Sign-in and registration'
  })
  await expectMinimumTouchTarget(
    authModeNavigation.getByRole('button', { name: 'Sign in' }),
    'Auth sign-in mode'
  )
  await expectMinimumTouchTarget(
    authModeNavigation.getByRole('button', { name: 'Register' }),
    'Auth register mode'
  )
  await expectMinimumTouchTarget(
    page
      .getByRole('main')
      .getByRole('button', { name: 'Sign in', exact: true }),
    'Auth submit'
  )
  await expectMinimumTouchTarget(
    page.getByRole('link', { name: 'Need help signing in?' }),
    'Auth recovery link'
  )

  await resetPublicApi(page, { cataloguePages: 2 })
  await page.goto('/teachers')
  for (const [locator, label] of [
    [
      page.getByRole('searchbox', { name: 'Search teachers' }),
      'teacher search'
    ],
    [page.getByRole('textbox', { name: 'Speciality' }), 'teacher speciality'],
    [page.getByRole('combobox', { name: 'Minimum rating' }), 'teacher rating'],
    [
      page.getByRole('button', { name: 'Apply filters' }),
      'apply teacher filters'
    ],
    [
      page.getByRole('button', { name: 'Clear filters' }),
      'clear teacher filters'
    ],
    [
      page
        .getByRole('navigation', { name: 'Pagination' })
        .getByRole('button', { name: 'Next' }),
      'teacher pagination'
    ]
  ]) {
    await expectMinimumTouchTarget(locator, label)
  }

  await page.goto('/courses')
  for (const [locator, label] of [
    [page.getByRole('searchbox', { name: 'Search courses' }), 'course search'],
    [page.getByRole('combobox', { name: 'Category' }), 'course category'],
    [
      page.getByRole('button', { name: 'Apply filters' }),
      'apply course filters'
    ],
    [
      page.getByRole('button', { name: 'Clear filters' }),
      'clear course filters'
    ],
    [
      page
        .getByRole('navigation', { name: 'Pagination' })
        .getByRole('button', { name: 'Next' }),
      'course pagination'
    ]
  ]) {
    await expectMinimumTouchTarget(locator, label)
  }

  await resetPublicApi(page, { authenticated: true })
  await page.goto('/teachers/' + teacher.id)
  const trigger = page.getByRole('button', { name: 'Request a lesson' })
  await expectMinimumTouchTarget(trigger, 'booking trigger')
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Request a lesson' })
  for (const [locator, label] of [
    [dialog.getByLabel('Course'), 'booking course'],
    [dialog.getByLabel('Learning topic'), 'booking topic'],
    [dialog.getByLabel('Preferred start time'), 'booking start'],
    [dialog.getByLabel('Message to the teacher (optional)'), 'booking message'],
    [dialog.getByText('60 minutes', { exact: true }), 'booking duration'],
    [dialog.getByRole('button', { name: 'Cancel' }), 'booking cancel'],
    [dialog.getByRole('button', { name: 'Send request' }), 'booking submit']
  ]) {
    await expectMinimumTouchTarget(locator, label)
  }

  // Scope intentionally excludes inline Terms/Privacy prose links. WCAG 2.2
  // permits inline targets when adequate target spacing is provided.
})
test('conversion journey visual baselines @visual', async ({
  page
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'desktop-chromium',
    'One deterministic browser owns the visual reference images.'
  )
  test.setTimeout(180_000)
  await page.clock.setFixedTime(new Date('2026-08-09T08:00:00.000Z'))

  for (const width of [390, 1440]) {
    await page.setViewportSize({
      width,
      height: width === 390 ? 844 : 1000
    })
    await resetPublicApi(page)

    await page.goto('/')
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Learn Chinese for real life, with teachers you can trust.'
      })
    ).toBeVisible()
    await expectVisualBaseline(page, 'homepage', width)

    await page.goto('/login')
    await expect(
      page.getByRole('heading', {
        level: 2,
        name: 'Continue your learning'
      })
    ).toBeVisible()
    await expectVisualBaseline(page, 'login', width)

    await page.evaluate(() => {
      window.sessionStorage.removeItem('gcep-registration-draft-v2')
    })
    await page.goto('/login?mode=register')
    await expect(
      page.getByRole('heading', {
        level: 3,
        name: 'Secure your account'
      })
    ).toBeVisible()
    await expectVisualBaseline(page, 'register-account', width)

    await page.getByRole('radio', { name: /^Student/ }).check()
    await page.getByLabel('Email address').fill('learner@example.com')
    await page.getByLabel('Verification code').fill('123456')
    await page.locator('#register-password').fill('Correct-horse-123')
    await page.getByLabel('Confirm password').fill('Correct-horse-123')
    await page
      .getByRole('checkbox', {
        name: /I agree to the Terms of Service and Privacy Notice/
      })
      .check()
    await page.getByRole('button', { name: 'Continue' }).click()

    await expect(
      page.getByRole('heading', {
        level: 3,
        name: 'Tell us who you are'
      })
    ).toBeVisible()
    await expectVisualBaseline(page, 'register-profile', width)

    await page.getByLabel('Full name').fill('Alex Morgan')
    await page.getByLabel('Nationality').fill('Canadian')
    await page.getByLabel('Country or region').fill('Shanghai, China')
    await page.locator('#register-age').fill('24')
    await page.getByRole('button', { name: 'Continue' }).click()

    await expect(
      page.getByRole('heading', {
        level: 3,
        name: 'Shape your learning path'
      })
    ).toBeVisible()
    await expectVisualBaseline(page, 'register-learning', width)

    await page.goto('/teachers')
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Find a teacher you can trust'
      })
    ).toBeVisible()
    await expectVisualBaseline(page, 'teachers', width)

    await page.goto('/teachers/' + teacher.id)
    await expect(
      page.getByRole('heading', { level: 1, name: teacher.displayName })
    ).toBeVisible()
    await expectVisualBaseline(page, 'teacher-detail', width)

    await page.goto('/courses')
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Choose a course for the Chinese you need'
      })
    ).toBeVisible()
    await expectVisualBaseline(page, 'courses', width)

    await resetPublicApi(page, {
      authenticated: true,
      includeStudentWorkspace: true
    })
    await page.goto('/student/home')
    await expect(
      page.getByRole('heading', { level: 1, name: /Good to see you/ })
    ).toBeVisible()
    await expect(page.locator('article.lesson-card')).toBeVisible()
    await expectVisualBaseline(page, 'student-home', width)
  }
})

test('catalogue topics can be shared, toggled and restored with browser history', async ({
  page
}) => {
  await page.goto('/courses')
  const topic = page.getByRole('button', { name: course.category, exact: true })
  await topic.click()
  await expect(page).toHaveURL('/courses?category=Conversation')
  await expect(topic).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(topic).toHaveAttribute('aria-pressed', 'true')
  await topic.click()
  await expect(page).toHaveURL('/courses')
  await page.goBack()
  await expect(topic).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('combobox', { name: 'Category' })).toHaveValue(
    course.category
  )
})

test('a course booking keeps the chosen lesson through sign-in', async ({
  page
}) => {
  const state = await resetPublicApi(page)
  await page.goto(`/courses/${course.id}`)
  await page.getByRole('link', { name: 'Sign in to request a lesson' }).click()
  await page.getByLabel('Email address').fill(studentProfile.email)
  await page.locator('#login-password').fill('Correct-horse-123')
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Sign in', exact: true })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Request a lesson' })
  await expect(
    dialog.getByRole('combobox', { name: 'Course', exact: true })
  ).toHaveValue(course.id)
  await expect(dialog.getByLabel('Learning topic')).toHaveValue(course.title)
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Lesson request sent' })
  ).toBeVisible()
  expect(state.appointmentRequests).toHaveLength(1)
  expect(state.appointmentRequests[0]).toMatchObject({
    courseId: course.id,
    teacherId: teacher.id,
    topic: course.title
  })
})

test('a stale icp_session cookie on /courses does not redirect anonymous visitors to /login', async ({
  context,
  page
}) => {
  await context.addCookies([
    {
      name: 'icp_session',
      value: 'expired-or-revoked-session-token',
      domain: '127.0.0.1',
      path: '/'
    }
  ])

  await page.goto('/courses')
  await expect(page).toHaveURL('/courses')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Choose a course for the Chinese you need'
    })
  ).toBeVisible()
  await expect(page.getByText(course.title)).toBeVisible()
})

test('teacher detail displays occupied availability windows and warns on overlapping selection', async ({
  page
}) => {
  const runtimeErrors = []
  page.on('pageerror', (err) => runtimeErrors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (
      msg.type() === 'error' &&
      !msg.text().includes('status of 401 (Unauthorized)')
    ) {
      runtimeErrors.push(`console.error: ${msg.text()}`)
    }
  })
  page.on('response', (res) => {
    if (res.status() >= 500) {
      runtimeErrors.push(`5xx: ${res.status()} ${res.url()}`)
    }
  })

  const tomorrowStart = new Date()
  tomorrowStart.setDate(tomorrowStart.getDate() + 1)
  tomorrowStart.setHours(10, 0, 0, 0)
  const tomorrowEnd = new Date(tomorrowStart.getTime() + 60 * 60 * 1000)

  const state = await resetPublicApi(page, {
    authenticated: true,
    busySlots: [
      {
        start: tomorrowStart.toISOString(),
        end: tomorrowEnd.toISOString()
      }
    ]
  })

  await page.goto(`/teachers/${teacher.id}`)
  await page.getByRole('button', { name: 'Request a lesson' }).click()

  const dialog = page.getByRole('dialog', { name: 'Request a lesson' })
  await expect(dialog.locator('.booking-availability')).toBeVisible()
  await expect(dialog.getByText('Occupied windows')).toBeVisible()
  await expect(dialog.locator('.booking-availability__list li')).toHaveCount(1)
  await expect(dialog.locator('.booking-form__overlap')).toBeVisible()

  const openSlot = new Date(tomorrowStart)
  openSlot.setHours(14, 0, 0, 0)
  const part = (n) => String(n).padStart(2, '0')
  const openValue = `${openSlot.getFullYear()}-${part(openSlot.getMonth() + 1)}-${part(openSlot.getDate())}T14:00`
  await dialog.getByLabel('Preferred start time').fill(openValue)
  await expect(dialog.locator('.booking-form__overlap')).toHaveCount(0)

  await dialog.getByLabel('Learning topic').fill('Evening pronunciation check')
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Lesson request sent' })
  ).toBeVisible()
  expect(state.appointmentRequests).toHaveLength(1)
  expect(runtimeErrors).toEqual([])
})

test('public homepage locale toggle translates showcase cleanly without untranslated labels', async ({
  page
}) => {
  const runtimeErrors = []
  page.on('pageerror', (err) => runtimeErrors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (
      msg.type() === 'error' &&
      !msg.text().includes('status of 401 (Unauthorized)')
    ) {
      runtimeErrors.push(`console.error: ${msg.text()}`)
    }
  })
  page.on('response', (res) => {
    if (res.status() >= 500) {
      runtimeErrors.push(`5xx: ${res.status()} ${res.url()}`)
    }
  })

  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Learn Chinese for real life, with teachers you can trust.'
    })
  ).toBeVisible()

  await page.getByRole('button', { name: 'ZH', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: /和可信赖的老师一起/
    })
  ).toBeVisible()
  await expect(page.getByText('试一节情境练习')).toBeVisible()
  await expect(page.getByText('Try a practice lesson')).toHaveCount(0)

  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByText('Try a practice lesson')).toBeVisible()
  await expect(page.getByText('试一节情境练习')).toHaveCount(0)
  expect(runtimeErrors).toEqual([])
})
