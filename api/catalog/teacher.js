/* global process */

import {
  buildForwardedSearch,
  isValidUuid,
  jsonResponse,
  probeBackend,
  proxyToBackend,
  resolveBackendOrigin,
  validationErrorResponse
} from '../_lib/upstream.js'
import {
  enrichCourseFromCatalog,
  enrichTeacherFromCatalog,
  resolveTeacherDetailFallback
} from '../../server/services/catalog-service.js'

function extractTeacherId(url) {
  const queryId = url.searchParams.get('id')?.trim()
  if (queryId) return queryId

  const match = url.pathname.match(/\/api\/v1\/teachers\/([^/]+)$/)
  if (!match) return ''
  try {
    return decodeURIComponent(match[1])
  } catch {
    return ''
  }
}

export function createTeacherDetailHandler({
  env = process.env,
  fetchImpl = globalThis.fetch
} = {}) {
  return async function handleTeacherDetail(request) {
    const backendOrigin = resolveBackendOrigin(env)
    const url = new URL(request.url)
    const teacherId = extractTeacherId(url)

    if (!isValidUuid(teacherId)) {
      return validationErrorResponse([
        { field: 'id', message: '教师 ID 格式不正确' }
      ])
    }

    if (String(request.method || 'GET').toUpperCase() !== 'GET') {
      return proxyToBackend(request, {
        backendOrigin,
        targetPath: `/api/v1/teachers/${teacherId}`,
        search: buildForwardedSearch(url),
        fetchImpl
      })
    }

    const probe = await probeBackend(request, {
      backendOrigin,
      targetPath: `/api/v1/teachers/${teacherId}`,
      search: buildForwardedSearch(url),
      timeoutMs: 1800,
      fetchImpl
    })

    if (probe.ok && probe.payload?.code === 0 && probe.payload?.data) {
      const liveTeacher = enrichTeacherFromCatalog(probe.payload.data)
      if (Array.isArray(liveTeacher.courses)) {
        liveTeacher.courses = liveTeacher.courses.map(enrichCourseFromCatalog)
      }
      return jsonResponse(
        200,
        {
          code: 0,
          msg: '操作成功',
          data: liveTeacher
        },
        { setCookies: probe.setCookies }
      )
    }

    const fallback = resolveTeacherDetailFallback(teacherId, {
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
        msg: '教师不存在',
        data: null
      },
      { setCookies: probe.setCookies }
    )
  }
}

const handler = createTeacherDetailHandler()

export default { fetch: handler }
