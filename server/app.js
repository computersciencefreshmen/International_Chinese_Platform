/* global process */

import { existsSync } from 'node:fs'

import cookie from '@fastify/cookie'
import helmet from '@fastify/helmet'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import websocket from '@fastify/websocket'
import Fastify from 'fastify'

import { defaultConfig, loadConfig } from './config.js'
import { errorDescriptor, sendFailure, sendSuccess } from './lib/http.js'
import authPlugin from './plugins/auth.js'
import adminRoutes from './routes/admin.js'
import assignmentRoutes from './routes/assignments.js'
import authRoutes from './routes/auth.js'
import appointmentRoutes from './routes/appointments.js'
import courseRoutes from './routes/courses.js'
import dialogueRoutes from './routes/dialogues.js'
import digitalHumanRoutes from './routes/digital-human.js'
import fileRoutes from './routes/files.js'
import notificationRoutes from './routes/notifications.js'
import profileRoutes from './routes/profile.js'
import realtimeRoutes from './routes/realtime.js'
import teacherRoutes from './routes/teachers.js'
import { createObjectStorage } from './services/object-storage.js'

function resolveConfig(overrides = {}) {
  const nodeEnv = overrides.nodeEnv || defaultConfig.nodeEnv

  return Object.freeze({
    ...defaultConfig,
    ...overrides,
    nodeEnv,
    isProduction: overrides.isProduction ?? nodeEnv === 'production'
  })
}

function parseOrigin(value) {
  if (!value) return null
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

function buildContentSecurityPolicy(config) {
  const s3Origins = Array.from(
    new Set(
      [
        parseOrigin(config.s3Endpoint),
        parseOrigin(config.s3PublicEndpoint)
      ].filter(Boolean)
    )
  )
  const websocketOrigin = parseOrigin(config.publicWebsocketOrigin)

  return {
    directives: {
      defaultSrc: ["'self'"],
      connectSrc: Array.from(
        new Set(
          ["'self'", 'ws:', 'wss:', websocketOrigin, ...s3Origins].filter(
            Boolean
          )
        )
      ),
      imgSrc: Array.from(
        new Set(["'self'", 'data:', 'blob:', 'https:', ...s3Origins])
      ),
      mediaSrc: Array.from(
        new Set(["'self'", 'blob:', 'https:', ...s3Origins])
      ),
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      scriptSrc: config.isProduction ? ["'self'"] : ["'self'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'"]
    }
  }
}

function isSpaNavigation(request) {
  const pathname = request.url.split('?', 1)[0]
  const accept = request.headers.accept || ''

  return (
    request.method === 'GET' &&
    accept.includes('text/html') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/uploads/') &&
    !pathname.startsWith('/ws/')
  )
}

function isServiceRequest(request) {
  const pathname = request.url.split('?', 1)[0]

  return (
    pathname === '/api' ||
    pathname.startsWith('/api/') ||
    pathname === '/ws' ||
    pathname.startsWith('/ws/')
  )
}

async function probeDatabase(database) {
  if (!database) return 'not_configured'
  const result = await database.prepare('SELECT 1 AS ok').get()
  return result?.ok === 1 ? 'up' : 'down'
}

export async function buildApp({
  database = null,
  objectStorage,
  config: configOverrides = {}
} = {}) {
  const config = resolveConfig(configOverrides)
  const storage =
    objectStorage === undefined ? createObjectStorage(config) : objectStorage
  const app = Fastify({
    bodyLimit: config.bodyLimit,
    logger: config.logger,
    trustProxy: config.trustProxy
  })

  app.decorate('config', config)
  app.decorate('db', database)
  app.decorate('database', database)
  app.decorate('objectStorage', storage)

  await app.register(cookie)
  await app.register(helmet, {
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: buildContentSecurityPolicy(config)
  })
  await app.register(rateLimit, {
    global: true,
    max: config.rateLimitMax,
    timeWindow: config.rateLimitWindow,
    allowList: (request) => !isServiceRequest(request)
  })
  await app.register(websocket)
  await app.register(multipart, {
    limits: { files: 1, fileSize: 50 * 1024 * 1024, fields: 10 }
  })

  if (database) {
    await authPlugin(app, {
      db: database,
      allowBearer: config.allowBearer,
      appOrigins: config.appOrigins,
      secureCookies: config.secureCookies,
      sessionTtlSeconds: config.sessionTtlSeconds
    })
    await app.register(authRoutes)
    await app.register(profileRoutes)
    await app.register(courseRoutes)
    await app.register(assignmentRoutes)
    await app.register(fileRoutes)
    await app.register(dialogueRoutes)
    await app.register(notificationRoutes)
    await app.register(realtimeRoutes)
    await app.register(adminRoutes)
    await app.register(teacherRoutes)
    await app.register(appointmentRoutes)
  }

  await app.register(digitalHumanRoutes)

  app.get('/api/v1/health', async (_request, reply) =>
    sendSuccess(
      reply,
      {
        status: 'ok',
        service: 'international-chinese-platform-api',
        uptimeSeconds: Math.round(process.uptime() * 1000) / 1000,
        timestamp: new Date().toISOString()
      },
      { msg: 'healthy' }
    )
  )

  app.get('/api/v1/ready', async (request, reply) => {
    let databaseStatus
    let storageStatus = storage ? 'up' : 'not_configured'

    try {
      databaseStatus = await probeDatabase(database)
    } catch (error) {
      databaseStatus = 'down'
      request.log.warn({ err: error }, 'Database readiness probe failed')
    }

    if (databaseStatus !== 'up') {
      return sendFailure(reply, {
        statusCode: 503,
        code: 'SERVICE_UNAVAILABLE',
        msg: 'Service is not ready',
        data: {
          status: 'not_ready',
          checks: { database: databaseStatus, storage: storageStatus }
        }
      })
    }

    if (storage) {
      try {
        storageStatus = await storage.probe()
      } catch (error) {
        storageStatus = 'down'
        request.log.warn(
          { err: error },
          'Object storage readiness probe failed'
        )
      }
    }

    return sendSuccess(
      reply,
      {
        status: storageStatus === 'up' ? 'ready' : 'degraded',
        checks: { database: databaseStatus, storage: storageStatus }
      },
      { msg: storageStatus === 'up' ? 'ready' : 'degraded' }
    )
  })

  if (config.isProduction && existsSync(config.distDir)) {
    await app.register(fastifyStatic, {
      root: config.distDir,
      decorateReply: true,
      wildcard: false
    })
  }

  app.setNotFoundHandler(async (request, reply) => {
    if (
      config.isProduction &&
      existsSync(config.distDir) &&
      isSpaNavigation(request)
    ) {
      return reply.sendFile('index.html')
    }

    return sendFailure(reply, {
      statusCode: 404,
      code: 'NOT_FOUND',
      msg: 'Route not found'
    })
  })

  app.setErrorHandler((error, request, reply) => {
    const descriptor = errorDescriptor(error)

    if (descriptor.statusCode >= 500) {
      request.log.error({ err: error }, 'Unhandled request error')
    } else {
      request.log.info({ err: error }, 'Request rejected')
    }

    return sendFailure(reply, descriptor)
  })

  return app
}

export { loadConfig }

export default buildApp
