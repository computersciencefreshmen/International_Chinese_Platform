import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ browserName: 'chromium' })

const json = (data, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(data)
})

const scenariosPayload = {
  scenarios: [
    {
      id: 'daily-cafe',
      titleZh: '茶馆与咖啡点单',
      titleEn: 'Daily Mandarin & Tea Ordering',
      level: 'HSK 1-2',
      descriptionZh: '练习礼貌点单、冷热偏好与结账表达。',
      descriptionEn: 'Practise polite ordering, temperature choices and paying.'
    },
    {
      id: 'city-metro',
      titleZh: '城市出行与酒店入住',
      titleEn: 'City Transit & Hotel Check-in',
      level: 'HSK 2',
      descriptionZh: '掌握地铁换乘、问路与办理入住。',
      descriptionEn: 'Navigate metro transfers, directions and check-in.'
    },
    {
      id: 'business-briefing',
      titleZh: '商务会议与合作洽谈',
      titleEn: 'Executive Business Chinese & BCT',
      level: 'HSK 4-5',
      descriptionZh: '训练商务开场、议程确认与委婉表达。',
      descriptionEn:
        'Practise meeting openings, agendas and polite negotiation.'
    },
    {
      id: 'hsk-speaking',
      titleZh: 'HSKK 口语与声调纠偏',
      titleEn: 'HSKK Speaking & Tone Clinic',
      level: 'HSK 3-4',
      descriptionZh: '强化三声变调与连贯陈述。',
      descriptionEn: 'Strengthen third-tone sandhi and structured speaking.'
    },
    {
      id: 'culture-tea',
      titleZh: '中国茶礼与成语雅言',
      titleEn: 'Tea Ceremony & Classical Idioms',
      level: 'HSK 4-6',
      descriptionZh: '了解茶文化礼仪与常见四字成语。',
      descriptionEn: 'Explore tea etiquette and everyday four-character idioms.'
    },
    {
      id: 'course-concierge',
      titleZh: 'AI 选课与名师匹配顾问',
      titleEn: 'AI Study Advisor & Concierge',
      level: 'All levels',
      descriptionZh: '根据学习目标推荐合适课程与认证教师。',
      descriptionEn:
        'Match your Chinese goals with courses and certified tutors.'
    }
  ],
  personas: [
    {
      id: 'xiaoya',
      nameZh: '小雅老师',
      nameEn: 'Teacher Xiaoya',
      roleEn: 'Interactive AI Chinese Tutor'
    }
  ]
}

const sampleTeachers = [
  {
    id: '11111111-1111-4111-8111-111111111001',
    displayName: '林清晏 · Lin Qingyan',
    avatarUrl: '/catalog/teachers/lin-qingyan.webp',
    school: '北京语言大学 · Beijing Language and Culture University',
    title: 'Senior CTCSOL Instructor & HSK Examiner',
    rating: 4.96,
    hourlyRateCents: 22000,
    specialties: ['HSK 3.0 备考', '正音纠偏'],
    verified: true,
    isSimulated: true
  }
]

const sampleCourses = [
  {
    id: '22222222-2222-4222-8222-222222222002',
    title: '生活汉语入门：衣食住行 · Everyday Survival Mandarin',
    summary: '300 core HSK 1 words across 59 real-life tasks.',
    category: '生活口语',
    level: 'beginner',
    durationMinutes: 45,
    priceCents: 11800,
    coverUrl: '/catalog/courses/survival-mandarin.webp',
    isSimulated: true,
    teacher: {
      id: sampleTeachers[0].id,
      displayName: sampleTeachers[0].displayName,
      title: sampleTeachers[0].title,
      school: sampleTeachers[0].school,
      rating: sampleTeachers[0].rating
    }
  }
]

