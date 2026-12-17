import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'

import cookie from '@fastify/cookie'
import Fastify from 'fastify'

import { createTestDatabase } from './support/database.js'
import { hashPassword } from '../lib/password.js'
import { createSession } from '../lib/session.js'
import authPlugin from '../plugins/auth.js'
import dialogueRoutes from '../routes/dialogues.js'
import { createDialogueProvider } from '../services/dialogue-provider.js'

function authorization(token) {
  return { authorization: `Bearer ${token}` }
}

async function createTestApp(t) {
  const db = await createTestDatabase()
  const app = Fastify({ logger: false })
  app.decorate('db', db)
  app.decorate('config', { aiApiUrl: '', aiApiKey: '' })

  await app.register(cookie)
  await authPlugin(app, {
    db,
    allowBearer: true,
    secureCookies: false,
    sessionTtlSeconds: 3600
  })
  await app.register(dialogueRoutes)

  const now = new Date().toISOString()
  const passwordHash = await hashPassword('DialogueTest123!')
  const users = {}
  for (const [name, role] of [
    ['student', 'student'],
    ['other', 'student'],
    ['teacher', 'teacher']
  ]) {
    const id = randomUUID()
    await db
      .prepare(
        `INSERT INTO users (
        id, email, password_hash, role, display_name, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`
      )
      .run(id, `${name}@dialogue.test`, passwordHash, role, name, now, now)
    users[name] = {
      id,
      token: (await createSession(db, id, { ttlSeconds: 3600 })).token
    }
  }

  await app.ready()
  t.after(async () => {
    await app.close()
    await db.close()
  })
  return { app, db, users }
}

test('student can generate, continue and revisit a persistent local dialogue', async (t) => {
  const { app, db, users } = await createTestApp(t)
  const headers = authorization(users.student.token)

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/dialogues',
    headers,
    payload: { keywords: ['点餐', '餐厅', '价格'] }
  })
  assert.equal(created.statusCode, 201)
  assert.equal(created.json().data.provider, 'local')
  assert.deepEqual(created.json().data.keywords, ['点餐', '餐厅', '价格'])
  assert.equal(created.json().data.turns.length, 2)
  const dialogueId = created.json().data.id

  const continued = await app.inject({
    method: 'POST',
    url: `/api/v1/dialogues/${dialogueId}/messages`,
    headers,
    payload: { message: '我想在餐厅练习点餐。' }
  })
  assert.equal(continued.statusCode, 200)
  assert.equal(continued.json().data.provider, 'local')
  assert.equal(continued.json().data.turns.length, 2)
  assert.equal(continued.json().data.turns[0].speaker, 'student')
  assert.equal(continued.json().data.turns[1].speaker, 'tutor')
  assert.match(continued.json().data.turns[1].content, /点餐/)

  const turn1Coaching = continued.json().data.coaching
  assert.ok(turn1Coaching)
  assert.equal(typeof turn1Coaching.pinyin, 'string')
  assert.ok(turn1Coaching.pinyin.length > 0)
  assert.ok(Array.isArray(turn1Coaching.tips) && turn1Coaching.tips.length > 0)
  assert.ok(
    Array.isArray(turn1Coaching.suggestedReplies) &&
      turn1Coaching.suggestedReplies.length > 0
  )
  assert.deepEqual(turn1Coaching.matchedKeywords, ['点餐', '餐厅'])
  assert.equal(turn1Coaching.turnNumber, 1)
  assert.deepEqual(continued.json().data.turns[1].coaching, turn1Coaching)

  const secondTurn = await app.inject({
    method: 'POST',
    url: `/api/v1/dialogues/${dialogueId}/messages`,
    headers,
    payload: { message: '请问这道菜的价格是多少？' }
  })
  assert.equal(secondTurn.statusCode, 200)
  const turn2Coaching = secondTurn.json().data.coaching
  assert.equal(turn2Coaching.turnNumber, 2)
  assert.deepEqual(turn2Coaching.matchedKeywords, ['价格'])
  assert.deepEqual(turn2Coaching.coveredKeywords, ['点餐', '餐厅', '价格'])
  assert.deepEqual(turn2Coaching.remainingKeywords, [])

  const detail = await app.inject({
    method: 'GET',
    url: `/api/v1/dialogues/${dialogueId}`,
    headers
  })
  assert.equal(detail.statusCode, 200)
  assert.equal(detail.json().data.turns.length, 6)
  assert.deepEqual(
    detail.json().data.turns.map((turn) => turn.position),
    [1, 2, 3, 4, 5, 6]
  )

  const list = await app.inject({
    method: 'GET',
    url: '/api/v1/dialogues',
    headers
  })
  assert.equal(list.statusCode, 200)
  assert.equal(list.json().data.items.length, 1)
  assert.equal(list.json().data.items[0].turnCount, 6)
  assert.equal(
    (
      await db
        .prepare(
          'SELECT COUNT(*) AS count FROM dialogue_turns WHERE session_id = ?'
        )
        .get(dialogueId)
    ).count,
    6
  )
})

