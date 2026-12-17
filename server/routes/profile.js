import { randomUUID } from 'node:crypto'
import { URL } from 'node:url'

import { z } from 'zod'

import { hashPassword, verifyPassword } from '../lib/password.js'
import {
  createSession,
  publicUser,
  revokeUserSessions,
  SESSION_COOKIE_NAME
} from '../lib/session.js'

const FILE_CONTENT_AVATAR_RE =
  /^\/api\/v1\/files\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/content$/i
const LEGACY_UPLOADS_AVATAR_RE = /^\/uploads\/[A-Za-z0-9._/-]+$/
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

function hasWhitespaceOrControlChar(value) {
  if (/\s/.test(value)) return true
  for (const character of value) {
    const codePoint = character.codePointAt(0)
    if (codePoint <= 0x1f || codePoint === 0x7f) return true
  }
  return false
}

export function isSafeAvatarUrl(value, { isProduction = false } = {}) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048) {
    return false
  }
  if (hasWhitespaceOrControlChar(value) || value.startsWith('//')) {
    return false
  }
  if (value.startsWith('/')) {
    if (FILE_CONTENT_AVATAR_RE.test(value)) {
      return true
    }
    return LEGACY_UPLOADS_AVATAR_RE.test(value) && !value.includes('..')
  }

  let parsed
  try {
    parsed = new URL(value)
  } catch {
    return false
  }

  if (parsed.username || parsed.password) {
    return false
  }
  if (parsed.protocol === 'https:') {
    return true
  }
  if (parsed.protocol === 'http:') {
    return !isProduction || LOOPBACK_HOSTS.has(parsed.hostname)
  }
  return false
}

export function createAvatarUrlSchema({ isProduction = false } = {}) {
  return z
    .string()
    .trim()
    .max(2048)
    .refine(
      (value) => isSafeAvatarUrl(value, { isProduction }),
      '头像地址格式不正确'
    )
}

const teacherProfileSchema = z
  .object({
    school: z.string().trim().max(160).optional(),
    title: z.string().trim().max(120).optional(),
    experienceYears: z.coerce.number().int().min(0).max(80).optional(),
    hourlyRateCents: z.coerce.number().int().min(0).max(10_000_000).optional(),
    specialties: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    certificates: z.array(z.string().trim().min(1).max(160)).max(20).optional(),
    teachingStyle: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    languages: z.array(z.string().trim().min(1).max(80)).max(20).optional()
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: '至少需要提供一个教师资料字段'
  })

function createProfileSchema({ isProduction = false } = {}) {
  return z
    .object({
      displayName: z.string().trim().min(1, '昵称不能为空').max(80).optional(),
      avatarUrl: createAvatarUrlSchema({ isProduction }).nullable().optional(),
      country: z.string().trim().max(80).nullable().optional(),
      region: z.string().trim().max(120).nullable().optional(),
      age: z.coerce.number().int().min(6).max(120).nullable().optional(),
      chineseLevel: z
        .enum([
          'beginner',
          'HSK1',
          'HSK2',
          'HSK3',
          'HSK4',
          'HSK5',
          'HSK6',
          'native'
        ])
        .nullable()
        .optional(),
      bio: z.string().trim().max(500).optional(),
      teacherProfile: teacherProfileSchema.optional()
    })
    .refine(
      (value) => Object.values(value).some((item) => item !== undefined),
      {
        message: '至少需要提供一个可修改字段'
      }
    )
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, '请输入当前密码').max(128),
    newPassword: z
      .string()
      .min(8, '新密码至少需要 8 个字符')
      .max(128, '新密码不能超过 128 个字符')
      .regex(/[A-Za-z]/, '新密码至少需要包含一个字母')
      .regex(/\d/, '新密码至少需要包含一个数字'),
    confirmPassword: z.string().max(128).optional()
  })
  .refine(
    (value) =>
      !value.confirmPassword || value.confirmPassword === value.newPassword,
    {
      path: ['confirmPassword'],
      message: '两次输入的新密码不一致'
    }
  )

