import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'

import cookie from '@fastify/cookie'
import Fastify from 'fastify'

import { createTestDatabase } from './support/database.js'
import { createSession } from '../lib/session.js'
import authPlugin from '../plugins/auth.js'
import appointmentRoutes from '../routes/appointments.js'
import teacherRoutes from '../routes/teachers.js'

function readBody(response) {
  return JSON.parse(response.body)
}

function bearer(token) {
  return { authorization: `Bearer ${token}` }
}

async function addUser(database, { id = randomUUID(), role, displayName }) {
  await database
    .prepare(
      `INSERT INTO users (
        id, email, password_hash, role, display_name, status
      ) VALUES (?, ?, ?, ?, ?, 'active')`
    )
    .run(id, `${role}-${id}@example.com`, 'x'.repeat(64), role, displayName)

  const session = await createSession(database, id, { ttlSeconds: 3600 })
  return { id, role, displayName, token: session.token }
}

async function addTeacherProfile(database, teacherId, overrides = {}) {
  await database
    .prepare(
      `INSERT INTO teacher_profiles (
        user_id, school, title, experience_years, rating,
        hourly_rate_cents, specialties_json, certificates_json,
        teaching_style_json, languages_json, verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      teacherId,
      overrides.school ?? '国际中文学院',
      overrides.title ?? '国际中文讲师',
      overrides.experienceYears ?? 6,
      overrides.rating ?? 4.8,
      overrides.hourlyRateCents ?? 16800,
      JSON.stringify(overrides.specialties ?? ['口语', 'HSK']),
      JSON.stringify(overrides.certificates ?? ['国际中文教师证书']),
      JSON.stringify(overrides.teachingStyle ?? ['情景教学']),
      JSON.stringify(overrides.languages ?? ['中文', '英语']),
      overrides.verifiedAt ?? '2026-01-01T00:00:00.000Z'
    )
}

async function addCourse(database, teacherId, overrides = {}) {
  const id = overrides.id ?? randomUUID()
  await database
    .prepare(
      `INSERT INTO courses (
        id, teacher_id, title, summary, level, category,
        duration_minutes, price_cents, status, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      teacherId,
      overrides.title ?? '生活汉语',
      overrides.summary ?? '真实场景中文训练',
      overrides.level ?? 'beginner',
      overrides.category ?? '综合汉语',
      overrides.durationMinutes ?? 45,
      overrides.priceCents ?? 9900,
      overrides.status ?? 'published',
      overrides.status === 'draft' ? null : '2026-01-01T00:00:00.000Z'
    )
  return id
}

function futureIso(minutesFromNow) {
  return new Date(Date.now() + minutesFromNow * 60_000).toISOString()
}

async function createTestApp(t) {
  const database = await createTestDatabase()
  const app = Fastify({ logger: false })
  app.decorate('db', database)

  await app.register(cookie)
  await authPlugin(app, {
    db: database,
    secureCookies: false,
    sessionTtlSeconds: 3600
  })
  await app.register(teacherRoutes)
  await app.register(appointmentRoutes)
  await app.ready()

  t.after(async () => {
    await app.close()
    await database.close()
  })

  return { app, database }
}

async function requestAppointment(
  app,
  student,
  teacher,
  courseId,
  overrides = {}
) {
  return app.inject({
    method: 'POST',
    url: '/api/v1/appointments',
    headers: bearer(student.token),
    payload: {
      teacherId: teacher.id,
      courseId,
      topic: overrides.topic ?? '口语练习',
      message: overrides.message ?? '希望加强真实情景表达。',
      scheduledStart: overrides.scheduledStart ?? futureIso(180),
      durationMinutes: overrides.durationMinutes ?? 45
    }
  })
}

async function insertAppointment(
  database,
  {
    id = randomUUID(),
    studentId,
    teacherId,
    courseId,
    scheduledStart,
    durationMinutes = 45,
    topic = '口语练习',
    status = 'pending'
  }
) {
  const start = new Date(scheduledStart)
  const end = new Date(start.getTime() + durationMinutes * 60_000)
  await database
    .prepare(
      `INSERT INTO appointments (
        id, student_id, teacher_id, course_id, scheduled_start,
        scheduled_end, topic, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      studentId,
      teacherId,
      courseId,
      start.toISOString(),
      end.toISOString(),
      topic,
      status
    )
  return id
}
test('teacher discovery exposes active teachers and only their published courses', async (t) => {
  const { app, database } = await createTestApp(t)
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '陈老师'
  })
  await addTeacherProfile(database, teacher.id, { specialties: ['商务汉语'] })
  const publishedCourseId = await addCourse(database, teacher.id)
  const coverFileId = randomUUID()
  await database
    .prepare(
      `INSERT INTO files (
        id, owner_id, storage_key, original_name, mime_type,
        size_bytes, sha256, category
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'course_cover')`
    )
    .run(
      coverFileId,
      teacher.id,
      `files/${teacher.id}/${coverFileId}`,
      'published-course.png',
      'image/png',
      128,
      'a'.repeat(64)
    )
  await database
    .prepare('UPDATE courses SET cover_file_id = ? WHERE id = ?')
    .run(coverFileId, publishedCourseId)
  const legacyCourseId = await addCourse(database, teacher.id, {
    title: 'Legacy cover course'
  })
  await database
    .prepare('UPDATE courses SET cover_url = ? WHERE id = ?')
    .run('https://legacy.example/teacher-course.png', legacyCourseId)
  await addCourse(database, teacher.id, {
    status: 'draft',
    title: '未发布课程'
  })

  const listing = await app.inject({
    method: 'GET',
    url: '/api/v1/teachers?search=%E9%99%88&specialty=%E5%95%86%E5%8A%A1'
  })

  assert.equal(listing.statusCode, 200)
  assert.equal(readBody(listing).code, 0)
  assert.equal(readBody(listing).data.items.length, 1)
  assert.equal(readBody(listing).data.items[0].publishedCourseCount, 2)
  assert.equal(readBody(listing).data.items[0].rating, 4.8)

  const detail = await app.inject({
    method: 'GET',
    url: `/api/v1/teachers/${teacher.id}`
  })

  assert.equal(detail.statusCode, 200)
  const courses = new Map(
    readBody(detail).data.courses.map((course) => [course.id, course])
  )
  assert.deepEqual(
    new Set(courses.keys()),
    new Set([publishedCourseId, legacyCourseId])
  )
  assert.equal(courses.get(publishedCourseId).coverFileId, coverFileId)
  assert.equal(
    courses.get(publishedCourseId).coverUrl,
    `/api/v1/files/${coverFileId}/content`
  )
  assert.equal(courses.get(legacyCourseId).coverFileId, null)
  assert.equal(
    courses.get(legacyCourseId).coverUrl,
    'https://legacy.example/teacher-course.png'
  )
})

test('a student request can be accepted atomically with a classroom, notifications and audit', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '学习者甲'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '教师甲'
  })
  await addTeacherProfile(database, teacher.id)
  const courseId = await addCourse(database, teacher.id)

  const created = await requestAppointment(app, student, teacher, courseId, {
    scheduledStart: futureIso(10)
  })
  assert.equal(created.statusCode, 201)
  const appointmentId = readBody(created).data.id
  assert.equal(readBody(created).data.status, 'pending')
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM notifications
         WHERE resource_id = ? AND type = 'appointment.requested'`
        )
        .get(appointmentId)
    ).count,
    1
  )
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM audit_logs
         WHERE action = 'appointment.requested' AND entity_id = ?`
        )
        .get(appointmentId)
    ).count,
    1
  )

  await database
    .prepare('UPDATE teacher_profiles SET verified_at = NULL WHERE user_id = ?')
    .run(teacher.id)
  const acceptWhileUnverified = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${appointmentId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'accept' }
  })
  assert.equal(acceptWhileUnverified.statusCode, 409)
  assert.equal(
    (
      await database
        .prepare('SELECT status FROM appointments WHERE id = ?')
        .get(appointmentId)
    ).status,
    'pending'
  )
  assert.equal(
    (
      await database
        .prepare(
          'SELECT COUNT(*) AS count FROM classrooms WHERE appointment_id = ?'
        )
        .get(appointmentId)
    ).count,
    0
  )
  await database
    .prepare('UPDATE teacher_profiles SET verified_at = ? WHERE user_id = ?')
    .run(new Date().toISOString(), teacher.id)

  const accepted = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${appointmentId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'accept', note: '课堂见。' }
  })

  assert.equal(accepted.statusCode, 200)
  const acceptedData = readBody(accepted).data
  assert.equal(acceptedData.status, 'accepted')
  assert.equal(acceptedData.responseNote, '课堂见。')
  assert.match(acceptedData.classroom.roomCode, /^[A-Za-z0-9_-]{6,64}$/)
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM notifications
         WHERE resource_type = 'appointment' AND resource_id = ?`
        )
        .get(appointmentId)
    ).count,
    3
  )
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM audit_logs
         WHERE action = 'appointment.accepted' AND entity_id = ?`
        )
        .get(appointmentId)
    ).count,
    1
  )

  const joinInfo = await app.inject({
    method: 'GET',
    url: `/api/v1/classrooms/${acceptedData.classroom.id}/join-info`,
    headers: bearer(student.token)
  })
  assert.equal(joinInfo.statusCode, 200)
  assert.equal(
    readBody(joinInfo).data.roomCode,
    acceptedData.classroom.roomCode
  )
  assert.deepEqual(
    new Set(readBody(joinInfo).data.participants.map((item) => item.role)),
    new Set(['student', 'teacher'])
  )
  assert.deepEqual(readBody(joinInfo).data.iceServers, [])
})

test('teachers can reject pending requests and either participant can cancel an active request', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '学习者乙'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '教师乙'
  })
  await addTeacherProfile(database, teacher.id)
  const courseId = await addCourse(database, teacher.id)

  const rejectedRequest = await requestAppointment(
    app,
    student,
    teacher,
    courseId,
    { scheduledStart: futureIso(300) }
  )
  const rejectedId = readBody(rejectedRequest).data.id
  const rejected = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${rejectedId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'reject', note: '该时段无法授课。' }
  })
  assert.equal(rejected.statusCode, 200)
  assert.equal(readBody(rejected).data.status, 'rejected')
  assert.equal(
    (
      await database
        .prepare(
          'SELECT COUNT(*) AS count FROM classrooms WHERE appointment_id = ?'
        )
        .get(rejectedId)
    ).count,
    0
  )

  const pendingRequest = await requestAppointment(
    app,
    student,
    teacher,
    courseId,
    { scheduledStart: futureIso(420) }
  )
  const pendingId = readBody(pendingRequest).data.id
  const studentCancelled = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${pendingId}/cancel`,
    headers: bearer(student.token),
    payload: { reason: '行程有变' }
  })
  assert.equal(studentCancelled.statusCode, 200)
  assert.equal(readBody(studentCancelled).data.status, 'cancelled')

  const acceptedRequest = await requestAppointment(
    app,
    student,
    teacher,
    courseId,
    { scheduledStart: futureIso(540) }
  )
  const acceptedId = readBody(acceptedRequest).data.id
  await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${acceptedId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'accept' }
  })
  const teacherCancelled = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${acceptedId}/cancel`,
    headers: bearer(teacher.token),
    payload: { reason: '临时教研安排' }
  })
  assert.equal(teacherCancelled.statusCode, 200)
  assert.equal(readBody(teacherCancelled).data.status, 'cancelled')
  assert.equal(readBody(teacherCancelled).data.classroom.status, 'closed')
})

test('accepting an overlapping lesson is rejected without partial side effects', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '学习者丙'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '教师丙'
  })
  await addTeacherProfile(database, teacher.id)
  const courseId = await addCourse(database, teacher.id)
  const sharedStart = futureIso(720)

  const first = await requestAppointment(app, student, teacher, courseId, {
    scheduledStart: sharedStart,
    durationMinutes: 60,
    topic: '第一节课'
  })
  const second = await requestAppointment(app, student, teacher, courseId, {
    scheduledStart: new Date(
      new Date(sharedStart).getTime() + 30 * 60_000
    ).toISOString(),
    durationMinutes: 60,
    topic: '冲突课程'
  })
  const firstId = readBody(first).data.id
  const secondId = readBody(second).data.id

  const accepted = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${firstId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'accept' }
  })
  assert.equal(accepted.statusCode, 200)

  const conflicted = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${secondId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'accept' }
  })
  assert.equal(conflicted.statusCode, 409)
  assert.equal(readBody(conflicted).data.conflictingAppointmentId, firstId)
  assert.equal(
    (
      await database
        .prepare('SELECT status FROM appointments WHERE id = ?')
        .get(secondId)
    ).status,
    'pending'
  )
  assert.equal(
    (
      await database
        .prepare(
          'SELECT COUNT(*) AS count FROM classrooms WHERE appointment_id = ?'
        )
        .get(secondId)
    ).count,
    0
  )
})

test('a student cannot be accepted into overlapping lessons with different teachers', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '档期冲突学生'
  })
  const firstTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '第一位教师'
  })
  const secondTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '第二位教师'
  })
  await addTeacherProfile(database, firstTeacher.id)
  await addTeacherProfile(database, secondTeacher.id)
  const firstCourseId = await addCourse(database, firstTeacher.id)
  const secondCourseId = await addCourse(database, secondTeacher.id)
  const sharedStart = futureIso(780)

  const first = await requestAppointment(
    app,
    student,
    firstTeacher,
    firstCourseId,
    {
      scheduledStart: sharedStart,
      durationMinutes: 60,
      topic: '第一位教师的课堂'
    }
  )
  const second = await requestAppointment(
    app,
    student,
    secondTeacher,
    secondCourseId,
    {
      scheduledStart: new Date(
        new Date(sharedStart).getTime() + 20 * 60_000
      ).toISOString(),
      durationMinutes: 60,
      topic: '第二位教师的重叠课堂'
    }
  )
  const firstId = readBody(first).data.id
  const secondId = readBody(second).data.id

  const accepted = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${firstId}/respond`,
    headers: bearer(firstTeacher.token),
    payload: { action: 'accept' }
  })
  assert.equal(accepted.statusCode, 200)

  const conflicted = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${secondId}/respond`,
    headers: bearer(secondTeacher.token),
    payload: { action: 'accept' }
  })
  assert.equal(conflicted.statusCode, 409)
  assert.equal(readBody(conflicted).data.conflictingAppointmentId, firstId)
  assert.equal(readBody(conflicted).data.conflictingParticipant, 'student')
  assert.equal(
    (
      await database
        .prepare('SELECT status FROM appointments WHERE id = ?')
        .get(secondId)
    ).status,
    'pending'
  )
  assert.equal(
    (
      await database
        .prepare(
          'SELECT COUNT(*) AS count FROM classrooms WHERE appointment_id = ?'
        )
        .get(secondId)
    ).count,
    0
  )
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM audit_logs
         WHERE entity_id = ? AND action = 'appointment.accepted'`
        )
        .get(secondId)
    ).count,
    0
  )
})