function buildRespondPayload(body) {
  const studentTurns = Array.isArray(body?.history)
    ? body.history.filter((t) => t?.speaker === 'student').length
    : 0
  const scenarioId = body?.scenarioId || 'daily-cafe'
  const isTurnTwo = studentTurns >= 2
  return {
    provider: 'local',
    scenarioId,
    reply: isTurnTwo
      ? {
          hanzi: '好的，一杯热乌龙茶少糖，马上为您准备好。',
          pinyin:
            'Hǎo de, yì bēi rè wūlóngchá shǎo táng, mǎshàng wèi nín zhǔnbèi hǎo.',
          english:
            'Got it, one hot oolong tea with less sugar, ready for you shortly.',
          toneMarkers: ['hǎo (3)', 'yì bēi (4-1)', 'shǎo táng (3-2)']
        }
      : {
          hanzi: '有的，我们有热乌龙茶和冰乌龙茶，您想喝热的还是冰的？',
          pinyin:
            'Yǒu de, wǒmen yǒu rè wūlóngchá hé bīng wūlóngchá, nín xiǎng hē rè de háishi bīng de?',
          english:
            'Yes, we have hot and iced oolong tea. Would you prefer hot or iced?',
          toneMarkers: ['yǒu (3)', 'rè (4)', 'wūlóngchá (1-2-2)']
        },
    avatarState: {
      mood: isTurnTwo ? 'encouraging' : 'speaking',
      gesture: 'nod',
      speakingRate: 0.88,
      visemeSequence: ['o', 'e', 'a', 'i', 'u', 'o']
    },
    coaching: {
      pinyin:
        'Yǒu de, wǒmen yǒu rè wūlóngchá hé bīng wūlóngchá, nín xiǎng hē rè de háishi bīng de?',
      grammarNote: {
        zh: '“还是”用于选择疑问句，连接两个选项。',
        en: '"háishi" connects two options in an alternative question.'
      },
      pronunciationTip: {
        zh: '注意“一”在四声前读二声 yí，在二声前读四声 yì。',
        en: 'Remember "yī" shifts to 4th tone "yì" before 1st/2nd/3rd tones.'
      },
      culturalNote: {
        zh: '茶馆点单常用“少糖”或“半糖”来定制甜度。',
        en: 'Use "shǎo táng" (less sugar) when customising tea sweetness.'
      },
      vocabulary: [
        { hanzi: '乌龙茶', pinyin: 'wūlóngchá', meaning: 'oolong tea' }
      ],
      suggestedReplies: [
        {
          hanzi: '我要一杯热乌龙茶，少糖，谢谢。',
          pinyin: 'Wǒ yào yì bēi rè wūlóngchá, shǎo táng, xièxie.',
          english: "I'd like a cup of hot oolong tea, less sugar, please."
        }
      ],
      matchedKeywords: ['乌龙茶'],
      turnNumber: studentTurns || 1
    },
    recommendations: {
      teachers: sampleTeachers,
      courses: sampleCourses
    }
  }
}

