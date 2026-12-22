import { randomUUID } from 'node:crypto'

import { z } from 'zod'

import { SESSION_COOKIE_NAME } from '../lib/session.js'
import {
  enrichCourseFromCatalog,
  mergeAndFilterCourses,
  resolveCourseDetailFallback
} from '../services/catalog-service.js'

const courseStatuses = ['draft', 'pending', 'published', 'rejected', 'archived']

const courseStatusSchema = z.enum(courseStatuses)
const courseLevelSchema = z.enum([
  'beginner',
  'elementary',
  'intermediate',
  'advanced',
  'all'
])

const nullableCoverFileIdSchema = z.union([
  z.string().uuid('课程封面文件 ID 格式不正确'),
  z.null()
])

const courseFields = {
  title: z.string().trim().min(1, '课程名称不能为空').max(160),
  summary: z.string().trim().max(500).default(''),
  description: z.string().trim().max(30000).default(''),
  level: courseLevelSchema.default('beginner'),
  category: z.string().trim().min(1).max(80).default('general'),
  coverFileId: nullableCoverFileIdSchema.optional(),
  durationMinutes: z.coerce.number().int().min(1).max(1440).default(60),
  priceCents: z.coerce.number().int().min(0).max(100000000).default(0),
  capacity: z.coerce.number().int().min(1).max(10000).default(30)
}

const createCourseSchema = z.object(courseFields).strict()

const updateCourseSchema = z
  .object({
    title: courseFields.title.optional(),
    summary: z.string().trim().max(500).optional(),
    description: z.string().trim().max(30000).optional(),
    level: courseLevelSchema.optional(),
    category: z.string().trim().min(1).max(80).optional(),
    coverFileId: nullableCoverFileIdSchema.optional(),
    durationMinutes: z.coerce.number().int().min(1).max(1440).optional(),
    priceCents: z.coerce.number().int().min(0).max(100000000).optional(),
    capacity: z.coerce.number().int().min(1).max(10000).optional()
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: '至少需要提供一个可修改字段'
  })

const listCoursesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(12),
    search: z.string().trim().max(100).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    level: courseLevelSchema.optional(),
    status: courseStatusSchema.optional(),
    locale: z.enum(['zh', 'en']).optional()
  })
  .strict()

const courseIdParamsSchema = z.object({
  id: z.string().uuid('课程 ID 格式不正确')
})

const courseSelect = `
  SELECT
    c.*,
    u.display_name AS teacher_name,
    u.avatar_url AS teacher_avatar_url,
    u.status AS teacher_account_status,
    tp.school AS teacher_school,
    tp.title AS teacher_title,
    tp.rating AS teacher_rating,
    tp.verified_at AS teacher_verified_at
  FROM courses AS c
  INNER JOIN users AS u ON u.id = c.teacher_id
  LEFT JOIN teacher_profiles AS tp ON tp.user_id = c.teacher_id
`

function responseData(reply, data, message = '操作成功', statusCode = 200) {
  return reply.code(statusCode).send({ code: 0, msg: message, data })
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

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&')
}

function pagination(page, pageSize, total) {
  return {
    page,
    pageSize,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize)
  }
}

