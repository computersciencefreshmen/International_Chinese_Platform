/* global process */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Linter } from 'eslint'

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

function extractStaticConfigAst(source) {
  let configNode = null
  const linter = new Linter({ configType: 'flat' })
  linter.verify(source, {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    plugins: {
      staticCheck: {
        rules: {
          extract: {
            create() {
              return {
                ExportNamedDeclaration(node) {
                  const declaration = node.declaration
                  if (declaration?.type !== 'VariableDeclaration') return
                  for (const declarator of declaration.declarations) {
                    if (
                      declarator.id?.type === 'Identifier' &&
                      declarator.id.name === 'config'
                    ) {
                      configNode = declarator.init
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    rules: { 'staticCheck/extract': 'error' }
  })

  if (!configNode || configNode.type !== 'ObjectExpression') {
    throw new Error('export const config must be an ObjectExpression')
  }

  function toLiteral(node) {
    if (!node) return undefined
    if (node.type === 'Literal') return node.value
    if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
      return node.quasis[0]?.value?.cooked
    }
    if (node.type === 'ArrayExpression') {
      return node.elements.map((element) => toLiteral(element))
    }
    if (node.type === 'ObjectExpression') {
      const result = {}
      for (const property of node.properties) {
        if (property.type !== 'Property' || property.computed) continue
        const name =
          property.key.type === 'Identifier'
            ? property.key.name
            : property.key.value
        const value = toLiteral(property.value)
        if (value !== undefined) result[name] = value
      }
      return result
    }
    return undefined
  }

  const properties = new Map()
  for (const property of configNode.properties) {
    if (property.type !== 'Property' || property.computed) continue
    const name =
      property.key.type === 'Identifier'
        ? property.key.name
        : property.key.value
    properties.set(name, property.value)
  }

  return { properties, toLiteral }
}

function findStaticSchemaErrors(extracted) {
  const errors = []
  const headersNode = extracted.properties.get('headers')
  if (headersNode && headersNode.type === 'ArrayExpression') {
    const headersValue = extracted.toLiteral(headersNode)
    headersValue.forEach((rule, ruleIndex) => {
      if (!rule || typeof rule.source !== 'string' || !rule.source) {
        errors.push(`headers[${ruleIndex}] missing required property source`)
      }
      if (!Array.isArray(rule?.headers)) {
        errors.push(`headers[${ruleIndex}] missing required property headers`)
        return
      }
      rule.headers.forEach((entry, headerIndex) => {
        if (!entry || typeof entry.key !== 'string' || !entry.key) {
          errors.push(
            `headers[${ruleIndex}].headers[${headerIndex}] missing required property key`
          )
        }
        if (!entry || typeof entry.value !== 'string' || !entry.value) {
          errors.push(
            `headers[${ruleIndex}].headers[${headerIndex}] missing required property value`
          )
        }
      })
    })
  }
  const rewritesNode = extracted.properties.get('rewrites')
  if (rewritesNode && rewritesNode.type === 'ArrayExpression') {
    const rewritesValue = extracted.toLiteral(rewritesNode)
    rewritesValue.forEach((rule, ruleIndex) => {
      if (!rule || typeof rule.source !== 'string' || !rule.source) {
        errors.push(`rewrites[${ruleIndex}] missing required property source`)
      }
      if (!rule || typeof rule.destination !== 'string' || !rule.destination) {
        errors.push(
          `rewrites[${ruleIndex}] missing required property destination`
        )
      }
    })
  }
  return errors
}

test('vercel.mjs static AST export satisfies Vercel schema without incomplete inline rules', () => {
  const brokenFixture = [
    "const origin = 'wss://api.example.com'",
    'export const config = {',
    '  headers: [',
    "    { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'immutable' }] },",
    "    { source: '/api/v1/(.*)', headers: [{ key: 'Cache-Control', value: 'no-store' }] },",
    "    { source: '/index.html', headers: [{ key: 'Cache-Control', value: 'must-revalidate' }] },",
    "    { source: '/(.*)', headers: [{ key: 'Content-Security-Policy', value: `connect-src ${origin}` }] }",
    '  ]',
    '}'
  ].join('\n')
  assert.deepEqual(
    findStaticSchemaErrors(extractStaticConfigAst(brokenFixture)),
    ['headers[3].headers[0] missing required property value']
  )

  const source = readFileSync(vercelConfigUrl, 'utf8')
  const extracted = extractStaticConfigAst(source)
  assert.deepEqual(findStaticSchemaErrors(extracted), [])

  assert.equal(
    extracted.toLiteral(extracted.properties.get('framework')),
    'vite'
  )
  assert.equal(
    extracted.toLiteral(extracted.properties.get('installCommand')),
    'pnpm install --frozen-lockfile'
  )
  assert.equal(
    extracted.toLiteral(extracted.properties.get('buildCommand')),
    'pnpm build'
  )
  assert.equal(
    extracted.toLiteral(extracted.properties.get('outputDirectory')),
    'dist'
  )
  assert.equal(extracted.properties.get('rewrites')?.type, 'Identifier')
  assert.equal(extracted.properties.get('rewrites')?.name, 'rewrites')
  assert.equal(extracted.properties.get('headers')?.type, 'Identifier')
  assert.equal(extracted.properties.get('headers')?.name, 'headers')
})

test('vercel.mjs enforces complete headers, routes, and isolation across environments', async () => {
  const cases = [
    {
      name: 'production',
      env: {
        VERCEL_ENV: 'production',
        PRODUCTION_BACKEND_API_ORIGIN: 'https://api.example.com/',
        PREVIEW_BACKEND_API_ORIGIN: 'https://preview-leak.example.com'
      },
      expectedApiDestination: 'https://api.example.com/api/v1/:path*',
      expectedConnectSrc:
        "'self' https://*.r2.cloudflarestorage.com wss://*.up.railway.app wss://api.example.com",
      forbiddenOrigin: 'preview-leak.example.com'
    },
    {
      name: 'preview with isolated backend',
      env: {
        VERCEL_ENV: 'preview',
        PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-leak.example.com',
        PREVIEW_BACKEND_API_ORIGIN: 'https://preview-api.example.com'
      },
      expectedApiDestination: 'https://preview-api.example.com/api/v1/:path*',
      expectedConnectSrc:
        "'self' https://*.r2.cloudflarestorage.com wss://*.up.railway.app wss://preview-api.example.com",
      forbiddenOrigin: 'prod-leak.example.com'
    },
    {
      name: 'preview without backend',
      env: {
        VERCEL_ENV: 'preview',
        PRODUCTION_BACKEND_API_ORIGIN: 'https://prod-leak.example.com'
      },
      expectedApiDestination: '/api/preview-api-disabled',
      expectedConnectSrc:
        "'self' https://*.r2.cloudflarestorage.com wss://*.up.railway.app",
      forbiddenOrigin: 'prod-leak.example.com'
    },
    {
      name: 'development default',
      env: {},
      expectedApiDestination: '/api/preview-api-disabled',
      expectedConnectSrc:
        "'self' https://*.r2.cloudflarestorage.com wss://*.up.railway.app",
      forbiddenOrigin: null
    }
  ]

  const expectedExplicitRewrites = [
    ['/api/v1/teachers', '/api/catalog/teachers'],
    ['/api/v1/teachers/:id', '/api/catalog/teacher?id=:id'],
    ['/api/v1/teachers/:id/availability', '/api/catalog/availability?id=:id'],
    ['/api/v1/courses', '/api/catalog/courses'],
    ['/api/v1/courses/:id', '/api/catalog/course?id=:id'],
    ['/api/v1/digital-human/:action', '/api/digital-human/tutor?action=:action']
  ]

  for (const scenario of cases) {
    const { config } = await importWithEnvironment(
      vercelConfigUrl,
      scenario.env
    )
    const serialized = JSON.stringify(config)
    if (scenario.forbiddenOrigin) {
      assert.equal(
        serialized.includes(scenario.forbiddenOrigin),
        false,
        `${scenario.name} leaked forbidden origin`
      )
    }

    assert.equal(config.headers.length, 4, scenario.name)
    assert.deepEqual(
      config.headers.map((rule) => rule.source),
      ['/assets/(.*)', '/api/v1/(.*)', '/index.html', '/(.*)']
    )
    for (const rule of config.headers) {
      assert.ok(Array.isArray(rule.headers) && rule.headers.length > 0)
      for (const entry of rule.headers) {
        assert.equal(typeof entry.key, 'string')
        assert.ok(entry.key.length > 0)
        assert.equal(typeof entry.value, 'string')
        assert.ok(entry.value.length > 0)
        assert.doesNotMatch(entry.value, /\b(undefined|null)\b/)
      }
    }

    const securityHeaders = headersToObject(config.headers[3])
    assert.deepEqual(Object.keys(securityHeaders), [
      'Content-Security-Policy',
      'Permissions-Policy',
      'Referrer-Policy',
      'Strict-Transport-Security',
      'X-Content-Type-Options',
      'X-DNS-Prefetch-Control',
      'X-Frame-Options',
      'X-Permitted-Cross-Domain-Policies',
      'X-XSS-Protection'
    ])
    const csp = securityHeaders['Content-Security-Policy']
    assert.ok(
      csp.includes(`connect-src ${scenario.expectedConnectSrc};`),
      `${scenario.name} CSP mismatch: ${csp}`
    )
    assert.doesNotMatch(csp, /connect-src [^;]*\bwss:\s/)

    assert.equal(config.rewrites.length, 8, scenario.name)
    assert.deepEqual(
      config.rewrites
        .slice(0, 6)
        .map((rule) => [rule.source, rule.destination]),
      expectedExplicitRewrites
    )
    assert.deepEqual(config.rewrites[6], {
      source: '/api/v1/:path*',
      destination: scenario.expectedApiDestination
    })
    assert.deepEqual(config.rewrites[7], {
      source: '/(.*)',
      destination: '/index.html'
    })
  }
})