async function setupDigitalHumanRoutes(
  page,
  { authenticated = false, failRespond = false } = {}
) {
  const requests = []
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const method = request.method()

    if (pathname === '/api/v1/auth/session') {
      if (authenticated) {
        await route.fulfill(
          json({
            code: 0,
            data: {
              id: '00000000-0000-4000-8000-000000000001',
              role: 'student',
              email: 'learner@example.com',
              displayName: 'Alex Morgan',
              chineseLevel: 'HSK2',
              mustResetPassword: false
            }
          })
        )
      } else {
        await route.fulfill(json({ code: 401, msg: 'Unauthorized' }, 401))
      }
      return
    }

    if (pathname === '/api/v1/digital-human/scenarios' && method === 'GET') {
      await route.fulfill(
        json({ code: 0, msg: '操作成功', data: scenariosPayload })
      )
      return
    }

    if (pathname === '/api/v1/digital-human/respond' && method === 'POST') {
      const payload = request.postDataJSON()
      requests.push(payload)
      if (failRespond) {
        await route.fulfill(
          json({ code: 503, msg: 'Digital human service unavailable' }, 503)
        )
        return
      }
      await route.fulfill(
        json({ code: 0, msg: '操作成功', data: buildRespondPayload(payload) })
      )
      return
    }

    if (pathname === '/api/v1/teachers') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: sampleTeachers,
            pagination: { page: 1, pageSize: 12, total: 1, totalPages: 1 }
          }
        })
      )
      return
    }

    if (pathname === '/api/v1/courses') {
      await route.fulfill(
        json({
          code: 0,
          data: {
            items: sampleCourses,
            pagination: { page: 1, pageSize: 12, total: 1, totalPages: 1 }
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
            items: [],
            pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 }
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
  return requests
}

function attachRuntimeErrorCollector(page) {
  const errors = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (
      msg.type() === 'error' &&
      !msg.text().includes('status of 401 (Unauthorized)')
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

test('public /digital-human studio delivers interactive multi-turn tutoring, coaching, and concierge links', async ({
  page
}) => {
  const runtimeErrors = attachRuntimeErrorCollector(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  const respondRequests = await setupDigitalHumanRoutes(page)

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/digital-human')

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('svg').first()).toBeVisible()

  await expect(page.getByText('Daily Mandarin & Tea Ordering')).toBeVisible()
  await page.getByText('Executive Business Chinese & BCT').click()

  const input = page.getByRole('textbox').first()
  await expect(input).toBeVisible()
  await input.fill('你好，请问这里有乌龙茶吗？')
  await input.press('Enter')

  await expect(
    page.getByText('有的，我们有热乌龙茶和冰乌龙茶，您想喝热的还是冰的？')
  ).toBeVisible()
  await expect(page.getByText('Yǒu de, wǒmen yǒu rè wūlóngchá')).toBeVisible()
  await expect(page.getByText(/connects two options/i)).toBeVisible()
  await expect(page.getByText(sampleTeachers[0].displayName)).toBeVisible()
  await expect(page.getByText(sampleCourses[0].title)).toBeVisible()

  expect(respondRequests.length).toBeGreaterThanOrEqual(1)
  expect(respondRequests[0]).toMatchObject({
    message: '你好，请问这里有乌龙茶吗？'
  })

  await expect(page.getByText(/我要一杯热乌龙茶/)).toBeVisible()
  const useAndSpeakBtn = page
    .getByRole('button', { name: /Use & Speak|使用并朗读/ })
    .first()
  await expect(useAndSpeakBtn).toBeVisible()
  await useAndSpeakBtn.click()

  await expect(
    page.getByText('好的，一杯热乌龙茶少糖，马上为您准备好。')
  ).toBeVisible()

  await page.getByRole('button', { name: 'ZH', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  expect(runtimeErrors).toEqual([])
})

test('digital human passes axe a11y, zero horizontal overflow across 1440/360px, and local fallback resilience', async ({
  page
}) => {
  const runtimeErrors = []
  page.on('pageerror', (err) => runtimeErrors.push(`pageerror: ${err.message}`))

  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  await setupDigitalHumanRoutes(page, { failRespond: true })

  await page.goto('/digital-human')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const input = page.getByRole('textbox').first()
  await input.fill('你好，请介绍学习计划')
  await input.press('Enter')

  await expect(page.locator('#app')).toBeVisible()

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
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
      axe.violations.filter((v) => ['serious', 'critical'].includes(v.impact)),
      `Axe violations at ${viewport.width}px`
    ).toEqual([])
  }

  expect(runtimeErrors).toEqual([])
})

test('homepage links to /digital-human and authenticated /student/digitalHuman mounts cleanly', async ({
  page
}) => {
  const runtimeErrors = attachRuntimeErrorCollector(page)
  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  await setupDigitalHumanRoutes(page, { authenticated: false })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const dhLink = page.locator('a[href="/digital-human"]').first()
  await expect(dhLink).toBeVisible()
  await dhLink.click()
  await expect(page).toHaveURL(/\/digital-human/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.unroute('**/api/v1/**')
  await setupDigitalHumanRoutes(page, { authenticated: true })
  await page.goto('/student/digitalHuman')
  await expect(page.locator('svg').first()).toBeVisible()
  expect(runtimeErrors).toEqual([])
})