export function courseFromRow(row) {
  if (!row) return null

  return {
    id: row.id,
    teacherId: row.teacher_id,
    teacher: {
      id: row.teacher_id,
      displayName: row.teacher_name ?? '',
      avatarUrl: row.teacher_avatar_url ?? null,
      school: row.teacher_school ?? '',
      title: row.teacher_title ?? '',
      rating: row.teacher_rating ?? null
    },
    title: row.title,
    summary: row.summary,
    description: row.description,
    level: row.level,
    category: row.category,
    coverFileId: row.cover_file_id ?? null,
    coverUrl: row.cover_file_id
      ? `/api/v1/files/${row.cover_file_id}/content`
      : (row.cover_url ?? null),
    durationMinutes: row.duration_minutes,
    priceCents: row.price_cents,
    capacity: row.capacity,
    status: row.status,
    rejectionReason: row.rejection_reason ?? null,
    publishedAt: row.published_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export function reviewFromRow(row) {
  if (!row) return null

  return {
    id: row.id,
    courseId: row.course_id,
    reviewerId: row.reviewer_id,
    decision: row.decision,
    note: row.review_note,
    createdAt: row.created_at
  }
}

function hasAuthenticationCredential(request) {
  return Boolean(
    request.cookies?.[SESSION_COOKIE_NAME] || request.headers.authorization
  )
}

function optionalAuthentication(app) {
  return async (request, reply) => {
    if (typeof app.resolveOptionalAuth === 'function') {
      await app.resolveOptionalAuth(request, reply)
      return
    }
    if (hasAuthenticationCredential(request)) {
      await app.authenticate(request, reply)
    }
  }
}

async function findCourse(db, courseId) {
  return await db
    .prepare(`${courseSelect} WHERE c.id = ? LIMIT 1`)
    .get(courseId)
}

async function isOwnedCourseCoverFile(db, coverFileId, ownerId) {
  if (coverFileId === null || coverFileId === undefined) return true

  const file = await db
    .prepare(
      `SELECT id, owner_id, category
       FROM files
       WHERE id = ?
       FOR UPDATE`
    )
    .get(coverFileId)
  return file?.owner_id === ownerId && file.category === 'course_cover'
}

function canReadUnpublishedCourse(request, course) {
  const user = request.auth?.user
  if (!user) return false
  if (user.role === 'administrator') return true

  return user.role === 'teacher' && user.id === course.teacher_id
}

function isPubliclyVisibleCourse(course) {
  return (
    course.status === 'published' &&
    course.teacher_account_status === 'active' &&
    Boolean(course.teacher_verified_at)
  )
}

export async function courseRoutes(app) {
  const db = app.db
  if (!db) {
    throw new Error('courseRoutes requires app.db')
  }

  app.get(
    '/api/v1/courses',
    { preHandler: optionalAuthentication(app) },
    async (request, reply) => {
      const result = listCoursesQuerySchema.safeParse(request.query ?? {})
      if (!result.success) {
        return validationError(reply, result)
      }

      const { page, pageSize, search, category, level, status } = result.data
      const user = request.auth?.user
      const fallbackEnabled = app.config?.enableCatalogFallback === true

      if (
        fallbackEnabled &&
        (!user || user.role === 'student') &&
        (!status || status === 'published')
      ) {
        let liveItems = []
        try {
          const liveRows = await db
            .prepare(
              `${courseSelect}
               WHERE c.status = 'published'
                 AND u.status = 'active'
                 AND tp.verified_at IS NOT NULL
               ORDER BY COALESCE(c.published_at, c.updated_at) DESC, c.id DESC`
            )
            .all()
          liveItems = liveRows.map(courseFromRow)
        } catch (error) {
          request.log?.warn?.(
            { err: error },
            'Course catalog query failed; using simulated catalog fallback'
          )
        }

        return responseData(
          reply,
          mergeAndFilterCourses(liveItems, result.data, {
            includeSimulated: true
          })
        )
      }

      const where = []
      const parameters = []

      if (!user || user.role === 'student') {
        where.push(
          "c.status = 'published'",
          "u.status = 'active'",
          'tp.verified_at IS NOT NULL'
        )
      } else if (user.role === 'teacher') {
        where.push('c.teacher_id = ?')
        parameters.push(user.id)
        if (status) {
          where.push('c.status = ?')
          parameters.push(status)
        }
      } else if (status) {
        where.push('c.status = ?')
        parameters.push(status)
      }

      if (category) {
        where.push('c.category = ?')
        parameters.push(category)
      }

      if (level && level !== 'all') {
        where.push('c.level = ?')
        parameters.push(level)
      }

      if (search) {
        const pattern = `%${escapeLike(search)}%`
        where.push(
          "(c.title ILIKE ? ESCAPE '\\' OR c.summary ILIKE ? ESCAPE '\\' OR u.display_name ILIKE ? ESCAPE '\\')"
        )
        parameters.push(pattern, pattern, pattern)
      }

      const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
      const total = (
        await db
          .prepare(
            `SELECT COUNT(*) AS count
          FROM courses AS c
          INNER JOIN users AS u ON u.id = c.teacher_id
          LEFT JOIN teacher_profiles AS tp ON tp.user_id = c.teacher_id
          ${whereClause}`
          )
          .get(...parameters)
      ).count
      const items = (
        await db
          .prepare(
            `${courseSelect}
          ${whereClause}
          ORDER BY
            CASE c.status
              WHEN 'pending' THEN 0
              WHEN 'rejected' THEN 1
              WHEN 'draft' THEN 2
              WHEN 'published' THEN 3
              ELSE 4
            END,
            COALESCE(c.published_at, c.updated_at) DESC,
            c.id DESC
          LIMIT ? OFFSET ?`
          )
          .all(...parameters, pageSize, (page - 1) * pageSize)
      ).map(courseFromRow)

      return responseData(reply, {
        items,
        pagination: pagination(page, pageSize, total)
      })
    }
  )

  app.get(
    '/api/v1/courses/:id',
    { preHandler: optionalAuthentication(app) },
    async (request, reply) => {
      const paramsResult = courseIdParamsSchema.safeParse(request.params)
      if (!paramsResult.success) {
        return validationError(reply, paramsResult)
      }

      const fallbackEnabled = app.config?.enableCatalogFallback === true
      const course = await findCourse(db, paramsResult.data.id)
      if (!course) {
        if (fallbackEnabled) {
          const fallback = resolveCourseDetailFallback(paramsResult.data.id, {
            includeSimulated: true
          })
          if (fallback) {
            return responseData(reply, fallback)
          }
        }
        return responseError(reply, 404, '课程不存在')
      }

      if (
        !isPubliclyVisibleCourse(course) &&
        !canReadUnpublishedCourse(request, course)
      ) {
        if (request.auth?.user?.role === 'teacher') {
          return responseError(reply, 403, '没有权限访问该课程')
        }

        return responseError(reply, 404, '课程不存在')
      }

      const data = fallbackEnabled
        ? enrichCourseFromCatalog(courseFromRow(course))
        : courseFromRow(course)
      if (canReadUnpublishedCourse(request, course)) {
        const latestReview = await db
          .prepare(
            `SELECT * FROM course_reviews
            WHERE course_id = ?
            ORDER BY created_at DESC, id DESC
            LIMIT 1`
          )
          .get(course.id)
        data.latestReview = reviewFromRow(latestReview)
      }

      return responseData(reply, data)
    }
  )

  app.post(
    '/api/v1/courses',
    { preHandler: app.requireRole('teacher') },
    async (request, reply) => {
      const result = createCourseSchema.safeParse(unwrapBody(request.body))
      if (!result.success) {
        return validationError(reply, result)
      }

      const input = result.data
      const id = randomUUID()
      const now = new Date().toISOString()
      const create = db.transaction(async () => {
        const coverFileId = input.coverFileId ?? null
        if (
          !(await isOwnedCourseCoverFile(db, coverFileId, request.auth.user.id))
        ) {
          return { error: 'INVALID_COVER_FILE' }
        }

        await db
          .prepare(
            `INSERT INTO courses (
            id, teacher_id, title, summary, description, level, category,
            cover_file_id, duration_minutes, price_cents, capacity, status,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`
          )
          .run(
            id,
            request.auth.user.id,
            input.title,
            input.summary,
            input.description,
            input.level,
            input.category,
            coverFileId,
            input.durationMinutes,
            input.priceCents,
            input.capacity,
            now,
            now
          )
        return { id }
      })
      const outcome = await create()
      if (outcome.error === 'INVALID_COVER_FILE') {
        return responseError(reply, 400, '课程封面文件无效')
      }

      return responseData(
        reply,
        courseFromRow(await findCourse(db, id)),
        '课程草稿已创建',
        201
      )
    }
  )

  app.patch(
    '/api/v1/courses/:id',
    { preHandler: app.requireRole('teacher') },
    async (request, reply) => {
      const paramsResult = courseIdParamsSchema.safeParse(request.params)
      if (!paramsResult.success) {
        return validationError(reply, paramsResult)
      }

      const result = updateCourseSchema.safeParse(unwrapBody(request.body))
      if (!result.success) {
        return validationError(reply, result)
      }

      const update = db.transaction(async () => {
        const course = await db
          .prepare('SELECT * FROM courses WHERE id = ? FOR UPDATE')
          .get(paramsResult.data.id)
        if (!course) return { error: 'NOT_FOUND' }
        if (course.teacher_id !== request.auth.user.id) {
          return { error: 'FORBIDDEN' }
        }
        if (!['draft', 'rejected'].includes(course.status)) {
          return { error: 'IMMUTABLE', currentStatus: course.status }
        }
        if (
          result.data.coverFileId !== undefined &&
          !(await isOwnedCourseCoverFile(
            db,
            result.data.coverFileId,
            request.auth.user.id
          ))
        ) {
          return { error: 'INVALID_COVER_FILE' }
        }

        const columnMap = {
          title: 'title',
          summary: 'summary',
          description: 'description',
          level: 'level',
          category: 'category',
          coverFileId: 'cover_file_id',
          durationMinutes: 'duration_minutes',
          priceCents: 'price_cents',
          capacity: 'capacity'
        }
        const assignments = []
        const values = []

        for (const [field, column] of Object.entries(columnMap)) {
          if (result.data[field] !== undefined) {
            assignments.push(`${column} = ?`)
            values.push(result.data[field])
          }
        }
        if (result.data.coverFileId !== undefined) {
          assignments.push('cover_url = NULL')
        }

        assignments.push('updated_at = ?')
        values.push(new Date().toISOString(), course.id)
        await db
          .prepare(`UPDATE courses SET ${assignments.join(', ')} WHERE id = ?`)
          .run(...values)
        return { courseId: course.id }
      })
      const outcome = await update()
      if (outcome.error === 'NOT_FOUND') {
        return responseError(reply, 404, '课程不存在')
      }
      if (outcome.error === 'FORBIDDEN') {
        return responseError(reply, 403, '只能修改自己的课程')
      }
      if (outcome.error === 'IMMUTABLE') {
        return responseError(reply, 409, '当前状态不允许修改课程', {
          currentStatus: outcome.currentStatus,
          allowedStatuses: ['draft', 'rejected']
        })
      }
      if (outcome.error === 'INVALID_COVER_FILE') {
        return responseError(reply, 400, '课程封面文件无效')
      }

      return responseData(
        reply,
        courseFromRow(await findCourse(db, outcome.courseId)),
        '课程已更新'
      )
    }
  )

  app.post(
    '/api/v1/courses/:id/submit',
    { preHandler: app.requireRole('teacher') },
    async (request, reply) => {
      const paramsResult = courseIdParamsSchema.safeParse(request.params)
      if (!paramsResult.success) {
        return validationError(reply, paramsResult)
      }

      const course = await findCourse(db, paramsResult.data.id)
      if (!course) {
        return responseError(reply, 404, '课程不存在')
      }
      if (course.teacher_id !== request.auth.user.id) {
        return responseError(reply, 403, '只能提交自己的课程')
      }
      if (!['draft', 'rejected'].includes(course.status)) {
        return responseError(reply, 409, '当前状态不允许提交审核', {
          currentStatus: course.status,
          allowedStatuses: ['draft', 'rejected']
        })
      }

      const verifiedTeacher = await db
        .prepare(
          `SELECT 1
           FROM teacher_profiles
           WHERE user_id = ? AND verified_at IS NOT NULL
           LIMIT 1`
        )
        .get(request.auth.user.id)
      if (!verifiedTeacher) {
        return responseError(
          reply,
          409,
          '教师身份通过平台认证后才能提交课程审核',
          {
            verificationStatus: 'pending'
          }
        )
      }

      const submittedAt = new Date().toISOString()
      const auditId = randomUUID()
      const notifyAdministrators = db.transaction(async () => {
        const updated = await db
          .prepare(
            `UPDATE courses
            SET status = 'pending', rejection_reason = NULL, updated_at = ?
            WHERE id = ? AND teacher_id = ? AND status IN ('draft', 'rejected')`
          )
          .run(submittedAt, course.id, request.auth.user.id)

        if (updated.changes !== 1) {
          throw new Error('COURSE_STATE_CHANGED')
        }

        await db
          .prepare(
            `INSERT INTO audit_logs (
            id, actor_id, action, entity_type, entity_id, details_json,
            request_id, ip_address, user_agent, created_at
          ) VALUES (?, ?, 'course.submitted', 'course', ?, ?, ?, ?, ?, ?)`
          )
          .run(
            auditId,
            request.auth.user.id,
            course.id,
            JSON.stringify({
              previousStatus: course.status,
              nextStatus: 'pending'
            }),
            request.id ?? null,
            request.ip ?? null,
            request.headers['user-agent'] ?? null,
            submittedAt
          )

        const administrators = await db
          .prepare(
            "SELECT id FROM users WHERE role = 'administrator' AND status = 'active'"
          )
          .all()
        const insertNotification = db.prepare(
          `INSERT INTO notifications (
            id, user_id, type, title, body, resource_type, resource_id, link,
            dedupe_key, created_at
          ) VALUES (?, ?, 'course.submitted', ?, ?, 'course', ?, ?, ?, ?)`
        )

        for (const administrator of administrators) {
          const notificationId = randomUUID()
          await insertNotification.run(
            notificationId,
            administrator.id,
            '有新课程待审核',
            `课程「${course.title}」已提交审核。`,
            course.id,
            `/administrator/auditCenter?courseId=${course.id}`,
            `course:${course.id}:submitted:${auditId}:${administrator.id}`,
            submittedAt
          )
        }
      })

      try {
        await notifyAdministrators()
      } catch (error) {
        if (error?.message === 'COURSE_STATE_CHANGED') {
          return responseError(reply, 409, '课程状态已变化，请刷新后重试')
        }
        throw error
      }

      return responseData(
        reply,
        courseFromRow(await findCourse(db, course.id)),
        '课程已提交审核'
      )
    }
  )

  app.post(
    '/api/v1/courses/:id/archive',
    { preHandler: app.requireRole('teacher', 'administrator') },
    async (request, reply) => {
      const paramsResult = courseIdParamsSchema.safeParse(request.params)
      if (!paramsResult.success) {
        return validationError(reply, paramsResult)
      }

      const archivedAt = new Date().toISOString()
      const archive = db.transaction(async () => {
        const course = await db
          .prepare('SELECT * FROM courses WHERE id = ? FOR UPDATE')
          .get(paramsResult.data.id)
        if (!course) return { error: 'NOT_FOUND' }
        if (
          request.auth.user.role === 'teacher' &&
          course.teacher_id !== request.auth.user.id
        ) {
          return { error: 'FORBIDDEN' }
        }
        if (course.status !== 'published') {
          return { error: 'INVALID_STATE', currentStatus: course.status }
        }

        const updated = await db
          .prepare(
            `UPDATE courses
             SET status = 'archived', published_at = NULL, updated_at = ?
             WHERE id = ? AND status = 'published'`
          )
          .run(archivedAt, course.id)
        if (updated.changes !== 1) {
          return { error: 'STATE_CHANGED' }
        }

        await db
          .prepare(
            `INSERT INTO audit_logs (
              id, actor_id, action, entity_type, entity_id, details_json,
              request_id, ip_address, user_agent, created_at
            ) VALUES (?, ?, 'course.archived', 'course', ?, ?, ?, ?, ?, ?)`
          )
          .run(
            randomUUID(),
            request.auth.user.id,
            course.id,
            JSON.stringify({
              previousStatus: 'published',
              nextStatus: 'archived'
            }),
            request.id ?? null,
            request.ip ?? null,
            request.headers['user-agent'] ?? null,
            archivedAt
          )

        return { courseId: course.id }
      })

      const outcome = await archive()
      if (outcome.error === 'NOT_FOUND') {
        return responseError(reply, 404, '课程不存在')
      }
      if (outcome.error === 'FORBIDDEN') {
        return responseError(reply, 403, '只能归档自己的课程')
      }
      if (outcome.error === 'INVALID_STATE') {
        return responseError(reply, 409, '只有已发布状态的课程可以归档', {
          currentStatus: outcome.currentStatus,
          requiredStatus: 'published'
        })
      }
      if (outcome.error === 'STATE_CHANGED') {
        return responseError(reply, 409, '课程状态已变化，请刷新后重试')
      }

      return responseData(
        reply,
        { course: courseFromRow(await findCourse(db, outcome.courseId)) },
        '课程已归档'
      )
    }
  )

  app.delete(
    '/api/v1/courses/:id',
    { preHandler: app.requireRole('teacher') },
    async (request, reply) => {
      const paramsResult = courseIdParamsSchema.safeParse(request.params)
      if (!paramsResult.success) {
        return validationError(reply, paramsResult)
      }

      const deletedAt = new Date().toISOString()
      const remove = db.transaction(async () => {
        const course = await db
          .prepare('SELECT * FROM courses WHERE id = ? FOR UPDATE')
          .get(paramsResult.data.id)
        if (!course) return { error: 'NOT_FOUND' }
        if (course.teacher_id !== request.auth.user.id) {
          return { error: 'FORBIDDEN' }
        }
        if (!['draft', 'rejected'].includes(course.status)) {
          return { error: 'INVALID_STATE', currentStatus: course.status }
        }

        const appointmentsCount = Number(
          (
            await db
              .prepare(
                'SELECT COUNT(*) AS count FROM appointments WHERE course_id = ?'
              )
              .get(course.id)
          ).count
        )
        const assignmentsCount = Number(
          (
            await db
              .prepare(
                'SELECT COUNT(*) AS count FROM assignments WHERE course_id = ?'
              )
              .get(course.id)
          ).count
        )
        const submissionsCount = Number(
          (
            await db
              .prepare(
                `SELECT COUNT(*) AS count
                 FROM submissions AS s
                 INNER JOIN assignments AS a ON a.id = s.assignment_id
                 WHERE a.course_id = ?`
              )
              .get(course.id)
          ).count
        )

        if (
          appointmentsCount > 0 ||
          assignmentsCount > 0 ||
          submissionsCount > 0
        ) {
          return {
            error: 'HAS_REFERENCES',
            appointmentsCount,
            assignmentsCount,
            submissionsCount
          }
        }

        if (course.cover_file_id) {
          await db
            .prepare('UPDATE courses SET cover_file_id = NULL WHERE id = ?')
            .run(course.id)
        }

        await db.prepare('DELETE FROM courses WHERE id = ?').run(course.id)

        await db
          .prepare(
            `INSERT INTO audit_logs (
              id, actor_id, action, entity_type, entity_id, details_json,
              request_id, ip_address, user_agent, created_at
            ) VALUES (?, ?, 'course.deleted', 'course', ?, ?, ?, ?, ?, ?)`
          )
          .run(
            randomUUID(),
            request.auth.user.id,
            course.id,
            JSON.stringify({
              previousStatus: course.status,
              title: course.title
            }),
            request.id ?? null,
            request.ip ?? null,
            request.headers['user-agent'] ?? null,
            deletedAt
          )

        return { deletedId: course.id }
      })

      const outcome = await remove()
      if (outcome.error === 'NOT_FOUND') {
        return responseError(reply, 404, '课程不存在')
      }
      if (outcome.error === 'FORBIDDEN') {
        return responseError(reply, 403, '只能删除自己的课程')
      }
      if (outcome.error === 'INVALID_STATE') {
        return responseError(reply, 409, '只有草稿或已驳回状态的课程可以删除', {
          currentStatus: outcome.currentStatus,
          allowedStatuses: ['draft', 'rejected']
        })
      }
      if (outcome.error === 'HAS_REFERENCES') {
        return responseError(reply, 409, '课程已关联预约或作业记录，无法删除', {
          appointmentsCount: outcome.appointmentsCount,
          assignmentsCount: outcome.assignmentsCount,
          submissionsCount: outcome.submissionsCount
        })
      }

      return responseData(reply, { deletedId: outcome.deletedId }, '课程已删除')
    }
  )
}

export default courseRoutes
