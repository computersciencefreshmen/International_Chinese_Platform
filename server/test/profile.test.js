import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'

import cookie from '@fastify/cookie'
import Fastify from 'fastify'

import { createTestDatabase } from './support/database.js'
import { hashPassword } from '../lib/password.js'
import { createSession } from '../lib/session.js'
import authPlugin from '../plugins/auth.js'
import profileRoutes, { isSafeAvatarUrl } from '../routes/profile.js'

function authorization(token) {
  return { authorization: `Bearer ${token}` }
}

async function createTestApp(t) {
  const db = await createTestDatabase()
  const app = Fastify({ logger: false })
  app.decorate('db', db)
  await app.register(cookie)
  await authPlugin(app, {
    db,
    allowBearer: true,
    secureCookies: false,
    sessionTtlSeconds: 3600
  })
  await app.register(profileRoutes)

  const now = new Date().toISOString()
  const passwordHash = await hashPassword('ProfileTest123!')
  const users = {}
  for (const [name, role] of [
    ['student', 'student'],
    ['teacher', 'teacher']
  ]) {
    const id = randomUUID()
    await db
      .prepare(
        `INSERT INTO users (
        id, email, password_hash, role, display_name, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`
      )
      .run(id, `${name}@profile.test`, passwordHash, role, name, now, now)
    users[name] = {
      id,
      token: (await createSession(db, id, { ttlSeconds: 3600 })).token
    }
  }
  await db
    .prepare(
      `INSERT INTO teacher_profiles (
      user_id, school, title, experience_years, specialties_json,
      certificates_json, teaching_style_json, languages_json,
      verified_at, created_at, updated_at
    ) VALUES (?, '初始学校', '讲师', 2, '["口语"]', '[]', '[]', '["中文"]', ?, ?, ?)`
    )
    .run(users.teacher.id, now, now, now)

  await app.ready()
  t.after(async () => {
    await app.close()
    await db.close()
  })
  return { app, db, users }
}

test('teacher can read and update professional profile fields atomically', async (t) => {
  const { app, db, users } = await createTestApp(t)
  const headers = authorization(users.teacher.token)

  const initial = await app.inject({
    method: 'GET',
    url: '/api/v1/me',
    headers
  })
  assert.equal(initial.statusCode, 200)
  assert.equal(initial.json().data.teacherProfile.school, '初始学校')
  assert.deepEqual(initial.json().data.teacherProfile.specialties, ['口语'])
  assert.ok(initial.json().data.teacherProfile.verifiedAt)

  const updated = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers,
    payload: {
      displayName: '林老师',
      bio: '帮助学习者自信表达。',
      teacherProfile: {
        school: '国际中文学院',
        experienceYears: 6,
        hourlyRateCents: 18800,
        specialties: ['HSK', '商务中文'],
        teachingStyle: ['任务驱动'],
        languages: ['中文', '英语']
      }
    }
  })
  assert.equal(updated.statusCode, 200)
  assert.equal(updated.json().data.displayName, '林老师')
  assert.equal(updated.json().data.teacherProfile.experienceYears, 6)
  assert.deepEqual(updated.json().data.teacherProfile.specialties, [
    'HSK',
    '商务中文'
  ])
  assert.equal(updated.json().data.teacherProfile.verifiedAt, null)
  assert.equal(updated.json().data.verificationReset, true)
  assert.equal(
    (
      await db
        .prepare(
          'SELECT hourly_rate_cents FROM teacher_profiles WHERE user_id = ?'
        )
        .get(users.teacher.id)
    ).hourly_rate_cents,
    18800
  )
  assert.equal(
    (
      await db
        .prepare(
          `SELECT COUNT(*) AS count
         FROM audit_logs
         WHERE action = 'teacher.verification.reset' AND entity_id = ?`
        )
        .get(users.teacher.id)
    ).count,
    1
  )
})