test('appointment search is server-side beyond 100 rows and safely covers operational fields', async (t) => {
  const { app, database } = await createTestApp(t)
  const administrator = await addUser(database, {
    role: 'administrator',
    displayName: '排期管理员'
  })
  const fillerStudent = await addUser(database, {
    role: 'student',
    displayName: '普通学生'
  })
  const fillerTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '普通教师'
  })
  await addTeacherProfile(database, fillerTeacher.id)
  const fillerCourseId = await addCourse(database, fillerTeacher.id, {
    title: '常规课程'
  })

  const baseStart = Date.now() + 48 * 60 * 60 * 1000
  const insertFillers = database.transaction(async () => {
    for (let index = 0; index < 101; index += 1) {
      await insertAppointment(database, {
        studentId: fillerStudent.id,
        teacherId: fillerTeacher.id,
        courseId: fillerCourseId,
        scheduledStart: new Date(
          baseStart + index * 60 * 60 * 1000
        ).toISOString(),
        topic: `常规排期 ${String(index + 1).padStart(3, '0')}`
      })
    }
  })
  await insertFillers()

  const targetStudent = await addUser(database, {
    role: 'student',
    displayName: 'Aurora Learner'
  })
  const targetTeacher = await addUser(database, {
    role: 'teacher',
    displayName: 'Professor Jade'
  })
  await addTeacherProfile(database, targetTeacher.id)
  const targetCourseId = await addCourse(database, targetTeacher.id, {
    title: 'Scalable Mandarin Lab'
  })
  const targetId = await insertAppointment(database, {
    studentId: targetStudent.id,
    teacherId: targetTeacher.id,
    courseId: targetCourseId,
    scheduledStart: new Date(baseStart + 101 * 60 * 60 * 1000).toISOString(),
    topic: 'Needle %_ Topic',
    status: 'accepted'
  })
  await database
    .prepare(
      `INSERT INTO classrooms (
        id, appointment_id, room_code, status
      ) VALUES (?, ?, ?, 'scheduled')`
    )
    .run(randomUUID(), targetId, 'Scale-Room-101')

  const unfiltered = await app.inject({
    method: 'GET',
    url: '/api/v1/appointments?page=1&pageSize=100',
    headers: bearer(administrator.token)
  })
  assert.equal(unfiltered.statusCode, 200)
  assert.equal(readBody(unfiltered).data.pagination.total, 102)
  assert.equal(
    readBody(unfiltered).data.items.some((item) => item.id === targetId),
    false
  )

  const searches = [
    ['topic', 'Needle'],
    ['literal wildcard characters', '%_'],
    ['student name', 'aUrOrA lEaRnEr'],
    ['teacher name', 'pRoFeSsOr JaDe'],
    ['course title', 'sCaLaBlE mAnDaRiN'],
    ['room code', 'scale-room-101'],
    ['appointment id', targetId.slice(0, 12)]
  ]
  for (const [field, search] of searches) {
    const response = await app.inject({
      method: 'GET',
      url: `/api/v1/appointments?page=1&pageSize=20&search=${encodeURIComponent(search)}`,
      headers: bearer(administrator.token)
    })
    assert.equal(response.statusCode, 200, field)
    const data = readBody(response).data
    assert.equal(data.pagination.total, 1, field)
    assert.deepEqual(
      data.items.map((item) => item.id),
      [targetId],
      field
    )
  }
})

