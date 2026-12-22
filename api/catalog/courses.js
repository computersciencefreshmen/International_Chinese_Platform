/* global process */

import {
  buildForwardedSearch,
  hasSessionCredential,
  jsonResponse,
  probeBackend,
  proxyToBackend,
  resolveBackendOrigin,
  validationErrorResponse
} from '../_lib/upstream.js'
import { mergeAndFilterCourses } from '../../server/services/catalog-service.js'

const ALLOWED_QUERY_KEYS = new Set([
  'page',
  'pageSize',
  'search',
  'category',
  'level',
  'status',
  'locale'
])
const VALID_LEVELS = new Set([
  'beginner',
  'elementary',
  'intermediate',
  'advanced',
  'all'
])
const VALID_STATUSES = new Set([
  'draft',
  'pending',
  'published',
  'rejected',
  'archived'
])

function parseCoursesQuery(searchParams) {
  const errors = []

  for (const key of searchParams.keys()) {
    if (!ALLOWED_QUERY_KEYS.has(key)) {
      errors.push({
        field: key,
        message: `Unsupported query parameter: ${key}`
      })
    }
  }

  const pageRaw = searchParams.get('page')
  let page = 1
  if (pageRaw !== null && pageRaw !== '') {
    const parsed = Number(pageRaw)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100000) {
      errors.push({
        field: 'page',
        message: 'page must be between 1 and 100000'
      })
    } else {
      page = parsed
    }
  }

  const pageSizeRaw = searchParams.get('pageSize')
  let pageSize = 12
  if (pageSizeRaw !== null && pageSizeRaw !== '') {
    const parsed = Number(pageSizeRaw)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      errors.push({
        field: 'pageSize',
        message: 'pageSize must be between 1 and 100'
      })
    } else {
      pageSize = parsed
    }
  }

  const search = searchParams.get('search')?.trim() || undefined
  if (search && search.length > 100) {
    errors.push({ field: 'search', message: 'search length must be <= 100' })
  }

  const categoryRaw = searchParams.get('category')
  let category
  if (categoryRaw !== null) {
    category = categoryRaw.trim()
    if (!category || category.length > 80) {
      errors.push({
        field: 'category',
        message: 'category length must be between 1 and 80'
      })
    }
  }

  const levelRaw = searchParams.get('level')
  let level
  if (levelRaw !== null && levelRaw !== '') {
    const normalized = levelRaw.trim()
    if (!VALID_LEVELS.has(normalized)) {
      errors.push({ field: 'level', message: 'level is invalid' })
    } else {
      level = normalized
    }
  }

  const statusRaw = searchParams.get('status')
  let status
  if (statusRaw !== null && statusRaw !== '') {
    const normalized = statusRaw.trim()
    if (!VALID_STATUSES.has(normalized)) {
      errors.push({ field: 'status', message: 'status is invalid' })
    } else {
      status = normalized
    }
  }

  const localeRaw = searchParams.get('locale')
  let locale
  if (localeRaw !== null && localeRaw !== '') {
    const normalized = localeRaw.trim()
    if (!['zh', 'en'].includes(normalized)) {
      errors.push({ field: 'locale', message: 'locale must be zh or en' })
    } else {
      locale = normalized
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    data: { page, pageSize, search, category, level, status, locale }
  }
}

export function createCoursesHandler({
  env = process.env,
  fetchImpl = globalThis.fetch
} = {}) {
  return async function handleCourses(request) {
    const backendOrigin = resolveBackendOrigin(env)
    const url = new URL(request.url)
    const method = String(request.method || 'GET').toUpperCase()

    if (method !== 'GET') {
      return proxyToBackend(request, {
        backendOrigin,
        targetPath: '/api/v1/courses',
        search: buildForwardedSearch(url),
        fetchImpl
      })
    }

    const parsed = parseCoursesQuery(url.searchParams)
    if (!parsed.ok) {
      return validationErrorResponse(parsed.errors)
    }

    const { status } = parsed.data
    if (status && status !== 'published') {
      return proxyToBackend(request, {
        backendOrigin,
        targetPath: '/api/v1/courses',
        search: buildForwardedSearch(url, {
          stripKeys: ['id', 'action', 'locale']
        }),
        fetchImpl
      })
    }

    const hasCredentials = hasSessionCredential(request)
    let sessionSetCookies = []
    if (hasCredentials && backendOrigin) {
      const sessionProbe = await probeBackend(request, {
        backendOrigin,
        targetPath: '/api/v1/auth/session',
        timeoutMs: 1200,
        fetchImpl
      })
      sessionSetCookies = sessionProbe.setCookies
      const role = sessionProbe.payload?.data?.user?.role
      if (role === 'teacher' || role === 'administrator') {
        return proxyToBackend(request, {
          backendOrigin,
          targetPath: '/api/v1/courses',
          search: buildForwardedSearch(url, {
            stripKeys: ['id', 'action', 'locale']
          }),
          fetchImpl
        })
      }
    }

    const probeSearch = buildForwardedSearch(url, {
      stripKeys: ['id', 'action', 'locale', 'level'],
      overrides: { page: 1, pageSize: 100 }
    })

    const probe = await probeBackend(request, {
      backendOrigin,
      targetPath: '/api/v1/courses',
      search: probeSearch,
      timeoutMs: 1800,
      fetchImpl
    })

    const liveItems =
      probe.ok &&
      probe.payload?.code === 0 &&
      Array.isArray(probe.payload?.data?.items)
        ? probe.payload.data.items
        : []

    const data = mergeAndFilterCourses(liveItems, parsed.data, {
      includeSimulated: true
    })

    const setCookies =
      probe.setCookies.length > 0 ? probe.setCookies : sessionSetCookies

    return jsonResponse(
      200,
      {
        code: 0,
        msg: '操作成功',
        data
      },
      { setCookies }
    )
  }
}

const handler = createCoursesHandler()

export default { fetch: handler }
