/* global process */

import assert from 'node:assert/strict'
import test from 'node:test'

const vercelConfigUrl = new URL('../vercel.mjs', import.meta.url)
const previewFunctionUrl = new URL(
  '../api/preview-api-disabled.js',
  import.meta.url
)
const managedEnvironmentKeys = [
  'VERCEL_ENV',
  'PRODUCTION_BACKEND_API_ORIGIN',
  'PREVIEW_BACKEND_API_ORIGIN'
]

let importSequence = 0

async function importWithEnvironment(moduleUrl, environment) {
  const previousEnvironment = Object.fromEntries(
    managedEnvironmentKeys.map((key) => [key, process.env[key]])
  )

  for (const key of managedEnvironmentKeys) {
    delete process.env[key]
  }

  Object.assign(process.env, environment)

  try {
    importSequence += 1
    return await import(`${moduleUrl.href}?test=${importSequence}`)
  } finally {
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = value
      }
    }
  }
}

function findRewrite(config, source) {
  return config.rewrites.find((rewrite) => rewrite.source === source)
}

function findHeaderRule(config, source) {
  return config.headers.find((rule) => rule.source === source)
}

function headersToObject(rule) {
  return Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]))
}

test('production config fails closed without a backend origin', async () => {
  await assert.rejects(
    () =>
      importWithEnvironment(vercelConfigUrl, {
        VERCEL_ENV: 'production'
      }),
    /PRODUCTION_BACKEND_API_ORIGIN/
  )
})

test('production config uses only the validated production backend', async () => {
  const productionOrigin = 'https://production-api.example.com'
  const previewOrigin = 'https://preview-api.example.com'
  const { config } = await importWithEnvironment(vercelConfigUrl, {
    VERCEL_ENV: 'production',
    PRODUCTION_BACKEND_API_ORIGIN: `${productionOrigin}/`,
    PREVIEW_BACKEND_API_ORIGIN: previewOrigin
  })

  assert.equal(
    findRewrite(config, '/api/v1/:path*').destination,
    `${productionOrigin}/api/v1/:path*`
  )
  assert.equal(JSON.stringify(config).includes(previewOrigin), false)
})

test('production config rejects values that are not an HTTPS origin', async () => {
  await assert.rejects(
    () =>
      importWithEnvironment(vercelConfigUrl, {
        VERCEL_ENV: 'production',
        PRODUCTION_BACKEND_API_ORIGIN:
          'https://production-api.example.com/unexpected-path'
      }),
    /valid HTTPS origin/
  )

  await assert.rejects(
    () =>
      importWithEnvironment(vercelConfigUrl, {
        VERCEL_ENV: 'production',
        PRODUCTION_BACKEND_API_ORIGIN: 'http://production-api.example.com'
      }),
    /valid HTTPS origin/
  )
})

test('preview without an isolated backend routes API traffic to the local 503 function', async () => {
  const productionOrigin = 'https://production-api.example.com'
  const { config } = await importWithEnvironment(vercelConfigUrl, {
    VERCEL_ENV: 'preview',
    PRODUCTION_BACKEND_API_ORIGIN: productionOrigin
  })

  assert.equal(
    findRewrite(config, '/api/v1/:path*').destination,
    '/api/preview-api-disabled'
  )
  assert.equal(JSON.stringify(config).includes(productionOrigin), false)
})

test('preview uses only its explicitly configured backend origin', async () => {
  const productionOrigin = 'https://production-api.example.com'
  const previewOrigin = 'https://preview-api.example.com'
  const { config } = await importWithEnvironment(vercelConfigUrl, {
    VERCEL_ENV: 'preview',
    PRODUCTION_BACKEND_API_ORIGIN: productionOrigin,
    PREVIEW_BACKEND_API_ORIGIN: previewOrigin
  })

  assert.equal(
    findRewrite(config, '/api/v1/:path*').destination,
    `${previewOrigin}/api/v1/:path*`
  )
  assert.equal(JSON.stringify(config).includes(productionOrigin), false)
})

