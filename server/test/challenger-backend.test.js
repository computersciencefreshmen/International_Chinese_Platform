import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import Fastify from 'fastify'

import { resolveBackendOrigin } from '../../api/_lib/upstream.js'
import { createAvailabilityHandler } from '../../api/catalog/availability.js'
import { createCourseDetailHandler } from '../../api/catalog/course.js'
import { createCoursesHandler } from '../../api/catalog/courses.js'
import { createTeacherDetailHandler } from '../../api/catalog/teacher.js'
import { createTeachersHandler } from '../../api/catalog/teachers.js'
import { createDigitalHumanHandler } from '../../api/digital-human/tutor.js'
import {
  SIMULATED_COURSES,
  SIMULATED_TEACHERS
} from '../data/simulated-catalog.js'
import digitalHumanRoutes from '../routes/digital-human.js'

const PROJECT_ROOT = fileURLToPath(new URL('../..', import.meta.url))

function req(url, { method = 'GET', headers = {}, body } = {}) {
  return new globalThis.Request(url, {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : typeof body === 'string'
          ? body
          : JSON.stringify(body)
  })
}

test('preview isolation never leaks PRODUCTION_BACKEND_API_ORIGIN on GET or non-GET methods', async () => {
  const previewEnv = {
    VERCEL_ENV: 'preview',
    PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-api.example.com'
  }
  assert.equal(resolveBackendOrigin(previewEnv), null)

  let upstreamCalls = 0
  const forbidFetch = async (url) => {
    upstreamCalls += 1
    throw new Error(`Unexpected upstream fetch in preview: ${url}`)
  }

  const handleTeachers = createTeachersHandler({
    env: previewEnv,
    fetchImpl: forbidFetch
  })
  const handleTeacher = createTeacherDetailHandler({
    env: previewEnv,
    fetchImpl: forbidFetch
  })
  const handleAvailability = createAvailabilityHandler({
    env: previewEnv,
    fetchImpl: forbidFetch
  })
  const handleCourses = createCoursesHandler({
    env: previewEnv,
    fetchImpl: forbidFetch
  })
  const handleCourse = createCourseDetailHandler({
    env: previewEnv,
    fetchImpl: forbidFetch
  })

  const authHeaders = {
    cookie: 'icp_session=preview-cookie',
    authorization: 'Bearer preview-token'
  }

  const getResponses = await Promise.all([
    handleTeachers(
      req('https://preview.example/api/v1/teachers', { headers: authHeaders })
    ),
    handleTeacher(
      req(
        `https://preview.example/api/v1/teachers/${SIMULATED_TEACHERS[0].id}`,
        { headers: authHeaders }
      )
    ),
    handleAvailability(
      req(
        `https://preview.example/api/v1/teachers/${SIMULATED_TEACHERS[0].id}/availability`,
        { headers: authHeaders }
      )
    ),
    handleCourses(
      req('https://preview.example/api/v1/courses', { headers: authHeaders })
    ),
    handleCourse(
      req(`https://preview.example/api/v1/courses/${SIMULATED_COURSES[0].id}`, {
        headers: authHeaders
      })
    )
  ])

  for (const res of getResponses) {
    assert.equal(res.status, 200)
  }
  assert.equal(upstreamCalls, 0)

  for (const method of ['POST', 'PATCH', 'DELETE', 'PUT']) {
    const coursesRes = await handleCourses(
      req('https://preview.example/api/v1/courses', {
        method,
        headers: { ...authHeaders, 'content-type': 'application/json' },
        body: { title: 'Blocked' }
      })
    )
    assert.equal(coursesRes.status, 503)
    assert.equal(coursesRes.headers.get('retry-after'), '60')
    assert.equal(coursesRes.headers.get('cache-control'), 'private, no-store')
    assert.equal((await coursesRes.json()).code, 'PREVIEW_API_DISABLED')

    const courseRes = await handleCourse(
      req(`https://preview.example/api/v1/courses/${SIMULATED_COURSES[0].id}`, {
        method,
        headers: { ...authHeaders, 'content-type': 'application/json' },
        body: { title: 'Blocked' }
      })
    )
    assert.equal(courseRes.status, 503)
    assert.equal((await courseRes.json()).code, 'PREVIEW_API_DISABLED')
  }
  assert.equal(upstreamCalls, 0)
})

