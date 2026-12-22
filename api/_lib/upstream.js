/* global process */

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim())
}

export function readHttpsOrigin(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) return null

  try {
    const url = new URL(trimmed)
    const hasOriginOnlyPath = url.pathname === '/' || url.pathname === ''
    const isValid =
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      hasOriginOnlyPath

    return isValid ? url.origin : null
  } catch {
    return null
  }
}

export function resolveBackendOrigin(env = process.env) {
  const vercelEnv = String(env.VERCEL_ENV ?? 'development')
    .trim()
    .toLowerCase()

  if (vercelEnv === 'production') {
    return readHttpsOrigin(env.PRODUCTION_BACKEND_API_ORIGIN)
  }

  return readHttpsOrigin(env.PREVIEW_BACKEND_API_ORIGIN)
}

export function extractSetCookies(headers) {
  if (!headers) return []
  if (typeof headers.getSetCookie === 'function') {
    return headers.getSetCookie()
  }
  const single = headers.get?.('set-cookie')
  return single ? [single] : []
}

export function jsonResponse(
  status,
  body,
  { extraHeaders = {}, setCookies = [] } = {}
) {
  const headers = new globalThis.Headers({
    'cache-control': 'private, no-store',
    'content-type': 'application/json; charset=utf-8',
    ...extraHeaders
  })

  for (const cookie of setCookies) {
    if (cookie) headers.append('set-cookie', cookie)
  }

  return new globalThis.Response(JSON.stringify(body), {
    status,
    headers
  })
}

export function previewDisabledResponse() {
  return jsonResponse(
    503,
    {
      code: 'PREVIEW_API_DISABLED',
      message:
        'Preview API is disabled until an isolated backend is configured.'
    },
    {
      extraHeaders: {
        'retry-after': '60'
      }
    }
  )
}

export function validationErrorResponse(errors) {
  return jsonResponse(400, {
    code: 400,
    msg: '请求参数不正确',
    data: { errors }
  })
}

export function hasSessionCredential(request) {
  const auth = String(request.headers.get('authorization') ?? '').trim()
  if (auth) return true

  const cookieHeader = String(request.headers.get('cookie') ?? '')
  return /(?:^|;\s*)icp_session=/.test(cookieHeader)
}

export function buildForwardedSearch(
  url,
  { stripKeys = ['id', 'action'], overrides = {} } = {}
) {
  const params = new URLSearchParams(url.searchParams)
  for (const key of stripKeys) {
    params.delete(key)
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined || value === null || value === '') {
      params.delete(key)
    } else {
      params.set(key, String(value))
    }
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

function buildForwardHeaders(request, { includeBodyHeaders = false } = {}) {
  const headers = new globalThis.Headers()
  const copyList = [
    'authorization',
    'cookie',
    'accept',
    'accept-language',
    'origin',
    'referer',
    'x-requested-with'
  ]
  if (includeBodyHeaders) {
    copyList.push('content-type')
  }

  for (const name of copyList) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  return headers
}

export async function probeBackend(
  request,
  {
    backendOrigin,
    targetPath,
    search = '',
    timeoutMs = 1800,
    fetchImpl = globalThis.fetch
  }
) {
  if (!backendOrigin || typeof fetchImpl !== 'function') {
    return {
      ok: false,
      configured: false,
      status: null,
      payload: null,
      setCookies: []
    }
  }

  const targetUrl = `${backendOrigin}${targetPath}${search}`
  const controller = new globalThis.AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetchImpl(targetUrl, {
      method: 'GET',
      headers: buildForwardHeaders(request),
      redirect: 'manual',
      signal: controller.signal
    })

    const setCookies = extractSetCookies(response.headers)
    const contentType = String(response.headers.get('content-type') ?? '')
    let payload = null

    if (contentType.includes('application/json')) {
      payload = await response.json().catch(() => null)
    }

    return {
      ok: response.ok,
      configured: true,
      status: response.status,
      payload,
      setCookies
    }
  } catch {
    return {
      ok: false,
      configured: true,
      status: null,
      payload: null,
      setCookies: []
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function proxyToBackend(
  request,
  {
    backendOrigin,
    targetPath,
    search = '',
    timeoutMs = 10_000,
    fetchImpl = globalThis.fetch
  }
) {
  if (!backendOrigin) {
    return previewDisabledResponse()
  }

  if (typeof fetchImpl !== 'function') {
    return jsonResponse(502, {
      code: 502,
      msg: '上游服务暂不可用',
      data: null
    })
  }

  const method = String(request.method || 'GET').toUpperCase()
  const hasBody = !['GET', 'HEAD'].includes(method)
  const rawBody = hasBody ? await request.arrayBuffer() : undefined
  const controller = new globalThis.AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const upstream = await fetchImpl(`${backendOrigin}${targetPath}${search}`, {
      method,
      headers: buildForwardHeaders(request, { includeBodyHeaders: hasBody }),
      body: rawBody && rawBody.byteLength > 0 ? rawBody : undefined,
      redirect: 'manual',
      signal: controller.signal
    })

    const headers = new globalThis.Headers()
    const contentType = upstream.headers.get('content-type')
    if (contentType) headers.set('content-type', contentType)
    headers.set(
      'cache-control',
      upstream.headers.get('cache-control') || 'private, no-store'
    )
    for (const cookie of extractSetCookies(upstream.headers)) {
      headers.append('set-cookie', cookie)
    }

    const NULL_BODY_STATUSES = new Set([204, 205, 304])
    const bodyBuffer = NULL_BODY_STATUSES.has(upstream.status)
      ? null
      : await upstream.arrayBuffer()
    return new globalThis.Response(bodyBuffer, {
      status: upstream.status,
      headers
    })
  } catch {
    return jsonResponse(502, {
      code: 502,
      msg: '上游服务暂不可用',
      data: null
    })
  } finally {
    clearTimeout(timer)
  }
}