test('dialogue ownership and student role are enforced without leaking existence', async (t) => {
  const { app, users } = await createTestApp(t)
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/dialogues',
    headers: authorization(users.student.token),
    payload: { title: '机场练习', keywords: ['机场', '行李'] }
  })
  const dialogueId = created.json().data.id

  for (const request of [
    {
      method: 'GET',
      url: `/api/v1/dialogues/${dialogueId}`,
      headers: authorization(users.other.token)
    },
    {
      method: 'POST',
      url: `/api/v1/dialogues/${dialogueId}/messages`,
      headers: authorization(users.other.token),
      payload: { message: '尝试越权写入' }
    }
  ]) {
    const response = await app.inject(request)
    assert.equal(response.statusCode, 404)
  }

  const teacher = await app.inject({
    method: 'GET',
    url: '/api/v1/dialogues',
    headers: authorization(users.teacher.token)
  })
  assert.equal(teacher.statusCode, 403)

  const otherDelete = await app.inject({
    method: 'DELETE',
    url: `/api/v1/dialogues/${dialogueId}`,
    headers: authorization(users.other.token)
  })
  assert.equal(otherDelete.statusCode, 403)

  const missingDelete = await app.inject({
    method: 'DELETE',
    url: `/api/v1/dialogues/${randomUUID()}`,
    headers: authorization(users.student.token)
  })
  assert.equal(missingDelete.statusCode, 404)

  const ownerDelete = await app.inject({
    method: 'DELETE',
    url: `/api/v1/dialogues/${dialogueId}`,
    headers: authorization(users.student.token)
  })
  assert.equal(ownerDelete.statusCode, 200)
  assert.equal(ownerDelete.json().data.deletedId, dialogueId)

  const afterDelete = await app.inject({
    method: 'GET',
    url: `/api/v1/dialogues/${dialogueId}`,
    headers: authorization(users.student.token)
  })
  assert.equal(afterDelete.statusCode, 404)
})

test('concurrent dialogue messages serialize cleanly without position collisions', async (t) => {
  const { app, users } = await createTestApp(t)
  const headers = authorization(users.student.token)

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/dialogues',
    headers,
    payload: { keywords: ['茶', '点餐'] }
  })
  assert.equal(created.statusCode, 201)
  const dialogueId = created.json().data.id

  const [first, second] = await Promise.all([
    app.inject({
      method: 'POST',
      url: `/api/v1/dialogues/${dialogueId}/messages`,
      headers,
      payload: { message: '我想喝茶。' }
    }),
    app.inject({
      method: 'POST',
      url: `/api/v1/dialogues/${dialogueId}/messages`,
      headers,
      payload: { message: '请问怎么点餐？' }
    })
  ])

  assert.equal(first.statusCode, 200)
  assert.equal(second.statusCode, 200)

  const detail = await app.inject({
    method: 'GET',
    url: `/api/v1/dialogues/${dialogueId}`,
    headers
  })
  assert.equal(detail.statusCode, 200)
  assert.deepEqual(
    detail.json().data.turns.map((turn) => turn.position),
    [1, 2, 3, 4, 5, 6]
  )
})

test('dialogue provider coaching omits next-word hint when all keywords are mastered and handles empty keywords safely', async () => {
  const provider = createDialogueProvider()

  const mastered = await provider.reply({
    keywords: ['点餐', '餐厅'],
    history: [{ speaker: 'student', content: '我想在餐厅练习点餐。' }],
    message: '请问现在可以点餐吗？'
  })
  assert.equal(mastered.provider, 'local')
  assert.deepEqual(mastered.coaching.remainingKeywords, [])
  assert.doesNotMatch(mastered.coaching.pinyin, /下一词/)

  const emptyKeywords = await provider.reply({
    keywords: [],
    history: [],
    message: '你好，请问附近有地铁站吗？'
  })
  assert.equal(emptyKeywords.provider, 'local')
  assert.doesNotMatch(JSON.stringify(emptyKeywords), /undefined/i)
})
