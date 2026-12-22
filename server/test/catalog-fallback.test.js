import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import Fastify from 'fastify'

import { loadConfig } from '../config.js'
import {
  SIMULATED_COURSES,
  SIMULATED_TEACHERS
} from '../data/simulated-catalog.js'
import courseRoutes from '../routes/courses.js'
import teacherRoutes from '../routes/teachers.js'
import {
  mergeAndFilterCourses,
  mergeAndFilterTeachers
} from '../services/catalog-service.js'

const PROJECT_ROOT = fileURLToPath(new URL('../..', import.meta.url))
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function createEmptyStubDb() {
  return {
    prepare(sql) {
      const normalized = sql.trim().toUpperCase()
      return {
        async all() {
          return []
        },
        async get() {
          if (normalized.startsWith('SELECT COUNT(*)')) {
            return { count: 0 }
          }
          return undefined
        },
        async run() {
          return { changes: 0, lastInsertRowid: null }
        }
      }
    },
    transaction(fn) {
      return fn
    }
  }
}

test('simulated catalog has 8 verified teachers, 14 published courses, valid UUIDs, and local WebP assets', () => {
  assert.equal(SIMULATED_TEACHERS.length, 8)
  assert.equal(SIMULATED_COURSES.length, 14)

  const teacherIds = new Set()
  for (const teacher of SIMULATED_TEACHERS) {
    assert.match(teacher.id, UUID_RE)
    assert.equal(teacherIds.has(teacher.id), false)
    teacherIds.add(teacher.id)
    assert.equal(teacher.verified, true)
    assert.equal(teacher.isSimulated, true)
    assert.ok(teacher.avatarUrl.startsWith('/catalog/teachers/'))
    const diskPath = resolve(PROJECT_ROOT, 'public', teacher.avatarUrl.slice(1))
    assert.equal(existsSync(diskPath), true, `Missing asset: ${diskPath}`)
  }

  const courseIds = new Set()
  for (const course of SIMULATED_COURSES) {
    assert.match(course.id, UUID_RE)
    assert.equal(courseIds.has(course.id), false)
    courseIds.add(course.id)
    assert.equal(teacherIds.has(course.teacherId), true)
    assert.equal(course.status, 'published')
    assert.equal(course.isSimulated, true)
    assert.ok(course.coverUrl.startsWith('/catalog/courses/'))
    const diskPath = resolve(PROJECT_ROOT, 'public', course.coverUrl.slice(1))
    assert.equal(existsSync(diskPath), true, `Missing asset: ${diskPath}`)
  }
})

test('serverless-pure catalog and digital-human modules have zero heavy server dependencies', () => {
  const pureFiles = [
    'server/data/simulated-catalog.js',
    'server/services/catalog-service.js',
    'server/services/digital-human-engine.js'
  ]
  const forbiddenImportPattern =
    /from\s+['"](?:pg|fastify|nodemailer|@aws-sdk\/[^'"]+|node:fs[^'"]*)['"]/

  for (const relPath of pureFiles) {
    const source = readFileSync(resolve(PROJECT_ROOT, relPath), 'utf8')
    assert.doesNotMatch(
      source,
      forbiddenImportPattern,
      `${relPath} must remain serverless-pure`
    )
  }
})

test('catalog-service supports bilingual search, level/category/specialty filters, and live deduplication', () => {
  const businessCourses = mergeAndFilterCourses([], { search: 'Business' })
  assert.ok(businessCourses.items.length >= 2)
  assert.ok(businessCourses.facets.categories.includes('商务汉语'))

  const pinyinCourses = mergeAndFilterCourses([], { search: 'Pinyin' })
  assert.ok(pinyinCourses.items.length >= 1)

  const hskCourses = mergeAndFilterCourses([], { search: 'HSK' })
  assert.ok(hskCourses.items.length >= 4)

  const zhSearch = mergeAndFilterCourses([], { search: '商务' })
  assert.ok(zhSearch.items.length >= 2)

  const beginnerCourses = mergeAndFilterCourses([], { level: 'beginner' })
  assert.ok(beginnerCourses.items.length >= 3)
  assert.ok(beginnerCourses.items.every((item) => item.level === 'beginner'))

  const liveCourse = {
    id: '99999999-9999-4999-8999-999999999001',
    teacherId: SIMULATED_TEACHERS[0].id,
    teacher: {
      id: SIMULATED_TEACHERS[0].id,
      displayName: SIMULATED_TEACHERS[0].displayName
    },
    title: 'Live Database Course',
    summary: 'Stored in Postgres',
    description: 'Real course row',
    level: 'intermediate',
    category: '综合汉语',
    durationMinutes: 60,
    priceCents: 15000,
    capacity: 15,
    status: 'published',
    publishedAt: '2026-04-01T00:00:00.000Z'
  }
  const mergedCourses = mergeAndFilterCourses([liveCourse], { pageSize: 20 })
  assert.equal(mergedCourses.items[0].id, liveCourse.id)
  assert.equal(mergedCourses.items[0].isSimulated, undefined)
  assert.equal(mergedCourses.pagination.total, 15)

  const bctTeachers = mergeAndFilterTeachers([], { specialty: '商务汉语' })
  assert.ok(bctTeachers.items.length >= 2)
  assert.ok(bctTeachers.facets.specialties.includes('HSK 3.0 备考'))
})