const profileColumnMap = {
  displayName: 'display_name',
  avatarUrl: 'avatar_url',
  country: 'country',
  region: 'region',
  age: 'age',
  chineseLevel: 'chinese_level',
  bio: 'bio'
}

const teacherProfileColumnMap = {
  school: 'school',
  title: 'title',
  experienceYears: 'experience_years',
  hourlyRateCents: 'hourly_rate_cents',
  specialties: 'specialties_json',
  certificates: 'certificates_json',
  teachingStyle: 'teaching_style_json',
  languages: 'languages_json'
}

const teacherProfileJsonFields = new Set([
  'specialties',
  'certificates',
  'teachingStyle',
  'languages'
])

function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function teacherProfileData(row) {
  if (!row) return null
  return {
    school: row.school,
    title: row.title,
    experienceYears: Number(row.experience_years),
    rating: Number(row.rating),
    hourlyRateCents: Number(row.hourly_rate_cents),
    specialties: parseJsonArray(row.specialties_json),
    certificates: parseJsonArray(row.certificates_json),
    teachingStyle: parseJsonArray(row.teaching_style_json),
    languages: parseJsonArray(row.languages_json),
    verifiedAt: row.verified_at ?? null
  }
}

async function profileData(db, user) {
  const profile = publicUser(user)
  if (profile.role !== 'teacher') return profile
  const teacherProfile = await db
    .prepare('SELECT * FROM teacher_profiles WHERE user_id = ? LIMIT 1')
    .get(profile.id)
  return { ...profile, teacherProfile: teacherProfileData(teacherProfile) }
}

function responseData(reply, data, message = '操作成功') {
  return reply.send({
    code: 0,
    msg: message,
    data
  })
}

function responseError(reply, statusCode, message, data = null) {
  return reply.code(statusCode).send({
    code: statusCode,
    msg: message,
    data
  })
}

function validationError(reply, result) {
  return responseError(reply, 400, '请求参数不正确', {
    errors: result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }))
  })
}

function unwrapBody(body) {
  if (body && typeof body === 'object' && body.data) {
    return body.data
  }

  return body ?? {}
}

function sessionMetadata(request) {
  return {
    userAgent: request.headers['user-agent'] ?? null,
    ipAddress: request.ip ?? null
  }
}

