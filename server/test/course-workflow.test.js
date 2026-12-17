import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'

import cookie from '@fastify/cookie'
import Fastify from 'fastify'

import { createTestDatabase } from './support/database.js'
import { hashPassword } from '../lib/password.js'
import { createSession } from '../lib/session.js'
import authPlugin from '../plugins/auth.js'
import adminRoutes from '../routes/admin.js'
import courseRoutes from '../routes/courses.js'

function authorization(token) {
  return { authorization: `Bearer ${token}` }
}

async function createCourseTestApp(t) {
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
  await app.register(courseRoutes)
  await app.register(adminRoutes)

  const passwordHash = await hashPassword('CourseTest123!')
  const now = new Date().toISOString()
  const insertUser = db.prepare(
    `INSERT INTO users (
      id, email, password_hash, role, display_name, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`
  )

  const accounts = {}
  for (const [key, role, displayName] of [
    ['student', 'student', '测试学生'],
    ['teacher', 'teacher', '王老师'],
    ['otherTeacher', 'teacher', '李老师'],
    ['administrator', 'administrator', '审核员']
  ]) {
    const id = randomUUID()
    await insertUser.run(
      id,
      `${key.toLowerCase()}@course.test`,
      passwordHash,
      role,
      displayName,
      now,
      now
    )
    const session = await createSession(db, id, { ttlSeconds: 3600 })
    accounts[key] = {
      id,
      role,
      headers: authorization(session.token)
    }
  }

  const insertTeacherProfile = db.prepare(
    `INSERT INTO teacher_profiles (user_id, verified_at, created_at, updated_at)
     VALUES (?, ?, ?, ?)`
  )
  await insertTeacherProfile.run(accounts.teacher.id, now, now, now)
  await insertTeacherProfile.run(accounts.otherTeacher.id, now, now, now)

  await app.ready()
  t.after(async () => {
    await app.close()
    await db.close()
  })

  return { app, db, accounts, now }
}

async function addFile(database, ownerId, category = 'course_cover') {
  const id = randomUUID()
  await database
    .prepare(
      `INSERT INTO files (
        id, owner_id, storage_key, original_name, mime_type,
        size_bytes, sha256, category
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      ownerId,
      `files/${ownerId}/${id}`,
      `${category}.png`,
      category === 'course_material' ? 'application/pdf' : 'image/png',
      128,
      'a'.repeat(64),
      category
    )
  return id
}

test('course covers bind only verified owner files and remain immutable after submission', async (t) => {
  const { app, db, accounts } = await createCourseTestApp(t)
  const ownedCoverId = await addFile(db, accounts.teacher.id)
  const replacementCoverId = await addFile(db, accounts.teacher.id)
  const foreignCoverId = await addFile(db, accounts.otherTeacher.id)
  const nonCoverId = await addFile(db, accounts.teacher.id, 'avatar')

  const arbitraryExternalCover = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: {
      title: '不可信外链课程',
      coverUrl: 'https://images.example/cover.png'
    }
  })
  assert.equal(arbitraryExternalCover.statusCode, 400)

  for (const coverFileId of [foreignCoverId, nonCoverId]) {
    const rejected = await app.inject({
      method: 'POST',
      url: '/api/v1/courses',
      headers: accounts.teacher.headers,
      payload: { title: '无效封面课程', coverFileId }
    })
    assert.equal(rejected.statusCode, 400)
  }

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: { title: '真实封面课程', coverFileId: ownedCoverId }
  })
  assert.equal(created.statusCode, 201)
  const courseId = created.json().data.id
  assert.equal(created.json().data.coverFileId, ownedCoverId)
  assert.equal(
    created.json().data.coverUrl,
    `/api/v1/files/${ownedCoverId}/content`
  )

  const publicDraft = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(publicDraft.statusCode, 200)
  assert.equal(publicDraft.json().data.coverFileId, ownedCoverId)
  assert.equal(
    publicDraft.json().data.coverUrl,
    `/api/v1/files/${ownedCoverId}/content`
  )

  const externalUpdate = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers,
    payload: { coverUrl: 'https://images.example/replacement.png' }
  })
  assert.equal(externalUpdate.statusCode, 400)

  for (const coverFileId of [foreignCoverId, nonCoverId]) {
    const rejected = await app.inject({
      method: 'PATCH',
      url: `/api/v1/courses/${courseId}`,
      headers: accounts.teacher.headers,
      payload: { coverFileId }
    })
    assert.equal(rejected.statusCode, 400)
  }

  const cleared = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers,
    payload: { coverFileId: null }
  })
  assert.equal(cleared.statusCode, 200)
  assert.equal(cleared.json().data.coverFileId, null)
  assert.equal(cleared.json().data.coverUrl, null)
  const replaced = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers,
    payload: { coverFileId: replacementCoverId }
  })
  assert.equal(replaced.statusCode, 200)
  assert.equal(replaced.json().data.coverFileId, replacementCoverId)
  assert.equal(
    replaced.json().data.coverUrl,
    `/api/v1/files/${replacementCoverId}/content`
  )

  const submitted = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/submit`,
    headers: accounts.teacher.headers
  })
  assert.equal(submitted.statusCode, 200)

  const pendingUpdate = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers,
    payload: { coverFileId: ownedCoverId }
  })
  assert.equal(pendingUpdate.statusCode, 409)
  assert.equal(pendingUpdate.json().data.currentStatus, 'pending')

  const approved = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${courseId}`,
    headers: accounts.administrator.headers,
    payload: { action: 'approve' }
  })
  assert.equal(approved.statusCode, 200)

  const publishedUpdate = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers,
    payload: { coverFileId: ownedCoverId }
  })
  assert.equal(publishedUpdate.statusCode, 409)
  assert.equal(publishedUpdate.json().data.currentStatus, 'published')

  const publicCourse = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`
  })
  assert.equal(publicCourse.statusCode, 200)
  assert.equal(publicCourse.json().data.coverFileId, replacementCoverId)
  assert.equal(
    publicCourse.json().data.coverUrl,
    `/api/v1/files/${replacementCoverId}/content`
  )
})

