import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import test from 'node:test'

import { createDialogueProvider } from '../services/dialogue-provider.js'

const LIMIT_BYTES = 128 * 1024

function createSpyLogger() {
  const warnings = []
  return {
    warnings,
    warn(meta, message) {
      warnings.push({ meta, message })
    }
  }
}

function createTrackedBody(chunks) {
  let index = 0
  let readCalls = 0
  let cancelCalls = 0
  let releaseLockCalls = 0

  return {
    stats: () => ({ readCalls, cancelCalls, releaseLockCalls }),
    body: {
      cancel: async () => {
        cancelCalls += 1
      },
      getReader() {
        return {
          async read() {
            readCalls += 1
            if (index >= chunks.length) {
              return { done: true, value: undefined }
            }
            const value = chunks[index]
            index += 1
            return { done: false, value }
          },
          async cancel() {
            cancelCalls += 1
          },
          releaseLock() {
            releaseLockCalls += 1
          }
        }
      }
    }
  }
}

function withMockFetch(t, impl) {
  const originalFetch = globalThis.fetch
  globalThis.fetch = impl
  t.after(() => {
    globalThis.fetch = originalFetch
  })
}

test('streamed response over limit cancels and falls back', async (t) => {
  const chunkA = Buffer.alloc(70 * 1024, 0x61)
  const chunkB = Buffer.alloc(70 * 1024, 0x62)
  const chunkC = Buffer.alloc(1024, 0x63)
  const tracked = createTrackedBody([chunkA, chunkB, chunkC])
  const logger = createSpyLogger()

  withMockFetch(t, async () => ({
    ok: true,
    status: 200,
    headers: new globalThis.Headers({ 'content-type': 'application/json' }),
    body: tracked.body,
    async text() {
      throw new Error('response.text() must not be called when body exists')
    }
  }))

  const provider = createDialogueProvider({
    apiUrl: 'https://ai.example.test/v1/dialogue',
    apiKey: 'test-key',
    logger
  })

  const result = await provider.reply({
    keywords: ['茶', '点餐'],
    history: [],
    message: '请问有热茶吗？'
  })

  assert.equal(result.provider, 'local')
  assert.ok(result.content.length > 0)
  assert.ok(result.coaching)
  assert.deepEqual(tracked.stats(), {
    readCalls: 2,
    cancelCalls: 1,
    releaseLockCalls: 1
  })
  assert.equal(logger.warnings.length, 1)
  assert.match(logger.warnings[0].meta.err.message, /exceeds the size limit/)
})

test('oversized Content-Length cancels body and falls back', async (t) => {
  let getReaderCalled = false
  let bodyCancelled = false
  const logger = createSpyLogger()

  withMockFetch(t, async () => ({
    ok: true,
    status: 200,
    headers: new globalThis.Headers({
      'content-type': 'application/json',
      'content-length': String(LIMIT_BYTES + 1)
    }),
    body: {
      async cancel() {
        bodyCancelled = true
      },
      getReader() {
        getReaderCalled = true
        throw new Error('getReader() must not be called for oversized header')
      }
    }
  }))

  const provider = createDialogueProvider({
    apiUrl: 'https://ai.example.test/v1/dialogue',
    logger
  })

  const generated = await provider.generate({ keywords: ['机场', '行李'] })

  assert.equal(generated.provider, 'local')
  assert.equal(generated.turns.length, 2)
  assert.equal(getReaderCalled, false)
  assert.equal(bodyCancelled, true)
  assert.equal(logger.warnings.length, 1)
})

test('multi-chunk UTF-8 stream decodes across boundaries', async (t) => {
  const payload = Buffer.from(
    JSON.stringify({ reply: '很好，欢迎来到茶馆！我们有龙井和乌龙茶。' }),
    'utf8'
  )
  // Split in the middle of a multi-byte UTF-8 character to verify streaming decode.
  const splitPoint = payload.indexOf(Buffer.from('茶', 'utf8')) + 1
  const stream = new globalThis.ReadableStream({
    start(controller) {
      controller.enqueue(payload.subarray(0, splitPoint))
      controller.enqueue(payload.subarray(splitPoint))
      controller.close()
    }
  })

  withMockFetch(t, async () => ({
    ok: true,
    status: 200,
    headers: new globalThis.Headers({ 'content-type': 'application/json' }),
    body: stream
  }))

  const provider = createDialogueProvider({
    apiUrl: 'https://ai.example.test/v1/dialogue'
  })

  const result = await provider.reply({
    keywords: ['茶'],
    history: [],
    message: '我想喝茶'
  })

  assert.deepEqual(result, {
    provider: 'external',
    content: '很好，欢迎来到茶馆！我们有龙井和乌龙茶。'
  })
})

test('null response.body uses text() fallback with limit', async (t) => {
  const logger = createSpyLogger()
  let responseText = JSON.stringify({ reply: '外部助教回复' })

  withMockFetch(t, async () => ({
    ok: true,
    status: 200,
    headers: new globalThis.Headers({ 'content-type': 'application/json' }),
    body: null,
    async text() {
      return responseText
    }
  }))

  const provider = createDialogueProvider({
    apiUrl: 'https://ai.example.test/v1/dialogue',
    logger
  })

  const okResult = await provider.reply({
    keywords: ['你好'],
    history: [],
    message: '你好'
  })
  assert.deepEqual(okResult, {
    provider: 'external',
    content: '外部助教回复'
  })

  responseText = JSON.stringify({ reply: 'x'.repeat(LIMIT_BYTES) })
  const fallbackResult = await provider.reply({
    keywords: ['你好'],
    history: [],
    message: '你好'
  })
  assert.equal(fallbackResult.provider, 'local')
  assert.equal(logger.warnings.length, 1)
  assert.match(logger.warnings[0].meta.err.message, /exceeds the size limit/)
})
