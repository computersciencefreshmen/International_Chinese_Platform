/* global process */

const API_SOURCE = '/api/v1/:path*'
const PREVIEW_DISABLED_DESTINATION = '/api/preview-api-disabled'

function readHttpsOrigin(variableName, { required }) {
  const rawValue = process.env[variableName]?.trim()

  if (!rawValue) {
    if (required) {
      throw new Error(
        `${variableName} is required for a production Vercel deployment.`
      )
    }

    return null
  }

  try {
    const url = new URL(rawValue)
    const hasOriginOnlyPath = url.pathname === '/' || url.pathname === ''
    const isValidOrigin =
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      hasOriginOnlyPath

    if (!isValidOrigin) {
      throw new Error('invalid origin')
    }

    return url.origin
  } catch {
    throw new Error(
      `${variableName} must be a valid HTTPS origin without a path, query, hash, or credentials.`
    )
  }
}

const deploymentEnvironment = process.env.VERCEL_ENV ?? 'development'
const isProduction = deploymentEnvironment === 'production'
const backendOrigin = isProduction
  ? readHttpsOrigin('PRODUCTION_BACKEND_API_ORIGIN', { required: true })
  : readHttpsOrigin('PREVIEW_BACKEND_API_ORIGIN', { required: false })

const apiDestination = backendOrigin
  ? `${backendOrigin}/api/v1/:path*`
  : PREVIEW_DISABLED_DESTINATION
const backendWebsocketOrigin = backendOrigin
  ? backendOrigin.replace(/^https:/, 'wss:')
  : null
const connectSources = [
  "'self'",
  'https://*.r2.cloudflarestorage.com',
  'wss://*.up.railway.app',
  backendWebsocketOrigin
].filter(Boolean)

// Keep the environment-dependent rules together so Git's initial config
// validation does not interpret them as partially defined literal rules.
const rewrites = [
  {
    source: '/api/v1/teachers',
    destination: '/api/catalog/teachers'
  },
  {
    source: '/api/v1/teachers/:id',
    destination: '/api/catalog/teacher?id=:id'
  },
  {
    source: '/api/v1/teachers/:id/availability',
    destination: '/api/catalog/availability?id=:id'
  },
  {
    source: '/api/v1/courses',
    destination: '/api/catalog/courses'
  },
  {
    source: '/api/v1/courses/:id',
    destination: '/api/catalog/course?id=:id'
  },
  {
    source: '/api/v1/digital-human/:action',
    destination: '/api/digital-human/tutor?action=:action'
  },
  {
    source: API_SOURCE,
    destination: apiDestination
  },
  {
    source: '/(.*)',
    destination: '/index.html'
  }
]

export const config = {
  framework: 'vite',
  installCommand: 'pnpm install --frozen-lockfile',
  buildCommand: 'pnpm build',
  outputDirectory: 'dist',
  rewrites,
  headers: [
    {
      source: '/assets/(.*)',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=31536000, immutable'
        }
      ]
    },
    {
      source: '/api/v1/(.*)',
      headers: [
        {
          key: 'Cache-Control',
          value: 'private, no-store'
        }
      ]
    },
    {
      source: '/index.html',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=0, must-revalidate'
        }
      ]
    },
    {
      source: '/(.*)',
      headers: [
        {
          key: 'Content-Security-Policy',
          value: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src ${connectSources.join(' ')}; media-src 'self' blob: https:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; manifest-src 'self'`
        },
        {
          key: 'Permissions-Policy',
          value:
            'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()'
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin'
        },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload'
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff'
        },
        {
          key: 'X-DNS-Prefetch-Control',
          value: 'off'
        },
        {
          key: 'X-Frame-Options',
          value: 'DENY'
        },
        {
          key: 'X-Permitted-Cross-Domain-Policies',
          value: 'none'
        },
        {
          key: 'X-XSS-Protection',
          value: '0'
        }
      ]
    }
  ]
}