test('course responses preserve legacy cover URLs when no file is bound', async (t) => {
  const { app, db, accounts } = await createCourseTestApp(t)
  const courseId = randomUUID()
  await db
    .prepare(
      `INSERT INTO courses (id, teacher_id, title, cover_url)
       VALUES (?, ?, ?, ?)`
    )
    .run(
      courseId,
      accounts.teacher.id,
      '历史课程',
      'https://legacy.example/cover.png'
    )

  const response = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(response.statusCode, 200)
  assert.equal(response.json().data.coverFileId, null)
  assert.equal(
    response.json().data.coverUrl,
    'https://legacy.example/cover.png'
  )
})

test('course workflow enforces ownership and closes the reject-revise-approve loop', async (t) => {
  const { app, db, accounts, now } = await createCourseTestApp(t)

  const createdResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: {
      title: '商务中文沟通实训',
      summary: '用真实职场任务练习口语与书面沟通。',
      description: '包含会议、邮件和商务洽谈三个单元。',
      level: 'intermediate',
      category: '商务中文',
      durationMinutes: 90,
      priceCents: 12900,
      capacity: 24
    }
  })

  assert.equal(createdResponse.statusCode, 201)
  assert.equal(createdResponse.json().code, 0)
  assert.equal(createdResponse.json().data.status, 'draft')
  assert.equal(createdResponse.json().data.teacherId, accounts.teacher.id)
  const courseId = createdResponse.json().data.id

  const invalidId = await app.inject({
    method: 'GET',
    url: '/api/v1/courses/not-a-uuid'
  })
  assert.equal(invalidId.statusCode, 400)

  const anonymousBeforePublish = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`
  })
  assert.equal(anonymousBeforePublish.statusCode, 404)

  const studentCatalogBeforePublish = await app.inject({
    method: 'GET',
    url: '/api/v1/courses?status=draft',
    headers: accounts.student.headers
  })
  assert.equal(studentCatalogBeforePublish.statusCode, 200)
  assert.equal(studentCatalogBeforePublish.json().data.items.length, 0)

  const ownerDrafts = await app.inject({
    method: 'GET',
    url: '/api/v1/courses?status=draft',
    headers: accounts.teacher.headers
  })
  assert.equal(ownerDrafts.statusCode, 200)
  assert.deepEqual(
    ownerDrafts.json().data.items.map((course) => course.id),
    [courseId]
  )

  const otherTeacherDrafts = await app.inject({
    method: 'GET',
    url: '/api/v1/courses?status=draft',
    headers: accounts.otherTeacher.headers
  })
  assert.equal(otherTeacherDrafts.statusCode, 200)
  assert.equal(otherTeacherDrafts.json().data.items.length, 0)

  const studentCreate = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.student.headers,
    payload: { title: '越权课程' }
  })
  assert.equal(studentCreate.statusCode, 403)

  const otherTeacherRead = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.otherTeacher.headers
  })
  assert.equal(otherTeacherRead.statusCode, 403)

  const otherTeacherUpdate = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.otherTeacher.headers,
    payload: { title: '恶意篡改' }
  })
  assert.equal(otherTeacherUpdate.statusCode, 403)

  const otherTeacherSubmit = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/submit`,
    headers: accounts.otherTeacher.headers
  })
  assert.equal(otherTeacherSubmit.statusCode, 403)

  await db
    .prepare('UPDATE teacher_profiles SET verified_at = NULL WHERE user_id = ?')
    .run(accounts.teacher.id)
  const unverifiedSubmission = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/submit`,
    headers: accounts.teacher.headers
  })
  assert.equal(unverifiedSubmission.statusCode, 409)
  await db
    .prepare('UPDATE teacher_profiles SET verified_at = ? WHERE user_id = ?')
    .run(now, accounts.teacher.id)

  const firstSubmission = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/submit`,
    headers: accounts.teacher.headers
  })
  assert.equal(firstSubmission.statusCode, 200)
  assert.equal(firstSubmission.json().data.status, 'pending')

  const updateWhilePending = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers,
    payload: { summary: '待审核时不允许修改' }
  })
  assert.equal(updateWhilePending.statusCode, 409)

  const teacherReviewAttempt = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${courseId}`,
    headers: accounts.teacher.headers,
    payload: { action: 'approve' }
  })
  assert.equal(teacherReviewAttempt.statusCode, 403)

  const reviewQueue = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/course-reviews?status=pending',
    headers: accounts.administrator.headers
  })
  assert.equal(reviewQueue.statusCode, 200)
  assert.equal(reviewQueue.json().data.pagination.total, 1)
  assert.equal(reviewQueue.json().data.items[0].course.id, courseId)

  const targetedReviewQueue = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/course-reviews?status=pending&courseId=${courseId}`,
    headers: accounts.administrator.headers
  })
  assert.equal(targetedReviewQueue.statusCode, 200)
  assert.equal(targetedReviewQueue.json().data.pagination.total, 1)
  assert.equal(targetedReviewQueue.json().data.items[0].course.id, courseId)

  const rejectionWithoutNote = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${courseId}`,
    headers: accounts.administrator.headers,
    payload: { action: 'reject' }
  })
  assert.equal(rejectionWithoutNote.statusCode, 400)

  const rejectedResponse = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${courseId}`,
    headers: accounts.administrator.headers,
    payload: {
      action: 'reject',
      note: '请补充课程学习目标和作业评价标准。'
    }
  })
  assert.equal(rejectedResponse.statusCode, 200)
  assert.equal(rejectedResponse.json().data.course.status, 'rejected')
  assert.equal(rejectedResponse.json().data.review.decision, 'rejected')
  assert.match(
    rejectedResponse.json().data.course.rejectionReason,
    /作业评价标准/
  )
  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND type = 'course.rejected'"
        )
        .get(accounts.teacher.id)
    ).count,
    1
  )
  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) AS count FROM audit_logs WHERE entity_id = ? AND action = 'course.rejected'"
        )
        .get(courseId)
    ).count,
    1
  )

  const revisedResponse = await app.inject({
    method: 'PATCH',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers,
    payload: {
      summary: '已补充明确的学习目标、单元作业和评价量表。'
    }
  })
  assert.equal(revisedResponse.statusCode, 200)
  assert.equal(revisedResponse.json().data.status, 'rejected')
  assert.match(revisedResponse.json().data.summary, /评价量表/)

  const secondSubmission = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/submit`,
    headers: accounts.teacher.headers
  })
  assert.equal(secondSubmission.statusCode, 200)
  assert.equal(secondSubmission.json().data.status, 'pending')
  assert.equal(secondSubmission.json().data.rejectionReason, null)

  await db
    .prepare('UPDATE teacher_profiles SET verified_at = NULL WHERE user_id = ?')
    .run(accounts.teacher.id)
  const approvalWhileUnverified = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${courseId}`,
    headers: accounts.administrator.headers,
    payload: { action: 'approve', note: '不应通过' }
  })
  assert.equal(approvalWhileUnverified.statusCode, 409)
  await db
    .prepare('UPDATE teacher_profiles SET verified_at = ? WHERE user_id = ?')
    .run(now, accounts.teacher.id)

  const approvedResponse = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${courseId}`,
    headers: accounts.administrator.headers,
    payload: {
      action: 'approve',
      note: '修订内容完整，同意发布。'
    }
  })
  assert.equal(approvedResponse.statusCode, 200)
  assert.equal(approvedResponse.json().data.course.status, 'published')
  assert.ok(approvedResponse.json().data.course.publishedAt)
  assert.equal(approvedResponse.json().data.review.decision, 'approved')

  const duplicateReview = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${courseId}`,
    headers: accounts.administrator.headers,
    payload: { action: 'approve' }
  })
  assert.equal(duplicateReview.statusCode, 409)

  const studentCatalogAfterPublish = await app.inject({
    method: 'GET',
    url: '/api/v1/courses?search=%E5%95%86%E5%8A%A1',
    headers: accounts.student.headers
  })
  assert.equal(studentCatalogAfterPublish.statusCode, 200)
  assert.deepEqual(
    studentCatalogAfterPublish.json().data.items.map((course) => course.id),
    [courseId]
  )

  const publicDetail = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`
  })
  assert.equal(publicDetail.statusCode, 200)
  assert.equal(publicDetail.json().data.id, courseId)
  assert.equal(publicDetail.json().data.status, 'published')

  await db
    .prepare('UPDATE teacher_profiles SET verified_at = NULL WHERE user_id = ?')
    .run(accounts.teacher.id)
  const hiddenCatalog = await app.inject({
    method: 'GET',
    url: '/api/v1/courses',
    headers: accounts.student.headers
  })
  assert.deepEqual(hiddenCatalog.json().data.items, [])
  const hiddenPublicDetail = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`
  })
  assert.equal(hiddenPublicDetail.statusCode, 404)
  const ownerStillReadsCourse = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(ownerStillReadsCourse.statusCode, 200)
  await db
    .prepare('UPDATE teacher_profiles SET verified_at = ? WHERE user_id = ?')
    .run(now, accounts.teacher.id)

  const studentMetrics = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/metrics',
    headers: accounts.student.headers
  })
  assert.equal(studentMetrics.statusCode, 403)

  const metrics = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/metrics',
    headers: accounts.administrator.headers
  })
  assert.equal(metrics.statusCode, 200)
  assert.equal(metrics.json().data.users.total, 4)
  assert.deepEqual(metrics.json().data.teachers, {
    total: 2,
    verified: 2,
    pendingVerification: 0
  })
  assert.equal(metrics.json().data.courses.total, 1)
  assert.equal(metrics.json().data.courses.published, 1)
  assert.equal(metrics.json().data.reviews.total, 2)
  assert.ok(metrics.json().data.recentActivity.length >= 4)
})

