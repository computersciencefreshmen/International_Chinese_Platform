import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'

import cookie from '@fastify/cookie'
import websocket from '@fastify/websocket'
import Fastify from 'fastify'

import { createTestDatabase } from './support/database.js'
import { createSession } from '../lib/session.js'
import authPlugin from '../plugins/auth.js'
import appointmentRoutes from '../routes/appointments.js'
import realtimeRoutes from '../routes/realtime.js'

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
  return {
    id,
    role,
    displayName,
    sessionId: session.id,
    token: session.token
  }
}

async function addClassroom(database, studentId, teacherId, overrides = {}) {
  const appointmentId = randomUUID()
  const classroomId = randomUUID()
  const now = Date.now()
  const scheduledStart = new Date(
    now + (overrides.startOffsetMinutes ?? 1) * 60_000
  )
  const scheduledEnd = new Date(
    scheduledStart.getTime() + (overrides.durationMinutes ?? 60) * 60_000
  )

  await database
    .prepare(
      `INSERT INTO appointments (
        id, student_id, teacher_id, scheduled_start, scheduled_end,
        topic, status
      ) VALUES (?, ?, ?, ?, ?, ?, 'accepted')`
    )
    .run(
      appointmentId,
      studentId,
      teacherId,
      scheduledStart.toISOString(),
      scheduledEnd.toISOString(),
      '实时课堂测试'
    )

  await database
    .prepare(
      `INSERT INTO classrooms (id, appointment_id, room_code, status)
       VALUES (?, ?, ?, 'scheduled')`
    )
    .run(classroomId, appointmentId, randomUUID())

  return classroomId
}

const socketQueues = new WeakMap()

function ensureSocketQueue(socket) {
  let queue = socketQueues.get(socket)
  if (queue) return queue

  queue = { buffer: [], waiters: [] }
  socket.on('message', (raw) => {
    let event
    try {
      event = JSON.parse(raw.toString())
    } catch {
      return
    }

    const waiterIndex = queue.waiters.findIndex((waiter) =>
      waiter.predicate(event)
    )
    if (waiterIndex !== -1) {
      const [waiter] = queue.waiters.splice(waiterIndex, 1)
      waiter.resolve(event)
      return
    }

    queue.buffer.push(event)
  })
  socketQueues.set(socket, queue)
  return queue
}

function waitForEvent(socket, predicate, timeoutMs = 1500) {
  const queue = ensureSocketQueue(socket)
  const bufferedIndex = queue.buffer.findIndex(predicate)
  if (bufferedIndex !== -1) {
    const [matched] = queue.buffer.splice(bufferedIndex, 1)
    return Promise.resolve(matched)
  }

  return new Promise((resolve, reject) => {
    const waiter = {
      predicate,
      resolve(event) {
        clearTimeout(timer)
        resolve(event)
      }
    }

    const timer = setTimeout(() => {
      const index = queue.waiters.indexOf(waiter)
      if (index !== -1) queue.waiters.splice(index, 1)
      reject(new Error('Timed out waiting for WebSocket event'))
    }, timeoutMs)

    queue.waiters.push(waiter)
  })
}

function expectNoEvent(socket, predicate, timeoutMs = 200) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', onMessage)
      resolve()
    }, timeoutMs)

    function onMessage(raw) {
      let event
      try {
        event = JSON.parse(raw.toString())
      } catch {
        return
      }

      if (!predicate(event)) return
      clearTimeout(timer)
      socket.off('message', onMessage)
      reject(new Error(`Unexpected WebSocket event: ${event.type}`))
    }

    socket.on('message', onMessage)
  })
}

async function createTestApp(t, configOverrides = {}) {
  const database = await createTestDatabase()
  const app = Fastify({ logger: false })
  const sockets = new Set()
  app.decorate('db', database)
  app.decorate('config', {
    publicWebsocketOrigin: 'wss://api.example.test',
    ...configOverrides
  })

  await app.register(cookie)
  await app.register(websocket)
  await authPlugin(app, {
    db: database,
    secureCookies: false,
    sessionTtlSeconds: 3600
  })
  await app.register(realtimeRoutes)
  if (configOverrides.includeAppointments) {
    await app.register(appointmentRoutes)
  }
  await app.ready()

  t.after(async () => {
    for (const socket of sockets) socket.terminate()
    await app.close()
    await database.close()
  })

  return {
    app,
    database,
    async connect(path, options) {
      const socket = await app.injectWS(path, options, {
        onInit: ensureSocketQueue
      })
      sockets.add(socket)
      ensureSocketQueue(socket)
      return socket
    }
  }
}

