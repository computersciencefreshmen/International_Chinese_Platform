/* global process */

import assert from 'node:assert/strict'
import test from 'node:test'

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

function req(url, { method = 'GET', headers = {}, body } = {}) {
  return new globalThis.Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })
}

test('vercel.mjs places explicit catalog and digital-human rewrites ahead of /api/v1/:path*', async () => {
  const prevEnv = process.env.VERCEL_ENV
  const prevProd = process.env.PRODUCTION_BACKEND_API_ORIGIN
  process.env.VERCEL_ENV = 'production'
  process.env.PRODUCTION_BACKEND_API_ORIGIN = 'https://prod-api.example.com'

  try {
    const { config } = await import(
      `../../vercel.mjs?catalog-test=${Date.now()}`
    )
    const sources = config.rewrites.map((item) => item.source)
    const fallbackIndex = sources.indexOf('/api/v1/:path*')
    assert.ok(fallbackIndex > 0)

    for (const expectedSource of [
      '/api/v1/teachers',
      '/api/v1/teachers/:id',
      '/api/v1/teachers/:id/availability',
      '/api/v1/courses',
      '/api/v1/courses/:id',
      '/api/v1/digital-human/:action'
    ]) {
      const idx = sources.indexOf(expectedSource)
      assert.ok(
        idx >= 0 && idx < fallbackIndex,
        `${expectedSource} must precede /api/v1/:path*`
      )
    }
  } finally {
    if (prevEnv === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = prevEnv
    if (prevProd === undefined) delete process.env.PRODUCTION_BACKEND_API_ORIGIN
    else process.env.PRODUCTION_BACKEND_API_ORIGIN = prevProd
  }
})

test('preview catalog functions serve rich simulated data on public GETs and fail closed with 503 on writes or draft queries', async () => {
  const previewEnv = {
    VERCEL_ENV: 'preview',
    PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-api.example.com'
  }

  const handleTeachers = createTeachersHandler({ env: previewEnv })
  const handleTeacher = createTeacherDetailHandler({ env: previewEnv })
  const handleAvailability = createAvailabilityHandler({ env: previewEnv })
  const handleCourses = createCoursesHandler({ env: previewEnv })
  const handleCourse = createCourseDetailHandler({ env: previewEnv })

  const teachersRes = await handleTeachers(
    req('https://preview.example/api/catalog/teachers')
  )
  assert.equal(teachersRes.status, 200)
  const teachersBody = await teachersRes.json()
  assert.equal(teachersBody.code, 0)
  assert.equal(teachersBody.data.items.length, 8)
  assert.equal(teachersBody.data.items[0].isSimulated, true)
  assert.ok(teachersBody.data.facets.specialties.length >= 5)

  const teacherRes = await handleTeacher(
    req(
      `https://preview.example/api/catalog/teacher?id=${SIMULATED_TEACHERS[0].id}`
    )
  )
  assert.equal(teacherRes.status, 200)
  assert.equal((await teacherRes.json()).data.id, SIMULATED_TEACHERS[0].id)

  const availabilityRes = await handleAvailability(
    req(
      `https://preview.example/api/catalog/availability?id=${SIMULATED_TEACHERS[0].id}`
    )
  )
  assert.equal(availabilityRes.status, 200)
  assert.ok((await availabilityRes.json()).data.busySlots.length >= 1)

  const coursesRes = await handleCourses(
    req(
      'https://preview.example/api/catalog/courses?search=Business&level=intermediate'
    )
  )
  assert.equal(coursesRes.status, 200)
  const coursesBody = await coursesRes.json()
  assert.ok(coursesBody.data.items.length >= 1)
  assert.ok(coursesBody.data.facets.categories.includes('商务汉语'))

  const courseRes = await handleCourse(
    req(
      `https://preview.example/api/catalog/course?id=${SIMULATED_COURSES[0].id}`
    )
  )
  assert.equal(courseRes.status, 200)
  assert.equal((await courseRes.json()).data.id, SIMULATED_COURSES[0].id)

  const badUuid = await handleCourse(
    req('https://preview.example/api/catalog/course?id=not-a-uuid')
  )
  assert.equal(badUuid.status, 400)

  const missingCourse = await handleCourse(
    req(
      'https://preview.example/api/catalog/course?id=99999999-9999-4999-8999-999999999999'
    )
  )
  assert.equal(missingCourse.status, 404)

  const postCourse = await handleCourses(
    req('https://preview.example/api/catalog/courses', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { title: 'Test' }
    })
  )
  assert.equal(postCourse.status, 503)
  assert.equal((await postCourse.json()).code, 'PREVIEW_API_DISABLED')

  const patchCourse = await handleCourse(
    req(
      `https://preview.example/api/catalog/course?id=${SIMULATED_COURSES[0].id}`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: { title: 'Updated' }
      }
    )
  )
  assert.equal(patchCourse.status, 503)

  const draftCourses = await handleCourses(
    req('https://preview.example/api/catalog/courses?status=draft')
  )
  assert.equal(draftCourses.status, 503)
})