test('edge headers preserve WebRTC and signed R2 traffic while hardening documents', async () => {
  const { config } = await importWithEnvironment(vercelConfigUrl, {
    VERCEL_ENV: 'preview'
  })
  const securityHeaders = headersToObject(findHeaderRule(config, '/(.*)'))
  const contentSecurityPolicy = securityHeaders['Content-Security-Policy']

  assert.match(contentSecurityPolicy, /frame-ancestors 'none'/)
  assert.match(contentSecurityPolicy, /wss:\/\/\*\.up\.railway\.app/)
  assert.match(
    contentSecurityPolicy,
    /https:\/\/\*\.r2\.cloudflarestorage\.com/
  )
  assert.match(securityHeaders['Permissions-Policy'], /camera=\(self\)/)
  assert.match(securityHeaders['Permissions-Policy'], /microphone=\(self\)/)
  assert.equal(securityHeaders['X-Content-Type-Options'], 'nosniff')
  assert.equal(securityHeaders['X-Frame-Options'], 'DENY')
  assert.equal(
    securityHeaders['Strict-Transport-Security'],
    'max-age=63072000; includeSubDomains; preload'
  )

  assert.match(
    headersToObject(findHeaderRule(config, '/assets/(.*)'))['Cache-Control'],
    /immutable/
  )
  assert.match(
    headersToObject(findHeaderRule(config, '/api/v1/(.*)'))['Cache-Control'],
    /no-store/
  )
  assert.match(
    headersToObject(findHeaderRule(config, '/index.html'))['Cache-Control'],
    /must-revalidate/
  )
})

test('preview disabled function returns the same safe 503 contract for every method', async () => {
  const { default: handler } = await importWithEnvironment(
    previewFunctionUrl,
    {}
  )

  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    const response = {
      statusCode: null,
      headers: {},
      body: null,
      setHeader(key, value) {
        this.headers[key] = value
        return this
      },
      status(statusCode) {
        this.statusCode = statusCode
        return this
      },
      json(body) {
        this.body = body
        return this
      }
    }

    handler({ method }, response)

    assert.equal(response.statusCode, 503)
    assert.equal(response.headers['Cache-Control'], 'private, no-store')
    assert.equal(response.headers['Retry-After'], '60')
    assert.equal(
      response.headers['Content-Type'],
      'application/json; charset=utf-8'
    )
    assert.deepEqual(response.body, {
      code: 'PREVIEW_API_DISABLED',
      message:
        'Preview API is disabled until an isolated backend is configured.'
    })
  }
})

test('CSP derives backend WebSocket origin and enforces document hardening invariants', async () => {
  const { config: prodConfig } = await importWithEnvironment(vercelConfigUrl, {
    VERCEL_ENV: 'production',
    PRODUCTION_BACKEND_API_ORIGIN: 'https://api.example.com/'
  })
  const prodCsp = headersToObject(findHeaderRule(prodConfig, '/(.*)'))[
    'Content-Security-Policy'
  ]
  assert.match(prodCsp, /connect-src [^;]*wss:\/\/api\.example\.com/)
  assert.match(prodCsp, /default-src 'self'/)
  assert.match(prodCsp, /script-src 'self'/)
  assert.match(prodCsp, /object-src 'none'/)
  assert.match(prodCsp, /base-uri 'self'/)
  assert.match(prodCsp, /form-action 'self'/)
  assert.match(prodCsp, /frame-ancestors 'none'/)
  assert.match(prodCsp, /media-src 'self' blob: https:/)

  const { config: previewWithBackend } = await importWithEnvironment(
    vercelConfigUrl,
    {
      VERCEL_ENV: 'preview',
      PREVIEW_BACKEND_API_ORIGIN: 'https://preview-api.example.com'
    }
  )
  const previewWithBackendCsp = headersToObject(
    findHeaderRule(previewWithBackend, '/(.*)')
  )['Content-Security-Policy']
  assert.match(
    previewWithBackendCsp,
    /connect-src [^;]*wss:\/\/preview-api\.example\.com/
  )

  const { config: previewWithoutBackend } = await importWithEnvironment(
    vercelConfigUrl,
    {
      VERCEL_ENV: 'preview'
    }
  )
  const previewHeaders = headersToObject(
    findHeaderRule(previewWithoutBackend, '/(.*)')
  )
  assert.doesNotMatch(
    previewHeaders['Content-Security-Policy'],
    /wss:\/\/preview-api\.example\.com/
  )
  assert.equal(previewHeaders['X-Permitted-Cross-Domain-Policies'], 'none')
  assert.equal(
    previewHeaders['Referrer-Policy'],
    'strict-origin-when-cross-origin'
  )
  assert.equal(previewHeaders['X-DNS-Prefetch-Control'], 'off')
})

test('preview config rejects invalid non-HTTPS or credentialed backend origins', async () => {
  await assert.rejects(
    () =>
      importWithEnvironment(vercelConfigUrl, {
        VERCEL_ENV: 'preview',
        PREVIEW_BACKEND_API_ORIGIN: 'http://preview-api.example.com'
      }),
    /valid HTTPS origin/
  )

  await assert.rejects(
    () =>
      importWithEnvironment(vercelConfigUrl, {
        VERCEL_ENV: 'preview',
        PREVIEW_BACKEND_API_ORIGIN: 'https://user:pass@preview-api.example.com'
      }),
    /valid HTTPS origin/
  )
})