async function issueTicket(app, classroomId, user) {
  const response = await app.inject({
    method: 'POST',
    url: `/api/v1/classrooms/${classroomId}/ticket`,
    headers: bearer(user.token)
  })
  return { response, body: readBody(response) }
}

test('only classroom participants can issue tickets or read history', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '课堂学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '课堂教师'
  })
  const outsider = await addUser(database, {
    role: 'student',
    displayName: '无关学生'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id)

  const ticket = await issueTicket(app, classroomId, outsider)
  assert.equal(ticket.response.statusCode, 403)

  const history = await app.inject({
    method: 'GET',
    url: `/api/v1/classrooms/${classroomId}/messages`,
    headers: bearer(outsider.token)
  })
  assert.equal(history.statusCode, 403)

  const participantHistory = await app.inject({
    method: 'GET',
    url: `/api/v1/classrooms/${classroomId}/messages`,
    headers: bearer(student.token)
  })
  assert.equal(participantHistory.statusCode, 200)
  assert.deepEqual(readBody(participantHistory).data.items, [])
})

test('participants cannot issue a ticket before the 30 minute join window', async (t) => {
  const { app, database } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '远期课堂学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '远期课堂教师'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id, {
    startOffsetMinutes: 120
  })

  const issued = await issueTicket(app, classroomId, student)
  assert.equal(issued.response.statusCode, 409)
  assert.equal(issued.body.data.reason, 'TOO_EARLY')
  assert.ok(Date.parse(issued.body.data.opensAt) > Date.now())
  assert.ok(
    Date.parse(issued.body.data.closesAt) > Date.parse(issued.body.data.opensAt)
  )
})

test('a short-lived WebSocket ticket is consumed exactly once', async (t) => {
  const { app, database, connect } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '一次性票据学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '一次性票据教师'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id)
  const issued = await issueTicket(app, classroomId, student)

  assert.equal(issued.response.statusCode, 201)
  assert.match(issued.body.data.ticket, /^[A-Za-z0-9_-]{40,}$/)
  assert.ok(Date.parse(issued.body.data.expiresAt) > Date.now())

  const path = `/ws/classroom?ticket=${encodeURIComponent(
    issued.body.data.ticket
  )}`
  assert.equal(issued.body.data.websocketUrl, `wss://api.example.test${path}`)
  const socket = await connect(path)
  assert.equal(socket.readyState, 1)

  await assert.rejects(app.injectWS(path), /Unexpected server response: 401/)

  await database
    .prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?')
    .run(new Date().toISOString(), student.sessionId)
  const closed = once(socket, 'close')
  socket.send(JSON.stringify({ type: 'ping', nonce: 'revoked-session' }))
  const [closeCode] = await closed
  assert.equal(closeCode, 1008)
})