test('production catalog functions merge live upstream items ahead of simulated items, proxy writes, and preserve Set-Cookie', async () => {
  const prodEnv = {
    VERCEL_ENV: 'production',
    PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-api.example.com',
    PREVIEW_BACKEND_API_ORIGIN: 'https://preview-api.example.com'
  }

  const liveCourseId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  const seenCalls = []

  const mockFetch = async (url, init) => {
    seenCalls.push({ url, method: init.method, headers: init.headers })
    assert.ok(url.startsWith('https://prod-api.example.com'))

    if (init.method === 'POST' && url.includes('/api/v1/courses')) {
      return new globalThis.Response(
        JSON.stringify({
          code: 0,
          msg: '课程草稿已创建',
          data: { id: liveCourseId, status: 'draft' }
        }),
        {
          status: 201,
          headers: {
            'content-type': 'application/json',
            'set-cookie': 'icp_session=fresh-token; Path=/; HttpOnly'
          }
        }
      )
    }

    if (url.includes('/api/v1/courses?status=draft')) {
      return new globalThis.Response(
        JSON.stringify({
          code: 0,
          msg: '操作成功',
          data: {
            items: [{ id: liveCourseId, status: 'draft', title: 'My Draft' }],
            pagination: { page: 1, pageSize: 12, total: 1, totalPages: 1 }
          }
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }

    if (url.includes('/api/v1/courses')) {
      assert.equal(url.includes('locale='), false)
      assert.equal(url.includes('level='), false)
      return new globalThis.Response(
        JSON.stringify({
          code: 0,
          msg: '操作成功',
          data: {
            items: [
              {
                id: liveCourseId,
                teacherId: SIMULATED_TEACHERS[0].id,
                teacher: {
                  id: SIMULATED_TEACHERS[0].id,
                  displayName: SIMULATED_TEACHERS[0].displayName
                },
                title: 'Live Upstream Course',
                summary: 'Real DB course',
                description: 'Real course',
                level: 'beginner',
                category: '综合汉语',
                durationMinutes: 45,
                priceCents: 9900,
                capacity: 20,
                status: 'published',
                publishedAt: '2026-04-01T00:00:00.000Z'
              }
            ]
          }
        }),
        {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'set-cookie': 'icp_session=; Max-Age=0; Path=/'
          }
        }
      )
    }

    return new globalThis.Response('Not found', { status: 404 })
  }

  const handleCourses = createCoursesHandler({
    env: prodEnv,
    fetchImpl: mockFetch
  })

  const publicMerged = await handleCourses(
    req(
      'https://app.example/api/catalog/courses?locale=en&level=beginner&pageSize=20',
      { headers: { cookie: 'icp_session=stale-token' } }
    )
  )
  assert.equal(publicMerged.status, 200)
  assert.match(publicMerged.headers.get('set-cookie') || '', /icp_session=;/)
  const mergedData = (await publicMerged.json()).data
  assert.equal(mergedData.items[0].id, liveCourseId)
  assert.equal(mergedData.items[0].isSimulated, undefined)
  assert.ok(mergedData.items.some((item) => item.isSimulated === true))

  const draftRes = await handleCourses(
    req('https://app.example/api/catalog/courses?status=draft', {
      headers: { authorization: 'Bearer teacher-token' }
    })
  )
  assert.equal(draftRes.status, 200)
  const draftData = (await draftRes.json()).data
  assert.equal(draftData.items.length, 1)
  assert.equal(draftData.items[0].id, liveCourseId)

  const createRes = await handleCourses(
    req('https://app.example/api/catalog/courses', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer teacher-token'
      },
      body: { title: 'New Draft' }
    })
  )
  assert.equal(createRes.status, 201)
  assert.match(createRes.headers.get('set-cookie') || '', /fresh-token/)
  assert.equal((await createRes.json()).data.id, liveCourseId)
})

test('digital human serverless handler serves scenarios and responds locally without API keys', async () => {
  const handleTutor = createDigitalHumanHandler({ env: {} })

  const scenariosRes = await handleTutor(
    req('https://app.example/api/digital-human/tutor?action=scenarios')
  )
  assert.equal(scenariosRes.status, 200)
  assert.equal((await scenariosRes.json()).data.scenarios.length, 6)

  const respondRes = await handleTutor(
    req('https://app.example/api/digital-human/tutor?action=respond', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: {
        scenarioId: 'daily-cafe',
        message: '我要一杯热乌龙茶，少糖。'
      }
    })
  )
  assert.equal(respondRes.status, 200)
  const respondJson = await respondRes.json()
  assert.equal(respondJson.code, 0)
  assert.equal(respondJson.data.provider, 'local')
  assert.ok(respondJson.data.reply.hanzi.length > 0)

  const wrongMethod = await handleTutor(
    req('https://app.example/api/digital-human/tutor?action=respond', {
      method: 'GET'
    })
  )
  assert.equal(wrongMethod.status, 405)

  const unknownAction = await handleTutor(
    req('https://app.example/api/digital-human/tutor?action=unknown')
  )
  assert.equal(unknownAction.status, 404)

  const malformedJson = await handleTutor(
    new globalThis.Request(
      'https://app.example/api/digital-human/tutor?action=respond',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{invalid-json'
      }
    )
  )
  assert.equal(malformedJson.status, 400)

  const oversizedBody = await handleTutor(
    req('https://app.example/api/digital-human/tutor?action=respond', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { scenarioId: 'daily-cafe', message: 'a'.repeat(40 * 1024) }
    })
  )
  assert.equal(oversizedBody.status, 413)
})