test('proxyToBackend forwards multi Set-Cookie and preserves 204 No Content without turning it into 502', async () => {
  const prodEnv = {
    VERCEL_ENV: 'production',
    PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-api.example.com'
  }

  const mockFetch = async (url, init) => {
    if (init.method === 'DELETE' && url.includes('/api/v1/courses/')) {
      return new globalThis.Response(null, {
        status: 204,
        headers: { 'set-cookie': 'icp_session=deleted; Path=/' }
      })
    }

    const headers = new globalThis.Headers({
      'content-type': 'application/json',
      'cache-control': 'private, max-age=0'
    })
    headers.append('set-cookie', 'icp_session=updated; Path=/; HttpOnly')
    headers.append('set-cookie', 'icp_csrf=token123; Path=/')

    return new globalThis.Response(
      JSON.stringify({ code: 0, msg: 'ok', data: { method: init.method } }),
      { status: init.method === 'POST' ? 201 : 200, headers }
    )
  }

  const handleCourses = createCoursesHandler({
    env: prodEnv,
    fetchImpl: mockFetch
  })
  const handleCourse = createCourseDetailHandler({
    env: prodEnv,
    fetchImpl: mockFetch
  })

  for (const method of ['POST', 'PUT', 'PATCH']) {
    const targetHandler = method === 'POST' ? handleCourses : handleCourse
    const targetUrl =
      method === 'POST'
        ? 'https://app.example/api/v1/courses'
        : `https://app.example/api/v1/courses/${SIMULATED_COURSES[0].id}`

    const res = await targetHandler(
      req(targetUrl, {
        method,
        headers: {
          'content-type': 'application/json',
          cookie: 'icp_session=abc',
          authorization: 'Bearer tok'
        },
        body: { title: 'Course Update' }
      })
    )
    assert.equal(res.status, method === 'POST' ? 201 : 200)
    assert.equal(res.headers.get('cache-control'), 'private, max-age=0')
    assert.deepEqual(res.headers.getSetCookie(), [
      'icp_session=updated; Path=/; HttpOnly',
      'icp_csrf=token123; Path=/'
    ])
  }

  const delRes = await handleCourse(
    req(`https://app.example/api/v1/courses/${SIMULATED_COURSES[0].id}`, {
      method: 'DELETE',
      headers: { cookie: 'icp_session=abc' }
    })
  )
  assert.equal(delRes.status, 204)
  assert.deepEqual(delRes.headers.getSetCookie(), [
    'icp_session=deleted; Path=/'
  ])
})

