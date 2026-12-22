import {
  SIMULATED_COURSES,
  SIMULATED_TEACHERS,
  getSimulatedCourseById,
  getSimulatedCoursesForTeacher,
  getSimulatedTeacherBusySlots,
  getSimulatedTeacherById
} from '../data/simulated-catalog.js'

const COURSE_LEVELS = Object.freeze([
  'beginner',
  'elementary',
  'intermediate',
  'advanced',
  'all'
])

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
}

function includesSearch(haystackParts, needle) {
  if (!needle) return true
  const query = normalizeText(needle)
  if (!query) return true

  return haystackParts.some((part) => {
    if (Array.isArray(part)) {
      return part.some((entry) => normalizeText(entry).includes(query))
    }
    return normalizeText(part).includes(query)
  })
}

export function extractTeacherFacets(items = []) {
  const specialties = []
  const seen = new Set()

  for (const teacher of items) {
    const list = Array.isArray(teacher?.specialties) ? teacher.specialties : []
    for (const specialty of list) {
      const cleaned = String(specialty ?? '').trim()
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned)
        specialties.push(cleaned)
      }
    }
  }

  return { specialties }
}

export function extractCourseFacets(items = []) {
  const categories = []
  const seenCategories = new Set()
  const levels = []
  const seenLevels = new Set()

  for (const course of items) {
    const category = String(course?.category ?? '').trim()
    if (category && !seenCategories.has(category)) {
      seenCategories.add(category)
      categories.push(category)
    }

    const level = String(course?.level ?? '').trim()
    if (level && COURSE_LEVELS.includes(level) && !seenLevels.has(level)) {
      seenLevels.add(level)
      levels.push(level)
    }
  }

  return {
    categories,
    levels: COURSE_LEVELS.filter((level) => seenLevels.has(level))
  }
}

export function enrichTeacherFromCatalog(teacher) {
  if (!teacher) return null
  const showcase = getSimulatedTeacherById(teacher.id)
  if (!showcase) return teacher

  return {
    ...teacher,
    headlineZh: teacher.headlineZh ?? showcase.headlineZh,
    headlineEn: teacher.headlineEn ?? showcase.headlineEn,
    bioZh: teacher.bioZh ?? showcase.bioZh,
    bioEn: teacher.bioEn ?? showcase.bioEn,
    accent: teacher.accent ?? showcase.accent,
    completedLessons: teacher.completedLessons ?? showcase.completedLessons,
    achievements: teacher.achievements ?? showcase.achievements,
    sampleLessonPlan: teacher.sampleLessonPlan ?? showcase.sampleLessonPlan
  }
}

export function enrichCourseFromCatalog(course) {
  if (!course) return null
  const showcase = getSimulatedCourseById(course.id)
  if (!showcase) return course

  return {
    ...course,
    coverUrl: course.coverUrl || showcase.coverUrl,
    titleEn: course.titleEn ?? showcase.titleEn,
    summaryEn: course.summaryEn ?? showcase.summaryEn,
    descriptionEn: course.descriptionEn ?? showcase.descriptionEn,
    hskLevel: course.hskLevel ?? showcase.hskLevel,
    textbookAlignment: course.textbookAlignment ?? showcase.textbookAlignment,
    vocabTarget: course.vocabTarget ?? showcase.vocabTarget,
    charTarget: course.charTarget ?? showcase.charTarget,
    lessonsCount: course.lessonsCount ?? showcase.lessonsCount,
    targetAudience: course.targetAudience ?? showcase.targetAudience,
    learningOutcomes: course.learningOutcomes ?? showcase.learningOutcomes,
    syllabus: course.syllabus ?? showcase.syllabus
  }
}

export function mergeTeachers(
  liveItems = [],
  { includeSimulated = true } = {}
) {
  const merged = []
  const seenIds = new Set()

  for (const item of Array.isArray(liveItems) ? liveItems : []) {
    if (!item?.id || seenIds.has(item.id)) continue
    seenIds.add(item.id)
    merged.push(enrichTeacherFromCatalog(item))
  }

  if (includeSimulated) {
    for (const simTeacher of SIMULATED_TEACHERS) {
      if (seenIds.has(simTeacher.id)) continue
      seenIds.add(simTeacher.id)
      merged.push(simTeacher)
    }
  }

  return merged
}

export function mergeCourses(liveItems = [], { includeSimulated = true } = {}) {
  const merged = []
  const seenIds = new Set()

  for (const item of Array.isArray(liveItems) ? liveItems : []) {
    if (!item?.id || seenIds.has(item.id)) continue
    seenIds.add(item.id)
    merged.push(enrichCourseFromCatalog(item))
  }

  if (includeSimulated) {
    for (const simCourse of SIMULATED_COURSES) {
      if (seenIds.has(simCourse.id)) continue
      seenIds.add(simCourse.id)
      merged.push(simCourse)
    }
  }

  return merged
}