test('authenticated teacher/admin pagination is preserved verbatim and PATCH/DELETE proxy cleanly on teacher.js & course.js', async () => {
  const prodEnv = {
    VERCEL_ENV: 'production',
    PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-api.example.com'
  }
  const previewEnv = { VERCEL_ENV: 'preview' }
  const requestedUrls = []

  const mockFetch = async (url, init) => {
    requestedUrls.push({ url, method: init.method })
    if (url.includes('/api/v1/auth/session')) {
      const isAdmin = init.headers.get('authorization') === 'Bearer admin-token'
      return new globalThis.Response(
        JSON.stringify({
          code: 0,
          data: {
            user: {
              id: isAdmin ? 'admin-1' : 'teacher-1',
              role: isAdmin ? 'administrator' : 'teacher'
            }
          }
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }

    if (init.method === 'DELETE') {
      return new globalThis.Response(null, {
        status: 204,
        headers: { 'set-cookie': 'icp_deleted=1; Path=/' }
      })
    }

    const parsed = new URL(url)
    if (init.method === 'GET' && parsed.pathname === '/api/v1/courses') {
      return new globalThis.Response(
        JSON.stringify({
          code: 0,
          msg: '操作成功',
          data: {
            items: [
              {
                id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
                status: parsed.searchParams.get('status') || 'published',
                level: parsed.searchParams.get('level') || 'all'
              }
            ],
            pagination: {
              page: Number(parsed.searchParams.get('page') || 1),
              pageSize: Number(parsed.searchParams.get('pageSize') || 12),
              total: 7,
              totalPages: 2
            }
          }
        }),
        {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'set-cookie': 'icp_session=refreshed; Path=/'
          }
        }
      )
    }

    return new globalThis.Response(
      JSON.stringify({ code: 0, msg: 'ok', data: { ok: true } }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' }
      }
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
  const handleTeacher = createTeacherDetailHandler({
    env: prodEnv,
    fetchImpl: mockFetch
  })

  const teacherPaginated = await handleCourses(
    req('https://app.example/api/v1/courses?page=2&pageSize=5&level=beginner', {
      headers: { authorization: 'Bearer teacher-token' }
    })
  )
  assert.equal(teacherPaginated.status, 200)
  assert.match(teacherPaginated.headers.get('set-cookie') || '', /refreshed/)
  const teacherBody = await teacherPaginated.json()
  assert.deepEqual(teacherBody.data.pagination, {
    page: 2,
    pageSize: 5,
    total: 7,
    totalPages: 2
  })

  const adminPublished = await handleCourses(
    req(
      'https://app.example/api/v1/courses?status=published&page=1&pageSize=1',
      { headers: { authorization: 'Bearer admin-token' } }
    )
  )
  assert.equal(adminPublished.status, 200)
  const adminBody = await adminPublished.json()
  assert.deepEqual(adminBody.data.pagination, {
    page: 1,
    pageSize: 1,
    total: 7,
    totalPages: 2
  })

  const patchTeacher = await handleTeacher(
    req(`https://app.example/api/v1/teachers/${SIMULATED_TEACHERS[0].id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: { bio: 'updated' }
    })
  )
  assert.equal(patchTeacher.status, 200)

  const deleteTeacher = await handleTeacher(
    req(`https://app.example/api/v1/teachers/${SIMULATED_TEACHERS[0].id}`, {
      method: 'DELETE'
    })
  )
  assert.equal(deleteTeacher.status, 204)

  const deleteCourse = await handleCourse(
    req(`https://app.example/api/v1/courses/${SIMULATED_COURSES[0].id}`, {
      method: 'DELETE'
    })
  )
  assert.equal(deleteCourse.status, 204)
  assert.match(deleteCourse.headers.get('set-cookie') || '', /icp_deleted=1/)

  const previewTeacherPatch = await createTeacherDetailHandler({
    env: previewEnv
  })(
    req(`https://preview.example/api/v1/teachers/${SIMULATED_TEACHERS[0].id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: { bio: 'blocked' }
    })
  )
  assert.equal(previewTeacherPatch.status, 503)
})
