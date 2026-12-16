import process from 'node:process'

import {
  DEFAULT_SESSION_TTL_SECONDS,
  extractSessionToken,
  findSessionByToken,
  SESSION_COOKIE_NAME
} from '../lib/session.js'

function sendError(reply, statusCode, message, data = null) {
  return reply.code(statusCode).send({
    code: statusCode,
    msg: message,
    data
  })
}

const passwordResetAllowedRequests = new Set([
  'GET /api/v1/auth/session',
  'PATCH /api/v1/me/password'
])

function canUseTemporaryPassword(request) {
  const pathname = request.routeOptions?.url ?? request.url.split('?', 1)[0]
  return passwordResetAllowedRequests.has(`${request.method} ${pathname}`)
}

export async function authPlugin(app, options = {}) {
  const db = options.db ?? app.db
  if (!db) {
    throw new Error('authPlugin requires a database connection')
  }

  const allowBearer = options.allowBearer !== false
  const sessionTtlSeconds =
    Number(options.sessionTtlSeconds) || DEFAULT_SESSION_TTL_SECONDS
  const appOrigins = new Set(
    options.appOrigins ??
      app.config?.appOrigins ??
      [options.appOrigin, app.config?.appOrigin].filter(Boolean)
  )
  const secureCookies =
    options.secureCookies ?? process.env.NODE_ENV === 'production'

  if (!app.hasRequestDecorator('auth')) {
    app.decorateRequest('auth', null)
  }

  app.addHook('preHandler', async (request, reply) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      return
    }

    const hasSessionCookie = Boolean(request.cookies?.[SESSION_COOKIE_NAME])
    if (!hasSessionCookie) {
      return
    }

    const origin = request.headers.origin
    if (origin !== undefined) {
      if (!appOrigins.has(origin)) {
        return sendError(reply, 403, '请求来源不受信任')
      }
      return
    }

    const referer = request.headers.referer
    if (referer !== undefined) {
      let refererOrigin = null
      try {
        refererOrigin = new URL(referer).origin
      } catch {
        refererOrigin = null
      }
      if (
        !refererOrigin ||
        refererOrigin === 'null' ||
        !appOrigins.has(refererOrigin)
      ) {
        return sendError(reply, 403, '请求来源不受信任')
      }
    }
  })

  const clearSessionCookie = (reply) => {
    reply.clearCookie(SESSION_COOKIE_NAME, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: secureCookies
    })
  }

  const resolveOptionalAuth = async (request, reply) => {
    const credential = extractSessionToken(request, { allowBearer })
    if (!credential) {
      return null
    }

    const session = await findSessionByToken(db, credential.token)
    if (!session) {
      if (credential.source === 'cookie') {
        clearSessionCookie(reply)
      }
      return null
    }

    if (session.user.mustResetPassword) {
      return null
    }

    request.auth = {
      ...session,
      credentialSource: credential.source
    }
    return request.auth
  }

  const authenticate = async (request, reply) => {
    const credential = extractSessionToken(request, { allowBearer })
    if (!credential) {
      return sendError(reply, 401, '请先登录')
    }

    const session = await findSessionByToken(db, credential.token)
    if (!session) {
      if (credential.source === 'cookie') {
        clearSessionCookie(reply)
      }

      return sendError(reply, 401, '登录状态已失效，请重新登录')
    }

    request.auth = {
      ...session,
      credentialSource: credential.source
    }

    if (session.user.mustResetPassword && !canUseTemporaryPassword(request)) {
      return sendError(reply, 403, '请先修改临时密码', {
        reason: 'PASSWORD_RESET_REQUIRED'
      })
    }
  }

  const requireRole = (...allowedRoles) => {
    const roles = new Set(allowedRoles.flat())

    return async (request, reply) => {
      if (!request.auth) {
        await authenticate(request, reply)
      }

      if (reply.sent) {
        return
      }

      if (!roles.has(request.auth.user.role)) {
        return sendError(reply, 403, '没有权限执行此操作')
      }
    }
  }

  const requireOwnership = (resolveOwnerId, privilegedRoles = []) => {
    const privileged = new Set(privilegedRoles)

    return async (request, reply) => {
      if (!request.auth) {
        await authenticate(request, reply)
      }

      if (reply.sent) {
        return
      }

      if (privileged.has(request.auth.user.role)) {
        return
      }

      const ownerId = await resolveOwnerId(request)
      if (!ownerId || ownerId !== request.auth.user.id) {
        return sendError(reply, 403, '没有权限访问该资源')
      }
    }
  }

  const sessionCookieOptions = (ttlSeconds = sessionTtlSeconds) => ({
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies,
    maxAge: ttlSeconds
  })

  app.decorate('authenticate', authenticate)
  app.decorate('resolveOptionalAuth', resolveOptionalAuth)
  app.decorate('requireRole', requireRole)
  app.decorate('requireOwnership', requireOwnership)
  app.decorate('sessionCookieOptions', sessionCookieOptions)
  app.decorate('sessionTtlSeconds', sessionTtlSeconds)
}

export default authPlugin