test('concurrent overlapping acceptances allow at most one teacher and student booking', async (t) => {
  const { app, database } = await createTestApp(t)

  async function assertSingleAcceptance({ requests, participant }) {
    const responses = await Promise.all(
      requests.map(({ appointmentId, teacher }) =>
        app.inject({
          method: 'PATCH',
          url: `/api/v1/appointments/${appointmentId}/respond`,
          headers: bearer(teacher.token),
          payload: { action: 'accept' }
        })
      )
    )
    assert.deepEqual(
      responses.map((response) => response.statusCode).sort(),
      [200, 409]
    )

    const success = responses.find((response) => response.statusCode === 200)
    const conflict = responses.find((response) => response.statusCode === 409)
    const acceptedId = readBody(success).data.id
    const conflictBody = readBody(conflict)
    assert.equal(conflictBody.data.conflictingAppointmentId, acceptedId)
    assert.equal(conflictBody.data.conflictingParticipant, participant)

    const ids = requests.map((request) => request.appointmentId)
    const accepted = await database
      .prepare(
        `SELECT id FROM appointments
         WHERE id IN (?, ?) AND status = 'accepted'`
      )
      .all(...ids)
    assert.deepEqual(
      accepted.map((row) => row.id),
      [acceptedId]
    )
    assert.equal(
      (
        await database
          .prepare(
            `SELECT COUNT(*) AS count FROM classrooms
             WHERE appointment_id IN (?, ?)`
          )
          .get(...ids)
      ).count,
      1
    )
  }

  const sharedTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '并发教师'
  })
  await addTeacherProfile(database, sharedTeacher.id)
  const sharedTeacherCourse = await addCourse(database, sharedTeacher.id)
  const firstStudent = await addUser(database, {
    role: 'student',
    displayName: '并发学生甲'
  })
  const secondStudent = await addUser(database, {
    role: 'student',
    displayName: '并发学生乙'
  })
  const teacherStart = futureIso(2_400)
  const teacherRequests = await Promise.all(
    [firstStudent, secondStudent].map((student, index) =>
      requestAppointment(app, student, sharedTeacher, sharedTeacherCourse, {
        scheduledStart: new Date(
          Date.parse(teacherStart) + index * 10 * 60_000
        ).toISOString(),
        durationMinutes: 60,
        topic: `教师并发冲突 ${index + 1}`
      })
    )
  )
  await assertSingleAcceptance({
    participant: 'teacher',
    requests: teacherRequests.map((response) => ({
      appointmentId: readBody(response).data.id,
      teacher: sharedTeacher
    }))
  })

  const sharedStudent = await addUser(database, {
    role: 'student',
    displayName: '学生并发冲突'
  })
  const firstTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '并发导师甲'
  })
  const secondTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '并发导师乙'
  })
  await addTeacherProfile(database, firstTeacher.id)
  await addTeacherProfile(database, secondTeacher.id)
  const firstCourse = await addCourse(database, firstTeacher.id)
  const secondCourse = await addCourse(database, secondTeacher.id)
  const studentStart = futureIso(2_700)
  const studentRequests = await Promise.all([
    requestAppointment(app, sharedStudent, firstTeacher, firstCourse, {
      scheduledStart: studentStart,
      durationMinutes: 60,
      topic: '学生并发冲突 1'
    }),
    requestAppointment(app, sharedStudent, secondTeacher, secondCourse, {
      scheduledStart: new Date(
        Date.parse(studentStart) + 15 * 60_000
      ).toISOString(),
      durationMinutes: 60,
      topic: '学生并发冲突 2'
    })
  ])
  await assertSingleAcceptance({
    participant: 'student',
    requests: [
      {
        appointmentId: readBody(studentRequests[0]).data.id,
        teacher: firstTeacher
      },
      {
        appointmentId: readBody(studentRequests[1]).data.id,
        teacher: secondTeacher
      }
    ]
  })
})
test('a participant completes a classroom atomically while outsiders are rejected', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '结课学生'
  })
  const outsider = await addUser(database, {
    role: 'student',
    displayName: '无关结课用户'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '结课教师'
  })
  await addTeacherProfile(database, teacher.id)
  const courseId = await addCourse(database, teacher.id)
  const created = await requestAppointment(app, student, teacher, courseId)
  const appointmentId = readBody(created).data.id
  const accepted = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${appointmentId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'accept' }
  })
  const classroomId = readBody(accepted).data.classroom.id

  const forbidden = await app.inject({
    method: 'POST',
    url: `/api/v1/classrooms/${classroomId}/complete`,
    headers: bearer(outsider.token)
  })
  assert.equal(forbidden.statusCode, 403)

  const beforeOpening = await app.inject({
    method: 'POST',
    url: `/api/v1/classrooms/${classroomId}/complete`,
    headers: bearer(student.token)
  })
  assert.equal(beforeOpening.statusCode, 409)

  const openedAt = new Date().toISOString()
  await database
    .prepare(
      `UPDATE classrooms
       SET status = 'open', opened_at = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(openedAt, openedAt, classroomId)

  const completed = await app.inject({
    method: 'POST',
    url: `/api/v1/classrooms/${classroomId}/complete`,
    headers: bearer(student.token)
  })
  assert.equal(completed.statusCode, 200)
  assert.equal(readBody(completed).data.status, 'completed')
  assert.equal(readBody(completed).data.classroom.status, 'closed')

  const persisted = await database
    .prepare(
      `SELECT
        a.status AS appointment_status,
        classroom.status AS classroom_status,
        classroom.opened_at,
        classroom.closed_at
       FROM appointments AS a
       INNER JOIN classrooms AS classroom ON classroom.appointment_id = a.id
       WHERE a.id = ?`
    )
    .get(appointmentId)
  assert.equal(persisted.appointment_status, 'completed')
  assert.equal(persisted.classroom_status, 'closed')
  assert.ok(Date.parse(persisted.opened_at) <= Date.parse(persisted.closed_at))
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM notifications
         WHERE resource_id = ? AND user_id = ? AND type = 'appointment.completed'`
        )
        .get(appointmentId, teacher.id)
    ).count,
    1
  )
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM audit_logs
         WHERE entity_id = ? AND action = 'appointment.completed'`
        )
        .get(appointmentId)
    ).count,
    1
  )

  const repeated = await app.inject({
    method: 'POST',
    url: `/api/v1/classrooms/${classroomId}/complete`,
    headers: bearer(teacher.token)
  })
  assert.equal(repeated.statusCode, 409)
  assert.equal(readBody(repeated).data.appointmentStatus, 'completed')
})

test('appointment ownership prevents response, listing and classroom access leaks', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '学习者丁'
  })
  const outsiderStudent = await addUser(database, {
    role: 'student',
    displayName: '无关学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '教师丁'
  })
  const outsiderTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '无关教师'
  })
  await addTeacherProfile(database, teacher.id)
  await addTeacherProfile(database, outsiderTeacher.id)
  const courseId = await addCourse(database, teacher.id)
  const created = await requestAppointment(app, student, teacher, courseId)
  const appointmentId = readBody(created).data.id

  const forbiddenResponse = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${appointmentId}/respond`,
    headers: bearer(outsiderTeacher.token),
    payload: { action: 'accept' }
  })
  assert.equal(forbiddenResponse.statusCode, 403)

  const outsiderList = await app.inject({
    method: 'GET',
    url: '/api/v1/appointments',
    headers: bearer(outsiderStudent.token)
  })
  assert.equal(outsiderList.statusCode, 200)
  assert.equal(readBody(outsiderList).data.items.length, 0)

  const accepted = await app.inject({
    method: 'PATCH',
    url: `/api/v1/appointments/${appointmentId}/respond`,
    headers: bearer(teacher.token),
    payload: { action: 'accept' }
  })
  const classroomId = readBody(accepted).data.classroom.id
  const forbiddenJoin = await app.inject({
    method: 'GET',
    url: `/api/v1/classrooms/${classroomId}/join-info`,
    headers: bearer(outsiderStudent.token)
  })
  assert.equal(forbiddenJoin.statusCode, 403)

  const tooEarlyJoin = await app.inject({
    method: 'GET',
    url: `/api/v1/classrooms/${classroomId}/join-info`,
    headers: bearer(student.token)
  })
  assert.equal(tooEarlyJoin.statusCode, 409)
  assert.equal(readBody(tooEarlyJoin).data.reason, 'TOO_EARLY')

  const invalidRequest = await requestAppointment(
    app,
    student,
    teacher,
    courseId,
    { scheduledStart: new Date(Date.now() - 60_000).toISOString() }
  )
  assert.equal(invalidRequest.statusCode, 400)
})