test('authenticated teacher GET /api/v1/courses preserves page, pageSize, and level parameters', async () => {
  const prodEnv = {
    VERCEL_ENV: 'production',
    PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-api.example.com'
  }
  const seenUrls = []

  const mockFetch = async (url) => {
    seenUrls.push(url)
    if (url.includes('/api/v1/auth/session')) {
      return new globalThis.Response(
        JSON.stringify({
          code: 0,
          data: { user: { id: 'teacher-1', role: 'teacher' } }
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }

    const parsed = new URL(url)
    return new globalThis.Response(
      JSON.stringify({
        code: 0,
        msg: '操作成功',
        data: {
          items: [
            {
              id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
              status: parsed.searchParams.get('status') || 'published',
              level: parsed.searchParams.get('level') || 'all'
            }
          ],
          pagination: {
            page: Number(parsed.searchParams.get('page') || 1),
            pageSize: Number(parsed.searchParams.get('pageSize') || 12),
            total: 1,
            totalPages: 1
          }
        }
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    )
  }

  const handleCourses = createCoursesHandler({
    env: prodEnv,
    fetchImpl: mockFetch
  })

  const teacherListRes = await handleCourses(
    req('https://app.example/api/v1/courses?page=2&pageSize=5&level=beginner', {
      headers: { cookie: 'icp_session=teacher-session' }
    })
  )
  assert.equal(teacherListRes.status, 200)
  const teacherListBody = await teacherListRes.json()
  assert.deepEqual(teacherListBody.data.pagination, {
    page: 2,
    pageSize: 5,
    total: 1,
    totalPages: 1
  })
  assert.equal(teacherListBody.data.items[0].level, 'beginner')

  const draftWithLevelRes = await handleCourses(
    req('https://app.example/api/v1/courses?status=draft&level=beginner', {
      headers: { authorization: 'Bearer teacher-token' }
    })
  )
  assert.equal(draftWithLevelRes.status, 200)
  const draftUpstreamUrl = new URL(seenUrls.at(-1))
  assert.equal(draftUpstreamUrl.searchParams.get('status'), 'draft')
  assert.equal(draftUpstreamUrl.searchParams.get('level'), 'beginner')
})

test('catalog endpoints safely handle malformed percent-encoding without throwing URIError', async () => {
  const handleTeacher = createTeacherDetailHandler({ env: {} })
  const handleAvailability = createAvailabilityHandler({ env: {} })
  const handleCourse = createCourseDetailHandler({ env: {} })
  const handleTutor = createDigitalHumanHandler({ env: {} })

  for (const [handler, url, expected] of [
    [handleCourse, 'https://app.example/api/v1/courses/%ZZ', 400],
    [handleTeacher, 'https://app.example/api/v1/teachers/%ZZ', 400],
    [
      handleAvailability,
      'https://app.example/api/v1/teachers/%ZZ/availability',
      400
    ],
    [handleTutor, 'https://app.example/api/v1/digital-human/%ZZ', 404]
  ]) {
    const res = await handler(req(url))
    assert.equal(res.status, expected)
  }
})

test('catalog query validation handles adversarial search payloads and rejects whitespace-only minRating', async () => {
  const handleTeachers = createTeachersHandler({ env: {} })
  const handleCourses = createCoursesHandler({ env: {} })

  for (const search of [
    "' OR 1=1 --",
    '<script>alert(1)</script>',
    '\u3000\u3000商务\u3000\u3000',
    '😀'.repeat(10)
  ]) {
    const res = await handleCourses(
      req(
        `https://app.example/api/v1/courses?search=${encodeURIComponent(search)}`
      )
    )
    assert.equal(res.status, 200)
  }

  assert.equal(
    (
      await handleCourses(
        req(`https://app.example/api/v1/courses?search=${'a'.repeat(201)}`)
      )
    ).status,
    400
  )
  assert.equal(
    (
      await handleCourses(
        req('https://app.example/api/v1/courses?unknownParam=1')
      )
    ).status,
    400
  )
  assert.equal(
    (
      await handleTeachers(
        req('https://app.example/api/v1/teachers?minRating=%20%20%20')
      )
    ).status,
    400
  )
})

test('POST /api/v1/digital-human/respond enforces identical strict body validation in Fastify and Vercel handler', async (t) => {
  const handleTutor = createDigitalHumanHandler({ env: {} })
  const app = Fastify({ logger: false })
  await app.register(digitalHumanRoutes)
  await app.ready()
  t.after(async () => app.close())

  const badDigitalHumanBodies = [
    { scenarioId: '', message: '你好' },
    { scenarioId: 'non-existent', message: '你好' },
    { scenarioId: 'daily-cafe', message: '你好', extra: true },
    { scenarioId: 'daily-cafe', message: '你好', locale: 'fr' },
    {
      scenarioId: 'daily-cafe',
      message: '你好',
      history: [{ speaker: 'hacker', content: 'hi' }]
    },
    {
      scenarioId: 'daily-cafe',
      message: '你好',
      history: Array.from({ length: 21 }, () => ({
        speaker: 'student',
        content: 'hi'
      }))
    },
    {
      scenarioId: 'daily-cafe',
      message: '你好',
      learnerLevel: 'x'.repeat(33)
    }
  ]

  for (const payload of badDigitalHumanBodies) {
    const fastifyRes = await app.inject({
      method: 'POST',
      url: '/api/v1/digital-human/respond',
      payload
    })
    assert.equal(fastifyRes.statusCode, 400)

    const vercelRes = await handleTutor(
      req('https://app.example/api/v1/digital-human/respond', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload
      })
    )
    assert.equal(
      vercelRes.status,
      400,
      `Vercel tutor.js must return 400 for ${JSON.stringify(payload)}`
    )
  }
})

test('50-request concurrency burst across catalog and digital-human handlers preserves immutability and slot isolation', async () => {
  const handleTeachers = createTeachersHandler({ env: {} })
  const handleCourses = createCoursesHandler({ env: {} })
  const handleAvailability = createAvailabilityHandler({ env: {} })
  const handleTutor = createDigitalHumanHandler({ env: {} })

  const beforeTeachers = JSON.stringify(SIMULATED_TEACHERS)
  const beforeCourses = JSON.stringify(SIMULATED_COURSES)
  const scenarios = [
    'daily-cafe',
    'city-metro',
    'business-briefing',
    'hsk-speaking',
    'culture-tea',
    'course-concierge'
  ]

  const results = await Promise.all(
    Array.from({ length: 50 }, (_, index) => {
      const teacher = SIMULATED_TEACHERS[index % SIMULATED_TEACHERS.length]
      return Promise.all([
        handleTeachers(
          req(
            `https://app.example/api/v1/teachers?page=${(index % 2) + 1}&pageSize=4`
          )
        ),
        handleCourses(
          req(
            `https://app.example/api/v1/courses?page=${(index % 3) + 1}&pageSize=5`
          )
        ),
        handleAvailability(
          req(`https://app.example/api/v1/teachers/${teacher.id}/availability`)
        ),
        handleTutor(
          req('https://app.example/api/v1/digital-human/respond', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: {
              scenarioId: scenarios[index % scenarios.length],
              message: `并发练习 ${index}`,
              history: Array.from({ length: index % 4 }, (__, turn) => ({
                speaker: 'student',
                content: `turn ${turn}`
              }))
            }
          })
        )
      ]).then(async ([tRes, cRes, aRes, dRes]) => {
        assert.equal(tRes.status, 200)
        assert.equal(cRes.status, 200)
        assert.equal(aRes.status, 200)
        assert.equal(dRes.status, 200)

        const aJson = await aRes.json()
        const dJson = await dRes.json()
        assert.equal(aJson.data.teacherId, teacher.id)
        assert.equal(aJson.data.busySlots.length, 3)
        assert.equal(dJson.data.coaching.turnNumber, (index % 4) + 1)
      })
    })
  )

  assert.equal(results.length, 50)
  assert.equal(JSON.stringify(SIMULATED_TEACHERS), beforeTeachers)
  assert.equal(JSON.stringify(SIMULATED_COURSES), beforeCourses)
})

test('catalog, digital-human, and serverless catalog API modules have zero transitive heavy server imports', () => {
  const forbiddenExact = new Set(['pg', 'fastify', 'nodemailer'])
  const forbiddenPrefixes = ['@aws-sdk/', 'node:fs']

  function collectExternalImports(entryRelativePath) {
    const visited = new Set()
    const external = new Set()
    const queue = [resolve(PROJECT_ROOT, entryRelativePath)]

    while (queue.length > 0) {
      const current = queue.shift()
      if (visited.has(current)) continue
      visited.add(current)

      const source = readFileSync(current, 'utf8')
      const importPattern =
        /(?:import\s+(?:[\s\S]*?\s+from\s+)?|import\s*\(\s*)['"]([^'"]+)['"]/g
      let match
      while ((match = importPattern.exec(source)) !== null) {
        const specifier = match[1]
        if (specifier.startsWith('.')) {
          queue.push(resolve(dirname(current), specifier))
        } else {
          external.add(specifier)
        }
      }
    }

    return [...external]
  }

  for (const relPath of [
    'server/data/simulated-catalog.js',
    'server/services/catalog-service.js',
    'server/services/digital-human-engine.js',
    'api/_lib/upstream.js',
    'api/catalog/teachers.js',
    'api/catalog/teacher.js',
    'api/catalog/availability.js',
    'api/catalog/courses.js',
    'api/catalog/course.js',
    'api/digital-human/tutor.js',
    'api/preview-api-disabled.js'
  ]) {
    const external = collectExternalImports(relPath)
    const violations = external.filter(
      (spec) =>
        forbiddenExact.has(spec) ||
        forbiddenPrefixes.some((prefix) => spec.startsWith(prefix))
    )
    assert.deepEqual(
      violations,
      [],
      `${relPath} must not transitively import heavy server deps`
    )
  }
})
