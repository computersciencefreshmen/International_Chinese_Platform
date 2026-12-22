/* global process */

import {
  buildForwardedSearch,
  jsonResponse,
  probeBackend,
  proxyToBackend,
  resolveBackendOrigin,
  validationErrorResponse
} from '../_lib/upstream.js'
import { mergeAndFilterTeachers } from '../../server/services/catalog-service.js'

function parseTeacherQuery(searchParams) {
  const errors = []
  const pageRaw = searchParams.get('page')
  const pageSizeRaw = searchParams.get('pageSize')
  const searchRaw = searchParams.get('search')
  const specialtyRaw = searchParams.get('specialty')
  const minRatingRaw = searchParams.get('minRating')
  const localeRaw = searchParams.get('locale')

  let page = 1
  if (pageRaw !== null && pageRaw !== '') {
    const parsed = Number(pageRaw)
    if (!Number.isInteger(parsed) || parsed < 1) {
      errors.push({ field: 'page', message: 'page must be >= 1' })
    } else {
      page = parsed
    }
  }

  let pageSize = 12
  if (pageSizeRaw !== null && pageSizeRaw !== '') {
    const parsed = Number(pageSizeRaw)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
      errors.push({
        field: 'pageSize',
        message: 'pageSize must be between 1 and 50'
      })
    } else {
      pageSize = parsed
    }
  }

  const search = searchRaw ? searchRaw.trim() : undefined
  if (search && search.length > 100) {
    errors.push({ field: 'search', message: 'search length must be <= 100' })
  }

  const specialty = specialtyRaw ? specialtyRaw.trim() : undefined
  if (specialty && specialty.length > 80) {
    errors.push({
      field: 'specialty',
      message: 'specialty length must be <= 80'
    })
  }

  let minRating
  if (minRatingRaw !== null && minRatingRaw !== '') {
    const trimmed = minRatingRaw.trim()
    const parsed = trimmed === '' ? Number.NaN : Number(trimmed)
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5) {
      errors.push({
        field: 'minRating',
        message: 'minRating must be between 0 and 5'
      })
    } else {
      minRating = parsed
    }
  }

  let locale
  if (localeRaw !== null && localeRaw !== '') {
    if (!['zh', 'en'].includes(localeRaw.trim())) {
      errors.push({ field: 'locale', message: 'locale must be zh or en' })
    } else {
      locale = localeRaw.trim()
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    data: { page, pageSize, search, specialty, minRating, locale }
  }
}

export function createTeachersHandler({
  env = process.env,
  fetchImpl = globalThis.fetch
} = {}) {
  return async function handleTeachers(request) {
    const backendOrigin = resolveBackendOrigin(env)
    const url = new URL(request.url)

    if (String(request.method || 'GET').toUpperCase() !== 'GET') {
      return proxyToBackend(request, {
        backendOrigin,
        targetPath: '/api/v1/teachers',
        search: buildForwardedSearch(url),
        fetchImpl
      })
    }

    const parsed = parseTeacherQuery(url.searchParams)
    if (!parsed.ok) {
      return validationErrorResponse(parsed.errors)
    }

    const probeSearch = buildForwardedSearch(url, {
      stripKeys: ['id', 'action', 'locale'],
      overrides: { page: 1, pageSize: 50 }
    })

    const probe = await probeBackend(request, {
      backendOrigin,
      targetPath: '/api/v1/teachers',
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

    const data = mergeAndFilterTeachers(liveItems, parsed.data, {
      includeSimulated: true
    })

    return jsonResponse(
      200,
      {
        code: 0,
        msg: '操作成功',
        data
      },
      { setCookies: probe.setCookies }
    )
  }
}

const handler = createTeachersHandler()

export default { fetch: handler }
