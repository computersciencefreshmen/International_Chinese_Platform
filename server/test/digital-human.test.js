import assert from 'node:assert/strict'
import test from 'node:test'

import { buildApp } from '../app.js'
import {
  DIGITAL_HUMAN_SCENARIOS,
  respondAsDigitalHuman
} from '../services/digital-human-engine.js'

test('GET /api/v1/digital-human/scenarios exposes all 6 scenarios and personas without auth', async (t) => {
  const app = await buildApp({
    database: null,
    objectStorage: null,
    config: { logger: false }
  })
  t.after(async () => app.close())

  const res = await app.inject({
    method: 'GET',
    url: '/api/v1/digital-human/scenarios'
  })

  assert.equal(res.statusCode, 200)
  const body = res.json()
  assert.equal(body.code, 0)
  assert.equal(body.data.scenarios.length, 6)
  assert.ok(body.data.personas.length >= 3)
  assert.deepEqual(
    body.data.scenarios.map((s) => s.id),
    [
      'daily-cafe',
      'city-metro',
      'business-briefing',
      'hsk-speaking',
      'culture-tea',
      'course-concierge'
    ]
  )
})

test('POST /api/v1/digital-human/respond produces rich bilingual coaching, visemes, and recommendations across all scenarios', async (t) => {
  const app = await buildApp({
    database: null,
    objectStorage: null,
    config: { logger: false, aiApiUrl: '', aiApiKey: '' }
  })
  t.after(async () => app.close())

  const promptsByScenario = {
    'daily-cafe': '你好，请问这里有乌龙茶吗？',
    'city-metro': '请问去国贸站怎么换乘二号线？',
    'business-briefing': '如果采购量达到两千套，报价可以优惠多少？',
    'hsk-speaking': '我觉得每天跟读十分钟，声调会自然很多。',
    'culture-tea': '别人帮我倒茶时，用手指轻敲桌面是什么意思？',
    'course-concierge': '我目前 HSK 3 水平，想准备商务会议和 BCT 谈判。'
  }

  for (const scenario of DIGITAL_HUMAN_SCENARIOS) {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/digital-human/respond',
      payload: {
        scenarioId: scenario.id,
        message: promptsByScenario[scenario.id],
        locale: 'en',
        history: [{ speaker: 'student', content: '你好' }],
        learnerLevel: 'HSK3'
      }
    })

    assert.equal(res.statusCode, 200, scenario.id)
    const { data } = res.json()
    assert.equal(data.provider, 'local')
    assert.equal(data.scenarioId, scenario.id)
    assert.ok(data.reply.hanzi.length > 0)
    assert.ok(data.reply.pinyin.length > 0)
    assert.ok(data.reply.english.length > 0)
    assert.ok(Array.isArray(data.reply.toneMarkers))
    assert.ok(
      Array.isArray(data.avatarState.visemeSequence) &&
        data.avatarState.visemeSequence.length >= 4
    )
    assert.ok(data.coaching.grammarNote.zh && data.coaching.grammarNote.en)
    assert.ok(
      data.coaching.pronunciationTip.zh && data.coaching.pronunciationTip.en
    )
    assert.ok(data.coaching.culturalNote.zh && data.coaching.culturalNote.en)
    assert.ok(data.coaching.vocabulary.length >= 2)
    assert.ok(data.coaching.suggestedReplies.length >= 2)
    assert.equal(data.coaching.turnNumber, 2)
    assert.ok(data.recommendations.teachers.length >= 1)
    assert.ok(data.recommendations.courses.length >= 1)
  }
})

test('POST /api/v1/digital-human/respond rejects invalid payloads cleanly', async (t) => {
  const app = await buildApp({
    database: null,
    objectStorage: null,
    config: { logger: false }
  })
  t.after(async () => app.close())

  const emptyMessage = await app.inject({
    method: 'POST',
    url: '/api/v1/digital-human/respond',
    payload: { scenarioId: 'daily-cafe', message: '   ' }
  })
  assert.equal(emptyMessage.statusCode, 400)

  const unknownScenario = await app.inject({
    method: 'POST',
    url: '/api/v1/digital-human/respond',
    payload: { scenarioId: 'non-existent', message: '你好' }
  })
  assert.equal(unknownScenario.statusCode, 400)

  const extraField = await app.inject({
    method: 'POST',
    url: '/api/v1/digital-human/respond',
    payload: { scenarioId: 'daily-cafe', message: '你好', extra: true }
  })
  assert.equal(extraField.statusCode, 400)
})

test('digital human engine falls back transparently when external AI_API_URL fails', async () => {
  const result = await respondAsDigitalHuman(
    {
      scenarioId: 'daily-cafe',
      message: '请问热乌龙茶多少钱？'
    },
    {
      apiUrl: 'http://127.0.0.1:1/unreachable',
      apiKey: 'test-key'
    }
  )

  assert.equal(result.provider, 'local')
  assert.equal(result.scenarioId, 'daily-cafe')
  assert.ok(result.reply.hanzi.length > 0)
})