export function filterAndPaginateTeachers(items = [], query = {}) {
  const page = Math.max(1, Number.parseInt(query.page ?? 1, 10) || 1)
  const pageSize = Math.min(
    50,
    Math.max(1, Number.parseInt(query.pageSize ?? 12, 10) || 12)
  )
  const search = String(query.search ?? '').trim()
  const specialty = String(query.specialty ?? '').trim()
  const minRating =
    query.minRating !== undefined && query.minRating !== ''
      ? Number(query.minRating)
      : undefined

  const filtered = items.filter((teacher) => {
    if (
      search &&
      !includesSearch(
        [
          teacher.displayName,
          teacher.bio,
          teacher.bioZh,
          teacher.bioEn,
          teacher.headlineZh,
          teacher.headlineEn,
          teacher.school,
          teacher.title,
          teacher.specialties,
          teacher.certificates,
          teacher.languages
        ],
        search
      )
    ) {
      return false
    }

    if (specialty) {
      const specialties = Array.isArray(teacher.specialties)
        ? teacher.specialties
        : []
      const normalizedSpecialty = normalizeText(specialty)
      const hasSpecialty = specialties.some((entry) =>
        normalizeText(entry).includes(normalizedSpecialty)
      )
      if (!hasSpecialty) return false
    }

    if (
      minRating !== undefined &&
      Number.isFinite(minRating) &&
      Number(teacher.rating ?? 5) < minRating
    ) {
      return false
    }

    return true
  })

  const sorted = [...filtered].sort((left, right) => {
    const ratingDiff = Number(right.rating ?? 5) - Number(left.rating ?? 5)
    if (ratingDiff !== 0) return ratingDiff

    const expDiff =
      Number(right.experienceYears ?? 0) - Number(left.experienceYears ?? 0)
    if (expDiff !== 0) return expDiff

    const nameDiff = String(left.displayName ?? '').localeCompare(
      String(right.displayName ?? ''),
      'en',
      { sensitivity: 'base' }
    )
    if (nameDiff !== 0) return nameDiff

    return String(left.id ?? '').localeCompare(String(right.id ?? ''))
  })

  const total = sorted.length
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize)
  const offset = (page - 1) * pageSize

  return {
    items: sorted.slice(offset, offset + pageSize),
    facets: extractTeacherFacets(items),
    pagination: {
      page,
      pageSize,
      total,
      totalPages
    }
  }
}

export function filterAndPaginateCourses(items = [], query = {}) {
  const page = Math.max(1, Number.parseInt(query.page ?? 1, 10) || 1)
  const pageSize = Math.min(
    100,
    Math.max(1, Number.parseInt(query.pageSize ?? 12, 10) || 12)
  )
  const search = String(query.search ?? '').trim()
  const category = String(query.category ?? '').trim()
  const level = String(query.level ?? '').trim()
  const status = String(query.status ?? '').trim()

  const filtered = items.filter((course) => {
    if (status && course.status !== status) {
      return false
    }

    if (category && String(course.category ?? '').trim() !== category) {
      return false
    }

    if (level && level !== 'all' && course.level !== level) {
      return false
    }

    if (
      search &&
      !includesSearch(
        [
          course.title,
          course.titleEn,
          course.summary,
          course.summaryEn,
          course.description,
          course.descriptionEn,
          course.category,
          course.hskLevel,
          course.textbookAlignment,
          course.teacher?.displayName
        ],
        search
      )
    ) {
      return false
    }

    return true
  })

  const sorted = [...filtered].sort((left, right) => {
    const leftSimulated = left.isSimulated === true ? 1 : 0
    const rightSimulated = right.isSimulated === true ? 1 : 0
    if (leftSimulated !== rightSimulated) {
      return leftSimulated - rightSimulated
    }

    const leftTime = Date.parse(left.publishedAt || left.updatedAt || 0) || 0
    const rightTime = Date.parse(right.publishedAt || right.updatedAt || 0) || 0
    if (rightTime !== leftTime) return rightTime - leftTime

    return String(left.id ?? '').localeCompare(String(right.id ?? ''))
  })

  const total = sorted.length
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize)
  const offset = (page - 1) * pageSize

  return {
    items: sorted.slice(offset, offset + pageSize),
    facets: extractCourseFacets(items),
    pagination: {
      page,
      pageSize,
      total,
      totalPages
    }
  }
}

export function mergeAndFilterTeachers(
  liveItems = [],
  query = {},
  options = {}
) {
  const merged = mergeTeachers(liveItems, options)
  return filterAndPaginateTeachers(merged, query)
}

export function mergeAndFilterCourses(
  liveItems = [],
  query = {},
  options = {}
) {
  const merged = mergeCourses(liveItems, options)
  return filterAndPaginateCourses(merged, query)
}

export function resolveTeacherDetailFallback(
  teacherId,
  { includeSimulated = true } = {}
) {
  if (!includeSimulated) return null
  const teacher = getSimulatedTeacherById(teacherId)
  if (!teacher) return null

  return {
    ...teacher,
    courses: getSimulatedCoursesForTeacher(teacherId)
  }
}

export function resolveCourseDetailFallback(
  courseId,
  { includeSimulated = true } = {}
) {
  if (!includeSimulated) return null
  return getSimulatedCourseById(courseId)
}

export function resolveTeacherAvailabilityFallback(
  teacherId,
  { includeSimulated = true, nowMs = Date.now() } = {}
) {
  if (!includeSimulated) return null
  const teacher = getSimulatedTeacherById(teacherId)
  if (!teacher) return null

  return {
    teacherId: teacher.id,
    isSimulated: true,
    busySlots: getSimulatedTeacherBusySlots(teacher.id, nowMs)
  }
}