test('two participants exchange a deduplicated message that remains in history', async (t) => {
  const { app, database, connect } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '消息学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '消息教师'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id)
  const teacherTicket = await issueTicket(app, classroomId, teacher)
  const studentTicket = await issueTicket(app, classroomId, student)

  const teacherSocket = await connect(teacherTicket.body.data.websocketPath)
  const joined = waitForEvent(
    teacherSocket,
    (event) => event.type === 'presence.joined' && event.user.id === student.id
  )
  const studentSocket = await connect(studentTicket.body.data.websocketPath)
  assert.equal((await joined).classroomId, classroomId)

  const clientMessageId = randomUUID()
  const received = waitForEvent(
    teacherSocket,
    (event) =>
      event.type === 'chat.message' &&
      event.message.clientMessageId === clientMessageId
  )
  studentSocket.send(
    JSON.stringify({
      type: 'chat.message',
      clientMessageId,
      content: '老师好，我们开始练习吧。'
    })
  )

  const messageEvent = await received
  assert.equal(messageEvent.classroomId, classroomId)
  assert.equal(messageEvent.message.sender.id, student.id)
  assert.equal(messageEvent.message.content, '老师好，我们开始练习吧。')
  assert.equal(messageEvent.duplicate, false)

  const duplicate = waitForEvent(
    studentSocket,
    (event) =>
      event.type === 'chat.message' &&
      event.message.clientMessageId === clientMessageId &&
      event.duplicate === true
  )
  studentSocket.send(
    JSON.stringify({
      type: 'chat.message',
      clientMessageId,
      content: '客户端重试不会重复写入。'
    })
  )
  assert.equal((await duplicate).message.id, messageEvent.message.id)

  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM chat_messages
         WHERE classroom_id = ? AND client_message_id = ?`
        )
        .get(classroomId, clientMessageId)
    ).count,
    1
  )

  const history = await app.inject({
    method: 'GET',
    url: `/api/v1/classrooms/${classroomId}/messages`,
    headers: bearer(teacher.token)
  })
  assert.equal(history.statusCode, 200)
  assert.equal(readBody(history).data.items.length, 1)
  assert.equal(
    readBody(history).data.items[0].content,
    '老师好，我们开始练习吧。'
  )
})

test('chat broadcasts and RTC signalling never cross classroom boundaries', async (t) => {
  const { app, database, connect } = await createTestApp(t)
  const firstStudent = await addUser(database, {
    role: 'student',
    displayName: '第一课堂学生'
  })
  const firstTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '第一课堂教师'
  })
  const secondStudent = await addUser(database, {
    role: 'student',
    displayName: '第二课堂学生'
  })
  const secondTeacher = await addUser(database, {
    role: 'teacher',
    displayName: '第二课堂教师'
  })
  const firstClassroomId = await addClassroom(
    database,
    firstStudent.id,
    firstTeacher.id
  )
  const secondClassroomId = await addClassroom(
    database,
    secondStudent.id,
    secondTeacher.id
  )

  const firstTicket = await issueTicket(app, firstClassroomId, firstStudent)
  const secondTicket = await issueTicket(app, secondClassroomId, secondTeacher)
  const firstSocket = await connect(firstTicket.body.data.websocketPath)
  const secondSocket = await connect(secondTicket.body.data.websocketPath)

  const noRtcLeak = expectNoEvent(
    secondSocket,
    (event) => event.type === 'rtc.offer'
  )
  const rejectedRtc = waitForEvent(
    firstSocket,
    (event) => event.type === 'error' && event.code === 'INVALID_RTC_TARGET'
  )
  firstSocket.send(
    JSON.stringify({
      type: 'rtc.offer',
      targetUserId: secondTeacher.id,
      description: { type: 'offer', sdp: 'v=0' }
    })
  )
  assert.equal((await rejectedRtc).code, 'INVALID_RTC_TARGET')
  await noRtcLeak

  const clientMessageId = randomUUID()
  const noChatLeak = expectNoEvent(
    secondSocket,
    (event) => event.type === 'chat.message'
  )
  firstSocket.send(
    JSON.stringify({
      type: 'chat.message',
      clientMessageId,
      content: '只属于第一课堂的内容'
    })
  )
  await noChatLeak

  assert.equal(
    (
      await database
        .prepare(
          'SELECT COUNT(*) AS count FROM chat_messages WHERE classroom_id = ?'
        )
        .get(secondClassroomId)
    ).count,
    0
  )
  assert.equal(
    (
      await database
        .prepare(
          `SELECT COUNT(*) AS count FROM chat_messages
         WHERE classroom_id = ? AND client_message_id = ?`
        )
        .get(firstClassroomId, clientMessageId)
    ).count,
    1
  )
})

test('WS /ws/classroom rejects untrusted Origin before consuming ticket and allows trusted or omitted Origin', async (t) => {
  const { app, database, connect } = await createTestApp(t, {
    appOrigins: ['https://app.example.test']
  })
  const student = await addUser(database, {
    role: 'student',
    displayName: '来源校验学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '来源校验教师'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id)

  const issued = await issueTicket(app, classroomId, student)
  assert.equal(issued.response.statusCode, 201)
  const path = issued.body.data.websocketPath

  await assert.rejects(
    app.injectWS(path, { headers: { origin: 'https://evil.example' } }),
    /Unexpected server response: 403/
  )

  // The ticket must remain unconsumed after the 403 Origin rejection.
  const trustedSocket = await connect(path, {
    headers: { origin: 'https://app.example.test' }
  })
  assert.equal(trustedSocket.readyState, 1)

  const secondTicket = await issueTicket(app, classroomId, teacher)
  assert.equal(secondTicket.response.statusCode, 201)
  const omittedOriginSocket = await connect(
    secondTicket.body.data.websocketPath
  )
  assert.equal(omittedOriginSocket.readyState, 1)
})

test('WS chat handles PostgreSQL 23505 unique conflict deduplication cleanly', async (t) => {
  const { app, database, connect } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '去重学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '去重教师'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id)
  const studentTicket = await issueTicket(app, classroomId, student)
  const socket = await connect(studentTicket.body.data.websocketPath)

  const clientMessageId = randomUUID()
  const firstAck = waitForEvent(
    socket,
    (event) =>
      event.type === 'chat.message' &&
      event.message?.clientMessageId === clientMessageId
  )
  socket.send(
    JSON.stringify({
      type: 'chat.message',
      clientMessageId,
      content: '第一条去重消息'
    })
  )
  const firstEvent = await firstAck
  assert.equal(firstEvent.duplicate, false)

  const originalPrepare = database.prepare.bind(database)
  let skipExistingCheck = true
  let injectUniqueConflict = true
  let saw23505Branch = false

  database.prepare = (sql) => {
    if (
      skipExistingCheck &&
      sql.includes(
        'WHERE message.sender_id = ? AND message.client_message_id = ?'
      )
    ) {
      skipExistingCheck = false
      return {
        async get() {
          return null
        }
      }
    }
    if (injectUniqueConflict && sql.includes('INSERT INTO chat_messages')) {
      injectUniqueConflict = false
      saw23505Branch = true
      return {
        async run() {
          throw Object.assign(
            new Error('duplicate key value violates unique constraint'),
            { code: '23505' }
          )
        }
      }
    }
    return originalPrepare(sql)
  }

  try {
    const noPersistenceError = expectNoEvent(
      socket,
      (event) =>
        event.type === 'error' && event.code === 'MESSAGE_PERSISTENCE_FAILED'
    )
    const duplicateAck = waitForEvent(
      socket,
      (event) =>
        event.type === 'chat.message' &&
        event.message?.clientMessageId === clientMessageId &&
        event.duplicate === true
    )
    socket.send(
      JSON.stringify({
        type: 'chat.message',
        clientMessageId,
        content: '第一条去重消息'
      })
    )
    const duplicateEvent = await duplicateAck
    await noPersistenceError
    assert.equal(saw23505Branch, true)
    assert.equal(duplicateEvent.message.id, firstEvent.message.id)
    assert.equal(duplicateEvent.duplicate, true)
  } finally {
    database.prepare = originalPrepare
  }
})

test('raisedHands and sharedNote sync via note.update and presence.snapshot on late join', async (t) => {
  const { app, database, connect } = await createTestApp(t)
  const student = await addUser(database, {
    role: 'student',
    displayName: '笔记学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '笔记教师'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id)

  const studentTicket1 = await issueTicket(app, classroomId, student)
  const studentSocket = await connect(studentTicket1.body.data.websocketPath)

  const oversizedError = waitForEvent(
    studentSocket,
    (event) => event.type === 'error' && event.code === 'INVALID_NOTE_UPDATE'
  )
  studentSocket.send(
    JSON.stringify({ type: 'note.update', content: '字'.repeat(4001) })
  )
  assert.equal((await oversizedError).code, 'INVALID_NOTE_UPDATE')

  const handRaisedAck = waitForEvent(
    studentSocket,
    (event) => event.type === 'hand.raise' && event.raised === true
  )
  studentSocket.send(JSON.stringify({ type: 'hand.raise', raised: true }))
  const handEvent = await handRaisedAck
  assert.deepEqual(handEvent.raisedHands, [student.id])

  const noteAck = waitForEvent(
    studentSocket,
    (event) => event.type === 'note.update'
  )
  studentSocket.send(
    JSON.stringify({
      type: 'note.update',
      content: '生词：点餐 (diǎn cān)\n句型：请给我一杯茶。'
    })
  )
  const noteEvent = await noteAck
  assert.equal(noteEvent.updatedBy, student.id)
  assert.ok(noteEvent.updatedAt)
  assert.equal(noteEvent.content, '生词：点餐 (diǎn cān)\n句型：请给我一杯茶。')

  // Teacher joins late and receives raisedHands + sharedNote in presence.snapshot
  const teacherTicket = await issueTicket(app, classroomId, teacher)
  const teacherSocket = await connect(teacherTicket.body.data.websocketPath)
  const teacherSnapshot = await waitForEvent(
    teacherSocket,
    (event) => event.type === 'presence.snapshot'
  )
  assert.deepEqual(teacherSnapshot.raisedHands, [student.id])
  assert.equal(
    teacherSnapshot.sharedNote.content,
    '生词：点餐 (diǎn cān)\n句型：请给我一杯茶。'
  )
  assert.equal(teacherSnapshot.sharedNote.updatedBy, student.id)
  assert.ok(teacherSnapshot.sharedNote.updatedAt)

  // Student receives teacher's live note.update broadcast
  const teacherNoteOnStudent = waitForEvent(
    studentSocket,
    (event) => event.type === 'note.update' && event.updatedBy === teacher.id
  )
  teacherSocket.send(
    JSON.stringify({
      type: 'note.update',
      content: '补充：因为……所以……'
    })
  )
  assert.equal((await teacherNoteOnStudent).content, '补充：因为……所以……')

  // Student disconnects: raisedHand clears before student reconnects
  const studentLeft = waitForEvent(
    teacherSocket,
    (event) => event.type === 'presence.left' && event.user.id === student.id
  )
  studentSocket.terminate()
  await studentLeft

  const studentTicket2 = await issueTicket(app, classroomId, student)
  const reconnectedSocket = await connect(
    studentTicket2.body.data.websocketPath
  )
  const reconnectedSnapshot = await waitForEvent(
    reconnectedSocket,
    (event) => event.type === 'presence.snapshot'
  )
  assert.deepEqual(reconnectedSnapshot.raisedHands, [])
  assert.equal(reconnectedSnapshot.sharedNote.content, '补充：因为……所以……')
  assert.equal(reconnectedSnapshot.sharedNote.updatedBy, teacher.id)
})

test('completing a classroom via REST propagates classroom.closed to active WebSocket participants', async (t) => {
  const { app, database, connect } = await createTestApp(t, {
    includeAppointments: true
  })
  const student = await addUser(database, {
    role: 'student',
    displayName: '结课同步学生'
  })
  const teacher = await addUser(database, {
    role: 'teacher',
    displayName: '结课同步教师'
  })
  const classroomId = await addClassroom(database, student.id, teacher.id)

  const studentTicket = await issueTicket(app, classroomId, student)
  const teacherTicket = await issueTicket(app, classroomId, teacher)
  const studentSocket = await connect(studentTicket.body.data.websocketPath)
  const teacherSocket = await connect(teacherTicket.body.data.websocketPath)

  await waitForEvent(
    studentSocket,
    (event) => event.type === 'presence.snapshot'
  )
  await waitForEvent(
    teacherSocket,
    (event) => event.type === 'presence.snapshot'
  )

  const studentClosedEvent = waitForEvent(
    studentSocket,
    (event) => event.type === 'classroom.closed'
  )
  const teacherClosedEvent = waitForEvent(
    teacherSocket,
    (event) => event.type === 'classroom.closed'
  )
  const studentSocketClosed = once(studentSocket, 'close')
  const teacherSocketClosed = once(teacherSocket, 'close')

  const completed = await app.inject({
    method: 'POST',
    url: `/api/v1/classrooms/${classroomId}/complete`,
    headers: bearer(student.token)
  })
  assert.equal(completed.statusCode, 200)
  assert.equal(readBody(completed).data.status, 'completed')

  const [sEvt, tEvt] = await Promise.all([
    studentClosedEvent,
    teacherClosedEvent
  ])
  assert.equal(sEvt.classroomId, classroomId)
  assert.equal(sEvt.reason, 'completed')
  assert.equal(tEvt.classroomId, classroomId)
  assert.equal(tEvt.reason, 'completed')

  const [[sCode], [tCode]] = await Promise.all([
    studentSocketClosed,
    teacherSocketClosed
  ])
  assert.equal(sCode, 1000)
  assert.equal(tCode, 1000)
})