test('non-UUID :id params return 400 and teacher search escapes wildcards case-insensitively', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '搜索测试学生'
  })
  const matchingTeacher = await addUser(database, {
    role: 'teacher',
    displayName: 'Alice Chen 100%_Expert'
  })
  const otherTeacher = await addUser(database, {
    role: 'teacher',
    displayName: 'Bob Lin'
  })
  await addTeacherProfile(database, matchingTeacher.id, {
    school: 'Business Chinese Academy',
    specialties: ['Business Chinese', 'HSK6']
  })
  await addTeacherProfile(database, otherTeacher.id, {
    school: 'Everyday Institute',
    specialties: ['Travel']
  })

  for (const [method, url, headers, payload] of [
    ['GET', '/api/v1/teachers/not-a-uuid', undefined, undefined],
    [
      'PATCH',
      '/api/v1/appointments/not-a-uuid/respond',
      bearer(matchingTeacher.token),
      { action: 'accept' }
    ],
    [
      'PATCH',
      '/api/v1/appointments/not-a-uuid/cancel',
      bearer(student.token),
      {}
    ],
    [
      'POST',
      '/api/v1/classrooms/not-a-uuid/complete',
      bearer(student.token),
      undefined
    ],
    [
      'GET',
      '/api/v1/classrooms/not-a-uuid/join-info',
      bearer(student.token),
      undefined
    ]
  ]) {
    const response = await app.inject({ method, url, headers, payload })
    assert.equal(response.statusCode, 400, `${method} ${url}`)
    assert.equal(readBody(response).msg, '请求参数不正确')
  }

  const caseInsensitive = await app.inject({
    method: 'GET',
    url: '/api/v1/teachers?search=business'
  })
  assert.equal(caseInsensitive.statusCode, 200)
  assert.deepEqual(
    readBody(caseInsensitive).data.items.map((item) => item.id),
    [matchingTeacher.id]
  )

  const wildcardLiteral = await app.inject({
    method: 'GET',
    url: `/api/v1/teachers?search=${encodeURIComponent('100%_')}`
  })
  assert.equal(wildcardLiteral.statusCode, 200)
  assert.deepEqual(
    readBody(wildcardLiteral).data.items.map((item) => item.id),
    [matchingTeacher.id]
  )

  const bareWildcard = await app.inject({
    method: 'GET',
    url: `/api/v1/teachers?search=${encodeURIComponent('___')}`
  })
  assert.equal(bareWildcard.statusCode, 200)
  assert.deepEqual(bareWildcard.json().data.items, [])

  const specialtyMatch = await app.inject({
    method: 'GET',
    url: '/api/v1/teachers?specialty=hsk6'
  })
  assert.equal(specialtyMatch.statusCode, 200)
  assert.deepEqual(
    readBody(specialtyMatch).data.items.map((item) => item.id),
    [matchingTeacher.id]
  )
})

