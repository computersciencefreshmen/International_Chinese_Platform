/* global process */

import { jsonResponse, validationErrorResponse } from '../_lib/upstream.js'
import {
  getDigitalHumanScenarios,
  respondAsDigitalHuman
} from '../../server/services/digital-human-engine.js'

const MAX_BODY_BYTES = 32 * 1024

function extractAction(url) {
  const queryAction = url.searchParams.get('action')?.trim()
  if (queryAction) return queryAction

  const match = url.pathname.match(/\/api\/v1\/digital-human\/([^/]+)$/)
  if (!match) return ''
  try {
    return decodeURIComponent(match[1])
  } catch {
    return ''
  }
}

async function readJsonBody(request) {
  const declaredLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return { errorStatus: 413, message: 'Request body is too large' }
  }

  const rawText = await request.text()
  if (new TextEncoder().encode(rawText).byteLength > MAX_BODY_BYTES) {
    return { errorStatus: 413, message: 'Request body is too large' }
  }

  try {
    const parsed = rawText ? JSON.parse(rawText) : {}
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      parsed.data
    ) {
      return { ok: true, data: parsed.data }
    }
    return { ok: true, data: parsed }
  } catch {
    return { errorStatus: 400, message: 'Request body must be valid JSON' }
  }
}

export function createDigitalHumanHandler({ env = process.env } = {}) {
  return async function handleDigitalHuman(request) {
    const url = new URL(request.url)
    const method = String(request.method || 'GET').toUpperCase()
    const action = extractAction(url)

    if (action === 'scenarios') {
      if (method !== 'GET') {
        return jsonResponse(
          405,
          { code: 405, msg: 'Method not allowed', data: null },
          { extraHeaders: { allow: 'GET' } }
        )
      }
      return jsonResponse(200, {
        code: 0,
        msg: '操作成功',
        data: getDigitalHumanScenarios()
      })
    }

    if (action === 'respond') {
      if (method !== 'POST') {
        return jsonResponse(
          405,
          { code: 405, msg: 'Method not allowed', data: null },
          { extraHeaders: { allow: 'POST' } }
        )
      }

      const bodyResult = await readJsonBody(request)
      if (!bodyResult.ok) {
        return jsonResponse(bodyResult.errorStatus, {
          code: bodyResult.errorStatus,
          msg: bodyResult.message,
          data: null
        })
      }

      try {
        const result = await respondAsDigitalHuman(bodyResult.data, {
          apiUrl: String(env.AI_API_URL ?? '').trim(),
          apiKey: String(env.AI_API_KEY ?? '').trim()
        })
        return jsonResponse(200, {
          code: 0,
          msg: '操作成功',
          data: result
        })
      } catch (error) {
        if (error?.statusCode === 400) {
          return validationErrorResponse(error.errors ?? [])
        }
        throw error
      }
    }

    return jsonResponse(404, {
      code: 404,
      msg: 'Route not found',
      data: null
    })
  }
}

const handler = createDigitalHumanHandler()

export default { fetch: handler }