test('student cannot write teacher profile fields', async (t) => {
  const { app, db, users } = await createTestApp(t)
  const response = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: authorization(users.student.token),
    payload: { teacherProfile: { school: '伪造学校' } }
  })
  assert.equal(response.statusCode, 403)
  assert.equal(
    (
      await db
        .prepare(
          'SELECT COUNT(*) AS count FROM teacher_profiles WHERE user_id = ?'
        )
        .get(users.student.id)
    ).count,
    0
  )
})

test('profile avatarUrl rejects dangerous schemes and allows https or owned avatar file routes', async (t) => {
  const { app, db, users } = await createTestApp(t)
  const headers = authorization(users.student.token)

  for (const unsafeUrl of [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    '//evil.example/avatar.png',
    'https://user:pass@cdn.example/avatar.png'
  ]) {
    const rejected = await app.inject({
      method: 'PATCH',
      url: '/api/v1/me',
      headers,
      payload: { avatarUrl: unsafeUrl }
    })
    assert.equal(rejected.statusCode, 400, unsafeUrl)
  }

  const ownedAvatarId = randomUUID()
  await db
    .prepare(
      `INSERT INTO files (
        id, owner_id, storage_key, original_name, mime_type,
        size_bytes, sha256, category
      ) VALUES (?, ?, ?, 'avatar.png', 'image/png', 128, ?, 'avatar')`
    )
    .run(
      ownedAvatarId,
      users.student.id,
      `files/${users.student.id}/${ownedAvatarId}`,
      'a'.repeat(64)
    )

  const fileAvatar = `/api/v1/files/${ownedAvatarId}/content`
  const relativeUpdate = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers,
    payload: { avatarUrl: fileAvatar }
  })
  assert.equal(relativeUpdate.statusCode, 200)
  assert.equal(relativeUpdate.json().data.avatarUrl, fileAvatar)

  const httpsUpdate = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers,
    payload: { avatarUrl: 'https://cdn.example.com/avatar.webp' }
  })
  assert.equal(httpsUpdate.statusCode, 200)
  assert.equal(
    httpsUpdate.json().data.avatarUrl,
    'https://cdn.example.com/avatar.webp'
  )

  assert.equal(
    isSafeAvatarUrl('http://cdn.example.com/a.png', { isProduction: true }),
    false
  )
  assert.equal(
    isSafeAvatarUrl('http://127.0.0.1:7777/a.png', { isProduction: true }),
    true
  )
  assert.equal(
    isSafeAvatarUrl('https://cdn.example.com/a.png', { isProduction: true }),
    true
  )
  assert.equal(isSafeAvatarUrl(fileAvatar, { isProduction: true }), true)
})

test('PATCH /api/v1/me rejects missing, foreign-owned, or non-avatar file IDs in avatarUrl', async (t) => {
  const { app, db, users } = await createTestApp(t)
  const foreignAvatarId = randomUUID()
  const wrongCategoryId = randomUUID()

  await db
    .prepare(
      `INSERT INTO files (
        id, owner_id, storage_key, original_name, mime_type,
        size_bytes, sha256, category
      ) VALUES (?, ?, ?, 'foreign.png', 'image/png', 128, ?, 'avatar')`
    )
    .run(
      foreignAvatarId,
      users.teacher.id,
      `files/${users.teacher.id}/${foreignAvatarId}`,
      'b'.repeat(64)
    )

  await db
    .prepare(
      `INSERT INTO files (
        id, owner_id, storage_key, original_name, mime_type,
        size_bytes, sha256, category
      ) VALUES (?, ?, ?, 'cover.png', 'image/png', 128, ?, 'course_cover')`
    )
    .run(
      wrongCategoryId,
      users.student.id,
      `files/${users.student.id}/${wrongCategoryId}`,
      'c'.repeat(64)
    )

  const missingFile = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: authorization(users.student.token),
    payload: { avatarUrl: `/api/v1/files/${randomUUID()}/content` }
  })
  assert.equal(missingFile.statusCode, 400)

  const foreignFile = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: authorization(users.student.token),
    payload: { avatarUrl: `/api/v1/files/${foreignAvatarId}/content` }
  })
  assert.equal(foreignFile.statusCode, 403)

  const wrongCategory = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: authorization(users.student.token),
    payload: { avatarUrl: `/api/v1/files/${wrongCategoryId}/content` }
  })
  assert.equal(wrongCategory.statusCode, 400)
})

