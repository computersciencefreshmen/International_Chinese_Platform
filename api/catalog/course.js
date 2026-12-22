/* global process */

import {
  buildForwardedSearch,
  hasSessionCredential,
  isValidUuid,
  jsonResponse,
  probeBackend,
  proxyToBackend,
  resolveBackendOrigin,
  validationErrorResponse
} from '../_lib/upstream.js'
import {
  enrichCourseFromCatalog,
  resolveCourseDetailFallback
} from '../../server/services/catalog-service.js'

function extractCourseId(url) {
  const queryId = url.searchParams.get('id')?.trim()
  if (queryId) return queryId

  const match = url.pathname.match(/\/api\/v1\/courses\/([^/]+)$/)
  if (!match) return ''
  try {
    return decodeURIComponent(match[1])
  } catch {
    return ''
  }
}

export function createCourseDetailHandler({
  env = process.env,
  fetchImpl = globalThis.fetch
} = {}) {
  return async function handleCourseDetail(request) {
    const backendOrigin = resolveBackendOrigin(env)
    const url = new URL(request.url)
    const courseId = extractCourseId(url)
    const method = String(request.method || 'GET').toUpperCase()

    if (!isValidUuid(courseId)) {
      return validationErrorResponse([
        { field: 'id', message: '课程 ID 格式不正确' }
      ])
    }

    if (method !== 'GET') {
      return proxyToBackend(request, {
        backendOrigin,
        targetPath: `/api/v1/courses/${courseId}`,
        search: buildForwardedSearch(url),
        fetchImpl
      })
    }

    const probe = await probeBackend(request, {
      backendOrigin,
      targetPath: `/api/v1/courses/${courseId}`,
      search: buildForwardedSearch(url),
      timeoutMs: 1800,
      fetchImpl
    })

    if (probe.ok && probe.payload?.code === 0 && probe.payload?.data) {
      return jsonResponse(
        200,
        {
          code: 0,
          msg: '操作成功',
          data: enrichCourseFromCatalog(probe.payload.data)
        },
        { setCookies: probe.setCookies }
      )
    }

    if (
      hasSessionCredential(request) &&
      probe.configured &&
      (probe.status === 401 || probe.status === 403) &&
      probe.payload
    ) {
      return jsonResponse(probe.status, probe.payload, {
        setCookies: probe.setCookies
      })
    }

    const fallback = resolveCourseDetailFallback(courseId, {
      includeSimulated: true
    })
    if (fallback) {
      return jsonResponse(
        200,
        {
          code: 0,
          msg: '操作成功',
          data: fallback
        },
        { setCookies: probe.setCookies }
      )
    }

    return jsonResponse(
      404,
      {
        code: 404,
        msg: '课程不存在',
        data: null
      },
      { setCookies: probe.setCookies }
    )
  }
}

const handler = createCourseDetailHandler()

export default { fetch: handler }