test('GET /api/v1/teachers/:id/availability returns only upcoming accepted busy intervals without student PII', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '机密学生姓名'
  })
  const verifiedTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '公开时段教师'
  })
  const unverifiedTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '未认证教师'
  })
  await addTeacherProfile(database, verifiedTeacher.id)
  await database
    .prepare(
      `INSERT INTO teacher_profiles (user_id, verified_at) VALUES (?, NULL)`
    )
    .run(unverifiedTeacher.id)
  const courseId = await addCourse(database, verifiedTeacher.id)

  const invalidUuid = await app.inject({
    method: 'GET',
    url: '/api/v1/teachers/not-a-uuid/availability'
  })
  assert.equal(invalidUuid.statusCode, 400)

  const missingTeacher = await app.inject({
    method: 'GET',
    url: `/api/v1/teachers/${randomUUID()}/availability`
  })
  assert.equal(missingTeacher.statusCode, 404)

  const unverifiedResponse = await app.inject({
    method: 'GET',
    url: `/api/v1/teachers/${unverifiedTeacher.id}/availability`
  })
  assert.equal(unverifiedResponse.statusCode, 404)

  const upcomingStart = futureIso(240)
  const upcomingEnd = new Date(
    Date.parse(upcomingStart) + 60 * 60_000
  ).toISOString()

  // Past accepted (excluded)
  await insertAppointment(database, {
    studentId: student.id,
    teacherId: verifiedTeacher.id,
    courseId,
    scheduledStart: new Date(Date.now() - 120 * 60_000).toISOString(),
    durationMinutes: 30,
    topic: '已结束过去课程',
    status: 'accepted'
  })
  // Upcoming pending, rejected, cancelled, completed (excluded)
  for (const [offset, status] of [
    [120, 'pending'],
    [160, 'rejected'],
    [200, 'cancelled'],
    [360, 'completed']
  ]) {
    await insertAppointment(database, {
      studentId: student.id,
      teacherId: verifiedTeacher.id,
      courseId,
      scheduledStart: futureIso(offset),
      durationMinutes: 30,
      topic: `非已确认状态-${status}`,
      status
    })
  }
  // Upcoming accepted (included)
  await insertAppointment(database, {
    studentId: student.id,
    teacherId: verifiedTeacher.id,
    courseId,
    scheduledStart: upcomingStart,
    durationMinutes: 60,
    topic: '机密预约主题',
    status: 'accepted'
  })

  const availability = await app.inject({
    method: 'GET',
    url: `/api/v1/teachers/${verifiedTeacher.id}/availability`
  })
  assert.equal(availability.statusCode, 200)
  const data = readBody(availability).data
  assert.equal(data.teacherId, verifiedTeacher.id)
  assert.equal(data.busySlots.length, 1)
  assert.deepEqual(Object.keys(data.busySlots[0]).sort(), ['end', 'start'])
  assert.equal(Date.parse(data.busySlots[0].start), Date.parse(upcomingStart))
  assert.equal(Date.parse(data.busySlots[0].end), Date.parse(upcomingEnd))
  assert.doesNotMatch(
    availability.body,
    /机密学生姓名|机密预约主题|studentId|appointmentId/i
  )
})