test('server config defaults enableCatalogFallback to false and allows opt-in via CATALOG_FALLBACK=true', () => {
  assert.equal(loadConfig({}).enableCatalogFallback, false)
  assert.equal(
    loadConfig({ CATALOG_FALLBACK: 'true' }).enableCatalogFallback,
    true
  )
})

function decorateStubAuth(app) {
  app.decorate('requireRole', () => async () => {})
  app.decorate('resolveOptionalAuth', async () => {})
  app.decorate('authenticate', async () => {})
}

test('Fastify teacher and course routes respect enableCatalogFallback flag cleanly', async (t) => {
  const stubDb = createEmptyStubDb()

  const disabledApp = Fastify({ logger: false })
  disabledApp.decorate('db', stubDb)
  disabledApp.decorate('config', { enableCatalogFallback: false })
  decorateStubAuth(disabledApp)
  await disabledApp.register(teacherRoutes)
  await disabledApp.register(courseRoutes)
  await disabledApp.ready()

  const fallbackApp = Fastify({ logger: false })
  fallbackApp.decorate('db', stubDb)
  fallbackApp.decorate('config', { enableCatalogFallback: true })
  decorateStubAuth(fallbackApp)
  await fallbackApp.register(teacherRoutes)
  await fallbackApp.register(courseRoutes)
  await fallbackApp.ready()

  t.after(async () => {
    await disabledApp.close()
    await fallbackApp.close()
  })

  assert.deepEqual(
    (
      await disabledApp.inject({ method: 'GET', url: '/api/v1/teachers' })
    ).json().data.items,
    []
  )
  assert.deepEqual(
    (await disabledApp.inject({ method: 'GET', url: '/api/v1/courses' })).json()
      .data.items,
    []
  )

  const teachersRes = await fallbackApp.inject({
    method: 'GET',
    url: '/api/v1/teachers'
  })
  assert.equal(teachersRes.statusCode, 200)
  assert.equal(teachersRes.json().data.items.length, 8)
  assert.equal(teachersRes.json().data.items[0].isSimulated, true)

  const teacherDetail = await fallbackApp.inject({
    method: 'GET',
    url: `/api/v1/teachers/${SIMULATED_TEACHERS[0].id}`
  })
  assert.equal(teacherDetail.statusCode, 200)
  assert.ok(teacherDetail.json().data.courses.length >= 1)

  const availability = await fallbackApp.inject({
    method: 'GET',
    url: `/api/v1/teachers/${SIMULATED_TEACHERS[0].id}/availability`
  })
  assert.equal(availability.statusCode, 200)
  assert.ok(availability.json().data.busySlots.length >= 1)

  const coursesRes = await fallbackApp.inject({
    method: 'GET',
    url: '/api/v1/courses?level=beginner'
  })
  assert.equal(coursesRes.statusCode, 200)
  assert.ok(coursesRes.json().data.items.length >= 3)
  assert.ok(
    coursesRes.json().data.items.every((item) => item.level === 'beginner')
  )

  const strictError = await fallbackApp.inject({
    method: 'GET',
    url: '/api/v1/courses?unknownParam=1'
  })
  assert.equal(strictError.statusCode, 400)

  const courseDetail = await fallbackApp.inject({
    method: 'GET',
    url: `/api/v1/courses/${SIMULATED_COURSES[0].id}`
  })
  assert.equal(courseDetail.statusCode, 200)
  assert.equal(courseDetail.json().data.id, SIMULATED_COURSES[0].id)
})
