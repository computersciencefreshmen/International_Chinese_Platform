import { z } from 'zod'

import {
  enrichCourseFromCatalog,
  enrichTeacherFromCatalog,
  mergeAndFilterTeachers,
  resolveTeacherAvailabilityFallback,
  resolveTeacherDetailFallback
} from '../services/catalog-service.js'

const teacherListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  search: z.string().trim().max(100).optional(),
  specialty: z.string().trim().max(80).optional(),
  minRating: z.preprocess((value) => {
    if (value === undefined || value === '') return undefined
    if (typeof value === 'string' && value.trim() === '') return Number.NaN
    return value
  }, z.coerce.number().min(0).max(5).optional()),
  locale: z.enum(['zh', 'en']).optional()
})

const teacherIdParamsSchema = z
  .object({
    id: z.string().trim().uuid('教师 ID 格式不正确')
  })
  .strict()

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&')
}

function responseData(reply, data, message = '操作成功', statusCode = 200) {
  return reply.code(statusCode).send({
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

function parseJsonArray(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return []
  }

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function teacherData(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url ?? null,
    country: row.country ?? null,
    region: row.region ?? null,
    bio: row.bio ?? '',
    school: row.school ?? '',
    title: row.title ?? '',
    experienceYears: Number(row.experience_years ?? 0),
    rating: Number(row.rating ?? 5),
    hourlyRateCents: Number(row.hourly_rate_cents ?? 0),
    specialties: parseJsonArray(row.specialties_json),
    certificates: parseJsonArray(row.certificates_json),
    teachingStyle: parseJsonArray(row.teaching_style_json),
    languages: parseJsonArray(row.languages_json),
    verified: Boolean(row.verified_at),
    verifiedAt: row.verified_at ?? null,
    publishedCourseCount: Number(row.published_course_count ?? 0)
  }
}

function courseData(row) {
  return {
    id: row.id,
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
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

const teacherSelect = `
  SELECT
    u.id,
    u.display_name,
    u.avatar_url,
    u.country,
    u.region,
    u.bio,
    tp.school,
    tp.title,
    tp.experience_years,
    tp.rating,
    tp.hourly_rate_cents,
    tp.specialties_json,
    tp.certificates_json,
    tp.teaching_style_json,
    tp.languages_json,
    tp.verified_at,
    (
      SELECT COUNT(*)
      FROM courses AS c
      WHERE c.teacher_id = u.id AND c.status = 'published'
    ) AS published_course_count
  FROM users AS u
  LEFT JOIN teacher_profiles AS tp ON tp.user_id = u.id
`

export async function teacherRoutes(app) {
  const db = app.db
  if (!db) {
    throw new Error('teacherRoutes requires app.db')
  }

  app.get('/api/v1/teachers', async (request, reply) => {
    const result = teacherListQuerySchema.safeParse(request.query ?? {})
    if (!result.success) {
      return validationError(reply, result)
    }

    const fallbackEnabled = app.config?.enableCatalogFallback === true
    if (fallbackEnabled) {
      let liveItems = []
      try {
        const liveRows = await db
          .prepare(
            `${teacherSelect}
             WHERE u.role = 'teacher'
               AND u.status = 'active'
               AND tp.verified_at IS NOT NULL
             ORDER BY
               COALESCE(tp.rating, 5) DESC,
               COALESCE(tp.experience_years, 0) DESC,
               u.display_name COLLATE NOCASE ASC,
               u.id ASC`
          )
          .all()
        liveItems = liveRows.map(teacherData)
      } catch (error) {
        request.log?.warn?.(
          { err: error },
          'Teacher catalog query failed; using simulated catalog fallback'
        )
      }

      return responseData(
        reply,
        mergeAndFilterTeachers(liveItems, result.data, {
          includeSimulated: true
        })
      )
    }

    const { page, pageSize, search, specialty, minRating } = result.data
    const conditions = [
      "u.role = 'teacher'",
      "u.status = 'active'",
      'tp.verified_at IS NOT NULL'
    ]
    const parameters = []

    if (search) {
      const pattern = `%${escapeLike(search)}%`
      conditions.push(`(
        u.display_name ILIKE ? ESCAPE '\\'
        OR COALESCE(u.bio, '') ILIKE ? ESCAPE '\\'
        OR COALESCE(tp.school, '') ILIKE ? ESCAPE '\\'
        OR COALESCE(tp.title, '') ILIKE ? ESCAPE '\\'
      )`)
      parameters.push(pattern, pattern, pattern, pattern)
    }

    if (specialty) {
      conditions.push(
        "COALESCE(tp.specialties_json, '[]'::jsonb)::text ILIKE ? ESCAPE '\\'"
      )
      parameters.push(`%${escapeLike(specialty)}%`)
    }

    if (minRating !== undefined) {
      conditions.push('COALESCE(tp.rating, 5) >= ?')
      parameters.push(minRating)
    }

    const where = `WHERE ${conditions.join(' AND ')}`
    const total = (
      await db
        .prepare(
          `SELECT COUNT(*) AS count
         FROM users AS u
         LEFT JOIN teacher_profiles AS tp ON tp.user_id = u.id
         ${where}`
        )
        .get(...parameters)
    ).count
    const offset = (page - 1) * pageSize
    const rows = await db
      .prepare(
        `${teacherSelect}
         ${where}
         ORDER BY
           COALESCE(tp.rating, 5) DESC,
           COALESCE(tp.experience_years, 0) DESC,
           u.display_name COLLATE NOCASE ASC,
           u.id ASC
         LIMIT ? OFFSET ?`
      )
      .all(...parameters, pageSize, offset)

    return responseData(reply, {
      items: rows.map(teacherData),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / pageSize)
      }
    })
  })

  app.get('/api/v1/teachers/:id', async (request, reply) => {
    const paramsResult = teacherIdParamsSchema.safeParse(request.params)
    if (!paramsResult.success) {
      return validationError(reply, paramsResult)
    }

    const fallbackEnabled = app.config?.enableCatalogFallback === true
    const teacher = await db
      .prepare(
        `${teacherSelect}
         WHERE u.id = ?
           AND u.role = 'teacher'
           AND u.status = 'active'
           AND tp.verified_at IS NOT NULL
         LIMIT 1`
      )
      .get(paramsResult.data.id)

    if (!teacher) {
      if (fallbackEnabled) {
        const fallback = resolveTeacherDetailFallback(paramsResult.data.id, {
          includeSimulated: true
        })
        if (fallback) {
          return responseData(reply, fallback)
        }
      }
      return responseError(reply, 404, '教师不存在')
    }

    const courses = await db
      .prepare(
        `SELECT
          id, title, summary, description, level, category, cover_url, cover_file_id,
          duration_minutes, price_cents, capacity, published_at,
          created_at, updated_at
        FROM courses
        WHERE teacher_id = ? AND status = 'published'
        ORDER BY published_at DESC, created_at DESC, id ASC`
      )
      .all(teacher.id)

    const baseTeacher = teacherData(teacher)
    const mappedCourses = courses.map(courseData)

    if (fallbackEnabled) {
      return responseData(reply, {
        ...enrichTeacherFromCatalog(baseTeacher),
        courses: mappedCourses.map(enrichCourseFromCatalog)
      })
    }

    return responseData(reply, {
      ...baseTeacher,
      courses: mappedCourses
    })
  })

  app.get('/api/v1/teachers/:id/availability', async (request, reply) => {
    const paramsResult = teacherIdParamsSchema.safeParse(request.params)
    if (!paramsResult.success) {
      return validationError(reply, paramsResult)
    }

    const fallbackEnabled = app.config?.enableCatalogFallback === true
    const teacher = await db
      .prepare(
        `SELECT u.id
         FROM users AS u
         INNER JOIN teacher_profiles AS tp ON tp.user_id = u.id
         WHERE u.id = ?
           AND u.role = 'teacher'
           AND u.status = 'active'
           AND tp.verified_at IS NOT NULL
         LIMIT 1`
      )
      .get(paramsResult.data.id)

    if (!teacher) {
      if (fallbackEnabled) {
        const fallback = resolveTeacherAvailabilityFallback(
          paramsResult.data.id,
          { includeSimulated: true }
        )
        if (fallback) {
          return responseData(reply, fallback)
        }
      }
      return responseError(reply, 404, '教师不存在')
    }

    const rows = await db
      .prepare(
        `SELECT scheduled_start, scheduled_end
         FROM appointments
         WHERE teacher_id = ?
           AND status = 'accepted'
           AND scheduled_end > ?
         ORDER BY scheduled_start ASC, id ASC`
      )
      .all(teacher.id, new Date().toISOString())

    return responseData(reply, {
      teacherId: teacher.id,
      busySlots: rows.map((row) => ({
        start: row.scheduled_start,
        end: row.scheduled_end
      }))
    })
  })
}

export default teacherRoutes