test('cosmetic teacher updates keep verified_at while core credential updates reset it and notify active admins', async (t) => {
  const { app, db, users } = await createTestApp(t)
  const now = new Date().toISOString()
  const activeAdminId = randomUUID()
  const disabledAdminId = randomUUID()
  const passwordHash = await hashPassword('ProfileAdmin123!')

  for (const [id, email, status] of [
    [activeAdminId, 'active-admin@profile.test', 'active'],
    [disabledAdminId, 'disabled-admin@profile.test', 'disabled']
  ]) {
    await db
      .prepare(
        `INSERT INTO users (
          id, email, password_hash, role, display_name, status, created_at, updated_at
        ) VALUES (?, ?, ?, 'administrator', 'Admin', ?, ?, ?)`
      )
      .run(id, email, passwordHash, status, now, now)
  }

  const teacherAvatarId = randomUUID()
  await db
    .prepare(
      `INSERT INTO files (
        id, owner_id, storage_key, original_name, mime_type,
        size_bytes, sha256, category
      ) VALUES (?, ?, ?, 'teacher-avatar.png', 'image/png', 128, ?, 'avatar')`
    )
    .run(
      teacherAvatarId,
      users.teacher.id,
      `files/${users.teacher.id}/${teacherAvatarId}`,
      'd'.repeat(64)
    )

  const cosmetic = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: authorization(users.teacher.token),
    payload: {
      bio: '专注高效中文口语与文化交流。',
      avatarUrl: `/api/v1/files/${teacherAvatarId}/content`,
      teacherProfile: {
        school: '初始学校',
        title: '讲师',
        experienceYears: 2,
        certificates: [],
        hourlyRateCents: 22000,
        languages: ['中文', '英语', '法语'],
        specialties: ['HSK', '口语']
      }
    }
  })
  assert.equal(cosmetic.statusCode, 200)
  assert.equal(cosmetic.json().data.verificationReset, false)
  assert.ok(cosmetic.json().data.teacherProfile.verifiedAt)
  assert.equal(cosmetic.json().data.teacherProfile.hourlyRateCents, 22000)
  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) AS count FROM notifications WHERE type = 'teacher.verification_requested'"
        )
        .get()
    ).count,
    0
  )

  for (const [label, patch] of [
    ['certificates', { certificates: ['国际中文教师证书'] }],
    ['title', { title: '高级讲师' }],
    ['school', { school: '新学院' }],
    ['experienceYears', { experienceYears: 8 }]
  ]) {
    await db
      .prepare('UPDATE teacher_profiles SET verified_at = ? WHERE user_id = ?')
      .run(now, users.teacher.id)

    const resetResponse = await app.inject({
      method: 'PATCH',
      url: '/api/v1/me',
      headers: authorization(users.teacher.token),
      payload: { teacherProfile: patch }
    })
    assert.equal(resetResponse.statusCode, 200, label)
    assert.equal(resetResponse.json().data.verificationReset, true, label)
    assert.equal(
      resetResponse.json().data.teacherProfile.verifiedAt,
      null,
      label
    )
  }

  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND type = 'teacher.verification_requested'"
        )
        .get(activeAdminId)
    ).count,
    4
  )
  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND type = 'teacher.verification_requested'"
        )
        .get(disabledAdminId)
    ).count,
    0
  )
})

test('PATCH /api/v1/me accepts HSK3 and native chineseLevel values cleanly', async (t) => {
  const { app, users } = await createTestApp(t)

  const hsk3 = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: authorization(users.student.token),
    payload: { chineseLevel: 'HSK3' }
  })
  assert.equal(hsk3.statusCode, 200)
  assert.equal(hsk3.json().data.chineseLevel, 'HSK3')

  const native = await app.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: authorization(users.teacher.token),
    payload: { chineseLevel: 'native' }
  })
  assert.equal(native.statusCode, 200)
  assert.equal(native.json().data.chineseLevel, 'native')
})