export async function profileRoutes(app) {
  const db = app.db
  if (!db) {
    throw new Error('profileRoutes requires app.db')
  }

  const profileSchema = createProfileSchema({
    isProduction: app.config?.isProduction === true
  })

  app.get(
    '/api/v1/me',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = await db
        .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
        .get(request.auth.user.id)
      return responseData(reply, await profileData(db, user))
    }
  )

  app.patch(
    '/api/v1/me',
    { preHandler: app.authenticate },
    async (request, reply) => {
      const rawBody = unwrapBody(request.body)
      const result = profileSchema.safeParse({
        ...rawBody,
        displayName: rawBody.displayName ?? rawBody.name,
        country: rawBody.country ?? rawBody.nationality,
        chineseLevel: rawBody.chineseLevel ?? rawBody.level
      })

      if (!result.success) {
        return validationError(reply, result)
      }

      if (result.data.teacherProfile && request.auth.user.role !== 'teacher') {
        return responseError(reply, 403, '只有教师账号可以修改教师资料')
      }

      if (typeof result.data.avatarUrl === 'string') {
        const fileMatch = FILE_CONTENT_AVATAR_RE.exec(result.data.avatarUrl)
        if (fileMatch) {
          const fileRow = await db
            .prepare(
              'SELECT id, owner_id, category FROM files WHERE id = ? LIMIT 1'
            )
            .get(fileMatch[1])
          if (!fileRow) {
            return responseError(reply, 400, '头像文件不存在')
          }
          if (fileRow.owner_id !== request.auth.user.id) {
            return responseError(reply, 403, '不能使用其他用户的头像文件')
          }
          if (fileRow.category !== 'avatar') {
            return responseError(reply, 400, '所选文件不是头像类型')
          }
        }
      }

      const assignments = []
      const values = []

      for (const [field, column] of Object.entries(profileColumnMap)) {
        if (result.data[field] !== undefined) {
          assignments.push(`${column} = ?`)
          values.push(result.data[field])
        }
      }

      const updatedAt = new Date().toISOString()
      assignments.push('updated_at = ?')
      values.push(updatedAt, request.auth.user.id)
      let verificationReset = false

      const updateProfile = db.transaction(async () => {
        const existingTeacherProfile =
          request.auth.user.role === 'teacher'
            ? await db
                .prepare(
                  `SELECT school, title, experience_years, certificates_json, verified_at
                   FROM teacher_profiles
                   WHERE user_id = ?
                   LIMIT 1
                   FOR UPDATE`
                )
                .get(request.auth.user.id)
            : null

        const teacherInput = result.data.teacherProfile
        const changedCredentialFields = []
        if (teacherInput && request.auth.user.role === 'teacher') {
          const storedSchool = existingTeacherProfile?.school ?? ''
          const storedTitle = existingTeacherProfile?.title ?? ''
          const storedExperienceYears = Number(
            existingTeacherProfile?.experience_years ?? 0
          )
          const storedCertificates = parseJsonArray(
            existingTeacherProfile?.certificates_json
          )

          if (
            teacherInput.school !== undefined &&
            teacherInput.school !== storedSchool
          ) {
            changedCredentialFields.push('school')
          }
          if (
            teacherInput.title !== undefined &&
            teacherInput.title !== storedTitle
          ) {
            changedCredentialFields.push('title')
          }
          if (
            teacherInput.experienceYears !== undefined &&
            teacherInput.experienceYears !== storedExperienceYears
          ) {
            changedCredentialFields.push('experienceYears')
          }
          if (
            teacherInput.certificates !== undefined &&
            JSON.stringify(teacherInput.certificates) !==
              JSON.stringify(storedCertificates)
          ) {
            changedCredentialFields.push('certificates')
          }
        }

        await db
          .prepare(`UPDATE users SET ${assignments.join(', ')} WHERE id = ?`)
          .run(...values)

        if (teacherInput) {
          await db
            .prepare(
              `INSERT INTO teacher_profiles (user_id, created_at, updated_at)
             VALUES (?, ?, ?)
             ON CONFLICT(user_id) DO NOTHING`
            )
            .run(request.auth.user.id, updatedAt, updatedAt)

          const teacherAssignments = []
          const teacherValues = []
          for (const [field, column] of Object.entries(
            teacherProfileColumnMap
          )) {
            if (teacherInput[field] !== undefined) {
              teacherAssignments.push(`${column} = ?`)
              teacherValues.push(
                teacherProfileJsonFields.has(field)
                  ? JSON.stringify(teacherInput[field])
                  : teacherInput[field]
              )
            }
          }
          teacherAssignments.push('updated_at = ?')
          teacherValues.push(updatedAt, request.auth.user.id)
          await db
            .prepare(
              `UPDATE teacher_profiles
             SET ${teacherAssignments.join(', ')} WHERE user_id = ?`
            )
            .run(...teacherValues)
        }

        if (
          existingTeacherProfile?.verified_at &&
          changedCredentialFields.length > 0
        ) {
          const reset = await db
            .prepare(
              `UPDATE teacher_profiles
               SET verified_at = NULL, updated_at = ?
               WHERE user_id = ? AND verified_at IS NOT NULL`
            )
            .run(updatedAt, request.auth.user.id)
          verificationReset = reset.changes === 1

          if (verificationReset) {
            await db
              .prepare(
                `INSERT INTO audit_logs (
                id, actor_id, action, entity_type, entity_id, details_json,
                request_id, ip_address, user_agent, created_at
              ) VALUES (?, ?, 'teacher.verification.reset', 'teacher', ?, ?, ?, ?, ?, ?)`
              )
              .run(
                randomUUID(),
                request.auth.user.id,
                request.auth.user.id,
                JSON.stringify({
                  reason: 'credentials_updated',
                  changedFields: changedCredentialFields
                }),
                request.id ?? null,
                request.ip ?? null,
                request.headers['user-agent'] ?? null,
                updatedAt
              )
          }
        }

        const shouldNotifyAdmins =
          request.auth.user.role === 'teacher' &&
          (verificationReset ||
            (!existingTeacherProfile?.verified_at &&
              changedCredentialFields.length > 0))

        if (shouldNotifyAdmins) {
          const administrators = await db
            .prepare(
              "SELECT id FROM users WHERE role = 'administrator' AND status = 'active'"
            )
            .all()
          const teacherDisplayName =
            result.data.displayName ?? request.auth.user.displayName ?? '教师'
          const eventId = randomUUID()
          const insertNotification = db.prepare(
            `INSERT INTO notifications (
              id, user_id, type, title, body, resource_type, resource_id, link,
              dedupe_key, created_at
            ) VALUES (?, ?, 'teacher.verification_requested', ?, ?, 'teacher', ?, ?, ?, ?)`
          )
          for (const administrator of administrators) {
            await insertNotification.run(
              randomUUID(),
              administrator.id,
              verificationReset ? '教师资质变更需重新核验' : '教师提交资质核验',
              verificationReset
                ? `${teacherDisplayName} 更新了核心资质信息，需要重新核验。`
                : `${teacherDisplayName} 更新了资质信息，请核验教师身份。`,
              request.auth.user.id,
              '/administrator/auditCenter?tab=teachers',
              `teacher:${request.auth.user.id}:verification_requested:${eventId}:${administrator.id}`,
              updatedAt
            )
          }
        }
      })
      await updateProfile()

      const user = await db
        .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
        .get(request.auth.user.id)

      const payload = await profileData(db, user)
      payload.verificationReset = verificationReset

      return responseData(
        reply,
        payload,
        verificationReset
          ? '个人资料已更新，教师认证需要重新审核'
          : '个人资料已更新'
      )
    }
  )

  app.patch(
    '/api/v1/me/password',
    {
      preHandler: app.authenticate,
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 minute'
        }
      }
    },
    async (request, reply) => {
      const rawBody = unwrapBody(request.body)
      const result = passwordSchema.safeParse({
        ...rawBody,
        currentPassword: rawBody.currentPassword ?? rawBody.oldPassword
      })

      if (!result.success) {
        return validationError(reply, result)
      }

      const user = await db
        .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
        .get(request.auth.user.id)

      if (
        !user ||
        !(await verifyPassword(result.data.currentPassword, user.password_hash))
      ) {
        return responseError(reply, 400, '当前密码不正确')
      }

      if (await verifyPassword(result.data.newPassword, user.password_hash)) {
        return responseError(reply, 400, '新密码不能与当前密码相同')
      }

      const passwordHash = await hashPassword(result.data.newPassword)
      const updatedAt = new Date().toISOString()
      let replacementSession

      const rotatePasswordAndSessions = db.transaction(async () => {
        const updateResult = await db
          .prepare(
            `UPDATE users
            SET password_hash = ?, must_reset_password = false, updated_at = ?
            WHERE id = ? AND password_hash = ?`
          )
          .run(passwordHash, updatedAt, user.id, user.password_hash)

        if (updateResult.changes !== 1) {
          throw new Error('PASSWORD_CHANGED_CONCURRENTLY')
        }

        await revokeUserSessions(db, user.id)
        return await createSession(db, user.id, {
          ttlSeconds: app.sessionTtlSeconds,
          ...sessionMetadata(request)
        })
      })

      try {
        replacementSession = await rotatePasswordAndSessions()
      } catch (error) {
        if (error?.message === 'PASSWORD_CHANGED_CONCURRENTLY') {
          return responseError(reply, 409, '密码已发生变化，请重新登录后再试')
        }

        throw error
      }

      reply.setCookie(
        SESSION_COOKIE_NAME,
        replacementSession.token,
        app.sessionCookieOptions(replacementSession.ttlSeconds)
      )

      const updatedUser = await db
        .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
        .get(user.id)

      return responseData(
        reply,
        await profileData(db, updatedUser),
        '密码已更新'
      )
    }
  )
}

export default profileRoutes