test('public course endpoints ignore stale session cookies, clear them, and support ILIKE + admin status=all lookup', async (t) => {
  const { app, accounts } = await createCourseTestApp(t)

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: {
      title: 'Business Chinese Mastery',
      summary: 'Negotiation and workplace communication.',
      description: 'Practical business Chinese dialogues.',
      level: 'intermediate',
      category: '综合汉语',
      durationMinutes: 60,
      priceCents: 15000,
      capacity: 10
    }
  })
  assert.equal(created.statusCode, 201)
  const courseId = created.json().data.id

  assert.equal(
    (
      await app.inject({
        method: 'POST',
        url: `/api/v1/courses/${courseId}/submit`,
        headers: accounts.teacher.headers
      })
    ).statusCode,
    200
  )
  assert.equal(
    (
      await app.inject({
        method: 'POST',
        url: `/api/v1/admin/course-reviews/${courseId}`,
        headers: accounts.administrator.headers,
        payload: { action: 'approve', note: 'Approved for catalog' }
      })
    ).statusCode,
    200
  )

  const staleList = await app.inject({
    method: 'GET',
    url: '/api/v1/courses?search=business',
    headers: { cookie: 'icp_session=invalid-expired-token' }
  })
  assert.equal(staleList.statusCode, 200)
  assert.deepEqual(
    staleList.json().data.items.map((item) => item.id),
    [courseId]
  )
  const listCookies = [staleList.headers['set-cookie']].flat().filter(Boolean)
  assert.ok(listCookies.some((header) => header.startsWith('icp_session=;')))

  const staleDetail = await app.inject({
    method: 'GET',
    url: `/api/v1/courses/${courseId}`,
    headers: { cookie: 'icp_session=invalid-expired-token' }
  })
  assert.equal(staleDetail.statusCode, 200)
  assert.equal(staleDetail.json().data.id, courseId)
  const detailCookies = [staleDetail.headers['set-cookie']]
    .flat()
    .filter(Boolean)
  assert.ok(detailCookies.some((header) => header.startsWith('icp_session=;')))

  const adminDeepLink = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/course-reviews?status=all&courseId=${courseId}&search=business`,
    headers: accounts.administrator.headers
  })
  assert.equal(adminDeepLink.statusCode, 200)
  assert.deepEqual(
    adminDeepLink.json().data.items.map((item) => item.course.id),
    [courseId]
  )
  assert.equal(adminDeepLink.json().data.items[0].course.status, 'published')

  const draftCreated = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: {
      title: 'Draft Course For All Queue',
      summary: 'Draft summary.',
      description: 'Draft description.',
      level: 'beginner',
      category: '综合汉语',
      durationMinutes: 45,
      priceCents: 0,
      capacity: 8
    }
  })
  assert.equal(draftCreated.statusCode, 201)
  const draftCourseId = draftCreated.json().data.id

  const allQueue = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/course-reviews?status=all',
    headers: accounts.administrator.headers
  })
  assert.equal(allQueue.statusCode, 200)
  const allIds = allQueue.json().data.items.map((item) => item.course.id)
  assert.ok(allIds.includes(courseId))
  assert.ok(allIds.includes(draftCourseId))
})

test('courses can be archived when published and deleted safely when unreferenced draft or rejected', async (t) => {
  const { app, db, accounts, now } = await createCourseTestApp(t)
  const coverFileId = await addFile(db, accounts.teacher.id, 'course_cover')

  const draftResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: {
      title: '可归档与可删除测试课程',
      coverFileId
    }
  })
  assert.equal(draftResponse.statusCode, 201)
  const courseId = draftResponse.json().data.id

  const archiveDraft = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/archive`,
    headers: accounts.teacher.headers
  })
  assert.equal(archiveDraft.statusCode, 409)

  assert.equal(
    (
      await app.inject({
        method: 'POST',
        url: `/api/v1/courses/${courseId}/submit`,
        headers: accounts.teacher.headers
      })
    ).statusCode,
    200
  )
  assert.equal(
    (
      await app.inject({
        method: 'POST',
        url: `/api/v1/admin/course-reviews/${courseId}`,
        headers: accounts.administrator.headers,
        payload: { action: 'approve', note: '批准发布' }
      })
    ).statusCode,
    200
  )

  const deletePublished = await app.inject({
    method: 'DELETE',
    url: `/api/v1/courses/${courseId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(deletePublished.statusCode, 409)

  for (const forbiddenActor of [accounts.otherTeacher, accounts.student]) {
    const forbiddenArchive = await app.inject({
      method: 'POST',
      url: `/api/v1/courses/${courseId}/archive`,
      headers: forbiddenActor.headers
    })
    assert.equal(forbiddenArchive.statusCode, 403)
  }

  const teacherArchived = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/archive`,
    headers: accounts.teacher.headers
  })
  assert.equal(teacherArchived.statusCode, 200)
  assert.equal(teacherArchived.json().data.course.status, 'archived')
  assert.equal(teacherArchived.json().data.course.publishedAt, null)

  const adminArchiveAlreadyArchived = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${courseId}/archive`,
    headers: accounts.administrator.headers
  })
  assert.equal(adminArchiveAlreadyArchived.statusCode, 409)

  // Admin can archive a published course directly
  const adminTarget = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: { title: '管理员归档测试课程' }
  })
  const adminTargetId = adminTarget.json().data.id
  await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${adminTargetId}/submit`,
    headers: accounts.teacher.headers
  })
  await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${adminTargetId}`,
    headers: accounts.administrator.headers,
    payload: { action: 'approve' }
  })
  const adminArchived = await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${adminTargetId}/archive`,
    headers: accounts.administrator.headers
  })
  assert.equal(adminArchived.statusCode, 200)
  assert.equal(adminArchived.json().data.course.status, 'archived')

  // Draft deletion with cover_file_id and RBAC checks
  const deletableDraft = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: {
      title: '带封面的草稿课程',
      coverFileId
    }
  })
  assert.equal(deletableDraft.statusCode, 201)
  const deletableDraftId = deletableDraft.json().data.id

  for (const forbiddenActor of [
    accounts.otherTeacher,
    accounts.student,
    accounts.administrator
  ]) {
    const forbiddenDelete = await app.inject({
      method: 'DELETE',
      url: `/api/v1/courses/${deletableDraftId}`,
      headers: forbiddenActor.headers
    })
    assert.equal(forbiddenDelete.statusCode, 403)
  }

  const deletedDraft = await app.inject({
    method: 'DELETE',
    url: `/api/v1/courses/${deletableDraftId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(deletedDraft.statusCode, 200)
  assert.equal(deletedDraft.json().data.deletedId, deletableDraftId)
  assert.equal(
    (
      await db
        .prepare('SELECT COUNT(*) AS count FROM courses WHERE id = ?')
        .get(deletableDraftId)
    ).count,
    0
  )
  assert.equal(
    (
      await db
        .prepare('SELECT COUNT(*) AS count FROM files WHERE id = ?')
        .get(coverFileId)
    ).count,
    1
  )

  // Rejected course can also be deleted unless linked appointments/assignments exist
  const referencedCourse = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: { title: '有关联预约的驳回课程' }
  })
  const referencedCourseId = referencedCourse.json().data.id
  await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${referencedCourseId}/submit`,
    headers: accounts.teacher.headers
  })
  await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${referencedCourseId}`,
    headers: accounts.administrator.headers,
    payload: { action: 'reject', note: '需要修改' }
  })

  await db
    .prepare(
      `INSERT INTO appointments (
        id, student_id, teacher_id, course_id, scheduled_start, scheduled_end,
        topic, status
      ) VALUES (?, ?, ?, ?, ?, ?, '关联预约', 'pending')`
    )
    .run(
      randomUUID(),
      accounts.student.id,
      accounts.teacher.id,
      referencedCourseId,
      now,
      new Date(Date.now() + 3600_000).toISOString()
    )

  const deleteWithAppointment = await app.inject({
    method: 'DELETE',
    url: `/api/v1/courses/${referencedCourseId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(deleteWithAppointment.statusCode, 409)

  const assignmentBlockedCourse = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: { title: '有关联作业的草稿课程' }
  })
  const assignmentBlockedId = assignmentBlockedCourse.json().data.id
  await db
    .prepare(
      `INSERT INTO assignments (
        id, course_id, teacher_id, title, instructions, max_score, status
      ) VALUES (?, ?, ?, '关联作业', '', 100, 'draft')`
    )
    .run(randomUUID(), assignmentBlockedId, accounts.teacher.id)

  const deleteWithAssignment = await app.inject({
    method: 'DELETE',
    url: `/api/v1/courses/${assignmentBlockedId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(deleteWithAssignment.statusCode, 409)

  const cleanRejected = await app.inject({
    method: 'POST',
    url: '/api/v1/courses',
    headers: accounts.teacher.headers,
    payload: { title: '无关联的驳回课程' }
  })
  const cleanRejectedId = cleanRejected.json().data.id
  await app.inject({
    method: 'POST',
    url: `/api/v1/courses/${cleanRejectedId}/submit`,
    headers: accounts.teacher.headers
  })
  await app.inject({
    method: 'POST',
    url: `/api/v1/admin/course-reviews/${cleanRejectedId}`,
    headers: accounts.administrator.headers,
    payload: { action: 'reject', note: '暂不发布' }
  })
  const deletedRejected = await app.inject({
    method: 'DELETE',
    url: `/api/v1/courses/${cleanRejectedId}`,
    headers: accounts.teacher.headers
  })
  assert.equal(deletedRejected.statusCode, 200)
  assert.equal(deletedRejected.json().data.deletedId, cleanRejectedId)
})

test('GET /api/v1/admin/metrics reports verified and pendingVerification active teachers', async (t) => {
  const { app, db, accounts } = await createCourseTestApp(t)
  await db
    .prepare('UPDATE teacher_profiles SET verified_at = NULL WHERE user_id = ?')
    .run(accounts.otherTeacher.id)

  const metrics = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/metrics',
    headers: accounts.administrator.headers
  })
  assert.equal(metrics.statusCode, 200)
  assert.deepEqual(metrics.json().data.teachers, {
    total: 2,
    verified: 1,
    pendingVerification: 1
  })
})
