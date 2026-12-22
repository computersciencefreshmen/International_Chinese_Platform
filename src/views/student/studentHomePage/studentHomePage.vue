<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowRight,
  Calendar,
  Clock,
  Document,
  Refresh,
  User,
  VideoCamera
} from '@element-plus/icons-vue'

import {
  cancelAppointment,
  getAppointments,
  getCourseAssignments,
  getCourses,
  getTeachers
} from '@/api/platform'
import { useUserStore } from '@/stores'
import BookingLedger from './BookingLedger.vue'

const router = useRouter()
const userStore = useUserStore()
const { locale, t } = useI18n()
const { t: lt } = useI18n({
  useScope: 'local',
  inheritLocale: true,
  messages: {
    zh: {
      upcomingSummary: '共 {confirmed} 节已确认课程 · {pending} 条待回复',
      pendingSummary: '{count} 项待完成作业',
      viewAllAssignments: '查看全部作业'
    },
    en: {
      upcomingSummary: '{confirmed} confirmed upcoming · {pending} pending',
      pendingSummary: '{count} assignments to complete',
      viewAllAssignments: 'All assignments'
    }
  }
})

const appointments = ref([])
const assignments = ref([])
const recommendedTeachers = ref([])
const recommendedCourses = ref([])
const scheduleLoading = ref(true)
const assignmentsLoading = ref(true)
const teachersLoading = ref(true)
const coursesLoading = ref(true)
const scheduleError = ref('')
const assignmentsError = ref('')
const assignmentsPartialError = ref('')
const teachersError = ref('')
const coursesError = ref('')
const cancellingId = ref(null)
const bookingsOpen = ref(false)
const bookingRevision = ref(0)

const profile = computed(() => userStore.profile || {})
const firstName = computed(
  () => profile.value.displayName || t('studentHome.learner')
)
const dateLocale = computed(() => (locale.value === 'zh' ? 'zh-CN' : 'en-US'))
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

const formatDate = (value, options) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return t('studentHome.common.notAvailable')
  return new Intl.DateTimeFormat(dateLocale.value, options).format(date)
}

const formatLessonTime = (value) =>
  formatDate(value, {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })

const formatDueDate = (value) =>
  value
    ? formatDate(value, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : t('studentHome.assignments.noDeadline')

const formatCurrency = (cents) => {
  if (!Number.isFinite(Number(cents)) || Number(cents) <= 0) {
    return t('studentHome.common.priceOnRequest')
  }
  return new Intl.NumberFormat(dateLocale.value, {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(Number(cents) / 100)
}

const CATEGORY_MAP = {
  综合汉语: 'courseCreate.categories.general',
  生活口语: 'courseCreate.categories.daily',
  'HSK 备考': 'courseCreate.categories.hsk',
  商务汉语: 'courseCreate.categories.business',
  文化口语: 'courseCreate.categories.culture',
  语音声调: 'courseCreate.categories.pronunciation',
  青少与考试: 'courseCreate.categories.youth',
  语法精讲: 'courseCreate.categories.grammar'
}

const categoryLabel = (value) =>
  CATEGORY_MAP[value]
    ? t(CATEGORY_MAP[value])
    : value || t('studentHome.courses.categoryFallback')

const todayLabel = computed(() =>
  new Intl.DateTimeFormat(dateLocale.value, {
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  }).format(new Date())
)

const futureAppointments = computed(() => {
  const now = Date.now()
  return appointments.value
    .filter((item) => {
      const endpoint = Date.parse(item.scheduledEnd || item.scheduledStart)
      return (
        ['pending', 'accepted'].includes(item.status) &&
        Number.isFinite(endpoint) &&
        endpoint > now
      )
    })
    .sort(
      (left, right) =>
        Date.parse(left.scheduledStart) - Date.parse(right.scheduledStart)
    )
})

const nextConfirmedLesson = computed(
  () =>
    futureAppointments.value.find((item) => item.status === 'accepted') || null
)
const confirmedUpcomingCount = computed(
  () =>
    futureAppointments.value.filter((item) => item.status === 'accepted').length
)
const pendingRequests = computed(() =>
  futureAppointments.value.filter((item) => item.status === 'pending')
)
const pendingAssignments = computed(() => {
  const now = Date.now()
  return assignments.value
    .filter((item) => {
      const submissionStatus = item.submission?.status
      const dueAt = item.dueAt ? Date.parse(item.dueAt) : null
      return (
        !['submitted', 'graded'].includes(submissionStatus) &&
        (dueAt === null || (Number.isFinite(dueAt) && dueAt > now))
      )
    })
    .sort((left, right) => {
      if (!left.dueAt && !right.dueAt) return 0
      if (!left.dueAt) return 1
      if (!right.dueAt) return -1
      return Date.parse(left.dueAt) - Date.parse(right.dueAt)
    })
})
const nextAssignment = computed(() => pendingAssignments.value[0] || null)
const coreLoading = computed(
  () => scheduleLoading.value || assignmentsLoading.value
)

const primaryAction = computed(() => {
  const lesson = nextConfirmedLesson.value
  if (lesson?.classroom) {
    return {
      kind: 'classroom',
      icon: VideoCamera,
      eyebrow: t('studentHome.focus.lessonEyebrow'),
      title: t('studentHome.focus.lessonTitle', {
        topic: lesson.topic || t('studentHome.appointments.defaultTopic')
      }),
      description: t('studentHome.focus.lessonDescription', {
        teacher:
          lesson.teacher?.displayName ||
          t('studentHome.common.teacherFallback'),
        time: formatLessonTime(lesson.scheduledStart)
      }),
      label: t('studentHome.actions.enterClassroom'),
      payload: lesson
    }
  }
  if (nextAssignment.value) {
    return {
      kind: 'assignment',
      icon: Document,
      eyebrow: t('studentHome.focus.assignmentEyebrow'),
      title: t('studentHome.focus.assignmentTitle', {
        title:
          nextAssignment.value.title ||
          t('studentHome.assignments.defaultTitle')
      }),
      description: t('studentHome.focus.assignmentDescription', {
        course:
          nextAssignment.value.course?.title ||
          t('studentHome.assignments.courseFallback'),
        due: formatDueDate(nextAssignment.value.dueAt)
      }),
      label: t('studentHome.actions.continueAssignment'),
      payload: nextAssignment.value
    }
  }
  const request = pendingRequests.value[0]
  if (request) {
    return {
      kind: 'request',
      icon: Clock,
      eyebrow: t('studentHome.focus.requestEyebrow'),
      title: t('studentHome.focus.requestTitle'),
      description: t('studentHome.focus.requestDescription', {
        teacher:
          request.teacher?.displayName ||
          t('studentHome.common.teacherFallback'),
        time: formatLessonTime(request.scheduledStart)
      }),
      label: t('studentHome.actions.viewTeacher'),
      payload: request
    }
  }
  return {
    kind: 'discover',
    icon: User,
    eyebrow: t('studentHome.focus.discoverEyebrow'),
    title: t('studentHome.focus.discoverTitle'),
    description: t('studentHome.focus.discoverDescription'),
    label: t('studentHome.actions.findTeacher'),
    payload: null
  }
})

const appointmentStatusLabel = (status) =>
  t(
    {
      pending: 'studentHome.appointments.status.pending',
      accepted: 'studentHome.appointments.status.accepted',
      rejected: 'studentHome.appointments.status.rejected',
      cancelled: 'studentHome.appointments.status.cancelled',
      completed: 'studentHome.appointments.status.completed'
    }[status] || 'studentHome.appointments.status.unknown'
  )

const loadAllAppointmentsByStatus = async (status, from) => {
  const collected = []
  let page = 1
  let totalPages = 1

  while (page <= totalPages && page <= 10) {
    const result = await getAppointments({
      page,
      pageSize: 50,
      status,
      from
    })
    const items = result?.items ?? []
    collected.push(...items.filter((item) => item.status === status))
    totalPages = Number(result?.pagination?.totalPages || 0)
    if (!items.length) break
    page += 1
  }

  return collected
}

const loadSchedule = async () => {
  scheduleLoading.value = true
  scheduleError.value = ''
  try {
    const from = new Date().toISOString()
    const [confirmed, pending] = await Promise.all([
      loadAllAppointmentsByStatus('accepted', from),
      loadAllAppointmentsByStatus('pending', from)
    ])
    appointments.value = [...confirmed, ...pending]
  } catch {
    appointments.value = []
    scheduleError.value = t('studentHome.errors.schedule')
  } finally {
    scheduleLoading.value = false
  }
}

let assignmentsRequestPromise = null

const loadAllPublishedCourses = async () => {
  const allCourses = []
  let page = 1
  let totalPages = 1

  while (page <= totalPages && page <= 20) {
    const result = await getCourses({ page, pageSize: 50 })
    const items = result?.items ?? []
    allCourses.push(...items)
    totalPages = Number(result?.pagination?.totalPages || 0)
    if (!items.length) break
    page += 1
  }

  return allCourses
}

const loadAssignments = () => {
  if (assignmentsRequestPromise) return assignmentsRequestPromise

  assignmentsLoading.value = true
  assignmentsError.value = ''
  assignmentsPartialError.value = ''

  assignmentsRequestPromise = (async () => {
    try {
      const allCourses = await loadAllPublishedCourses()
      const visibleCourses = allCourses.filter(
        (course) => course && course.isSimulated !== true
      )
      if (!visibleCourses.length) {
        assignments.value = []
        return
      }

      const results = await Promise.allSettled(
        visibleCourses.map((course) => getCourseAssignments(course.id))
      )
      const fulfilledCount = results.filter(
        (item) => item.status === 'fulfilled'
      ).length
      if (!fulfilledCount) {
        throw new Error('No assignment source could be loaded')
      }
      if (fulfilledCount < results.length) {
        assignmentsPartialError.value = t(
          'studentHome.errors.assignmentsPartial'
        )
      }

      assignments.value = results.flatMap((item, index) =>
        item.status === 'fulfilled'
          ? (item.value?.items ?? []).map((assignment) => ({
              ...assignment,
              course: visibleCourses[index]
            }))
          : []
      )
    } catch {
      assignments.value = []
      assignmentsError.value = t('studentHome.errors.assignments')
    } finally {
      assignmentsLoading.value = false
      assignmentsRequestPromise = null
    }
  })()

  return assignmentsRequestPromise
}

const loadTeachers = async () => {
  teachersLoading.value = true
  teachersError.value = ''
  try {
    const result = await getTeachers({ page: 1, pageSize: 3 })
    recommendedTeachers.value = result?.items ?? []
  } catch {
    recommendedTeachers.value = []
    teachersError.value = t('studentHome.errors.teachers')
  } finally {
    teachersLoading.value = false
  }
}

const loadCourses = async () => {
  coursesLoading.value = true
  coursesError.value = ''
  try {
    const result = await getCourses({ page: 1, pageSize: 3 })
    recommendedCourses.value = result?.items ?? []
  } catch {
    recommendedCourses.value = []
    coursesError.value = t('studentHome.errors.courses')
  } finally {
    coursesLoading.value = false
  }
}

const loadDashboard = () =>
  Promise.allSettled([
    loadSchedule(),
    loadAssignments(),
    loadTeachers(),
    loadCourses()
  ])

const openTeacher = (teacherId) => {
  if (teacherId) {
    router.push({ name: 'publicTeacherDetail', params: { teacherId } })
  }
}
const openCourse = (courseId) => {
  if (courseId) {
    router.push({ name: 'publicCourseDetail', params: { courseId } })
  }
}
const openAssignment = (assignment) =>
  router.push({
    name: 'homeWork',
    query: {
      courseId: assignment.courseId || assignment.course?.id,
      assignmentId: assignment.id
    }
  })
const enterClassroom = (appointment) => {
  if (appointment.classroom?.id) {
    router.push({
      name: 'liveClass',
      query: { classroomId: appointment.classroom.id }
    })
  }
}

const runPrimaryAction = () => {
  const action = primaryAction.value
  if (action.kind === 'classroom') return enterClassroom(action.payload)
  if (action.kind === 'assignment') return openAssignment(action.payload)
  if (action.kind === 'request') {
    return openTeacher(action.payload.teacher?.id || action.payload.teacherId)
  }
  router.push({ name: 'publicTeachers' })
}

const cancelBooking = async (appointment) => {
  try {
    await ElMessageBox.confirm(
      t('studentHome.appointments.cancelConfirm', {
        topic: appointment.topic || t('studentHome.appointments.defaultTopic')
      }),
      t('studentHome.appointments.cancelTitle'),
      {
        type: 'warning',
        confirmButtonText: t('studentHome.actions.confirmCancel'),
        cancelButtonText: t('studentHome.actions.keepBooking')
      }
    )
  } catch {
    return
  }

  cancellingId.value = appointment.id
  try {
    await cancelAppointment(appointment.id)
    bookingRevision.value++
    ElMessage.success(t('studentHome.messages.cancelled'))
    await loadSchedule()
  } catch {
    ElMessage.error(t('studentHome.errors.cancel'))
  } finally {
    cancellingId.value = null
  }
}

onMounted(loadDashboard)
</script>

<template>
  <div class="student-home">
    <header class="page-intro">
      <div>
        <p class="eyebrow">{{ todayLabel }}</p>
        <h1>{{ t('studentHome.header.title', { name: firstName }) }}</h1>
        <p class="page-lead">{{ t('studentHome.header.lead') }}</p>
      </div>
      <p class="timezone-note">
        <Clock aria-hidden="true" />
        {{ t('studentHome.header.timezone', { timezone: timeZone }) }}
      </p>
    </header>

    <section
      class="focus-card"
      aria-labelledby="today-focus-title"
      :aria-busy="coreLoading"
    >
      <div class="focus-decoration" aria-hidden="true">
        <span>{{ t('studentHome.focus.seal') }}</span>
      </div>
      <div v-if="coreLoading" class="focus-loading">
        <span class="skeleton-line skeleton-line--short"></span>
        <span class="skeleton-line skeleton-line--title"></span>
        <span class="skeleton-line"></span>
        <span class="skeleton-button"></span>
      </div>
      <div v-else class="focus-copy">
        <p class="eyebrow eyebrow--light">{{ primaryAction.eyebrow }}</p>
        <h2 id="today-focus-title">{{ primaryAction.title }}</h2>
        <p>{{ primaryAction.description }}</p>
        <button type="button" class="primary-action" @click="runPrimaryAction">
          <component :is="primaryAction.icon" aria-hidden="true" />
          <span>{{ primaryAction.label }}</span>
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </section>

    <div class="learning-grid">
      <section class="panel" aria-labelledby="next-lesson-title">
        <header class="panel-header">
          <div>
            <p class="eyebrow">{{ t('studentHome.appointments.eyebrow') }}</p>
            <h2 id="next-lesson-title">
              {{ t('studentHome.appointments.title') }}
            </h2>
          </div>
          <button
            type="button"
            class="text-action"
            @click="bookingsOpen = true"
          >
            <Calendar aria-hidden="true" />
            {{ t('studentHome.appointments.allBookings') }}
          </button>
        </header>

        <div v-if="scheduleLoading" class="resource-loading" aria-live="polite">
          <span class="skeleton-line skeleton-line--short"></span>
          <span class="skeleton-line skeleton-line--title"></span>
          <span class="skeleton-line"></span>
        </div>
        <div v-else-if="scheduleError" class="resource-state" role="alert">
          <p>{{ scheduleError }}</p>
          <button type="button" class="text-action" @click="loadSchedule">
            <Refresh aria-hidden="true" />
            {{ t('studentHome.actions.retry') }}
          </button>
        </div>

        <template v-else>
          <p
            v-if="confirmedUpcomingCount || pendingRequests.length"
            class="panel-summary"
          >
            {{
              lt('upcomingSummary', {
                confirmed: confirmedUpcomingCount,
                pending: pendingRequests.length
              })
            }}
          </p>
          <article v-if="nextConfirmedLesson" class="lesson-card">
            <div class="lesson-date" aria-hidden="true">
              <strong class="tabular-nums">
                {{
                  formatDate(nextConfirmedLesson.scheduledStart, {
                    day: '2-digit'
                  })
                }}
              </strong>
              <span>
                {{
                  formatDate(nextConfirmedLesson.scheduledStart, {
                    month: 'short'
                  })
                }}
              </span>
            </div>
            <div class="lesson-copy">
              <div class="status-line">
                <span class="status-badge">
                  {{ appointmentStatusLabel(nextConfirmedLesson.status) }}
                </span>
                <span>
                  {{
                    t('studentHome.appointments.minutes', {
                      count: nextConfirmedLesson.durationMinutes
                    })
                  }}
                </span>
              </div>
              <h3>
                {{
                  nextConfirmedLesson.topic ||
                  t('studentHome.appointments.defaultTopic')
                }}
              </h3>
              <p>
                {{
                  nextConfirmedLesson.teacher?.displayName ||
                  t('studentHome.common.teacherFallback')
                }}
                · {{ formatLessonTime(nextConfirmedLesson.scheduledStart) }}
              </p>
            </div>
            <div class="lesson-actions">
              <button
                v-if="nextConfirmedLesson.classroom"
                type="button"
                class="secondary-action"
                @click="enterClassroom(nextConfirmedLesson)"
              >
                <VideoCamera aria-hidden="true" />
                {{ t('studentHome.actions.enterClassroom') }}
              </button>
              <button
                type="button"
                class="quiet-action"
                :disabled="cancellingId === nextConfirmedLesson.id"
                @click="cancelBooking(nextConfirmedLesson)"
              >
                {{
                  cancellingId === nextConfirmedLesson.id
                    ? t('studentHome.actions.cancelling')
                    : t('studentHome.actions.cancelBooking')
                }}
              </button>
            </div>
          </article>
          <div v-else class="resource-state resource-state--empty">
            <span class="state-mark" aria-hidden="true">
              {{ t('studentHome.appointments.emptyMark') }}
            </span>
            <div>
              <h3>{{ t('studentHome.appointments.emptyTitle') }}</h3>
              <p>{{ t('studentHome.appointments.emptyBody') }}</p>
            </div>
            <button
              type="button"
              class="text-action"
              @click="router.push({ name: 'orderTeacher' })"
            >
              {{ t('studentHome.actions.findTeacher') }}
              <ArrowRight aria-hidden="true" />
            </button>
          </div>

          <div v-if="pendingRequests.length" class="request-list">
            <p class="request-heading">
              {{ t('studentHome.appointments.pendingTitle') }}
            </p>
            <article v-for="request in pendingRequests" :key="request.id">
              <div>
                <strong>
                  {{
                    request.topic || t('studentHome.appointments.defaultTopic')
                  }}
                </strong>
                <span>
                  {{
                    request.teacher?.displayName ||
                    t('studentHome.common.teacherFallback')
                  }}
                  · {{ formatLessonTime(request.scheduledStart) }}
                </span>
              </div>
              <button
                type="button"
                class="quiet-action"
                :disabled="cancellingId === request.id"
                @click="cancelBooking(request)"
              >
                {{
                  cancellingId === request.id
                    ? t('studentHome.actions.cancelling')
                    : t('studentHome.actions.cancelBooking')
                }}
              </button>
            </article>
          </div>
        </template>
      </section>

      <section class="panel" aria-labelledby="pending-assignment-title">
        <header class="panel-header">
          <div>
            <p class="eyebrow">{{ t('studentHome.assignments.eyebrow') }}</p>
            <h2 id="pending-assignment-title">
              {{ t('studentHome.assignments.title') }}
            </h2>
          </div>
          <button
            type="button"
            class="text-action"
            @click="router.push({ name: 'homeWork' })"
          >
            <Document aria-hidden="true" />
            {{ lt('viewAllAssignments') }}
          </button>
        </header>
        <div
          v-if="assignmentsLoading"
          class="resource-loading"
          aria-live="polite"
        >
          <span class="skeleton-line skeleton-line--short"></span>
          <span class="skeleton-line skeleton-line--title"></span>
          <span class="skeleton-line"></span>
        </div>
        <div v-else-if="assignmentsError" class="resource-state" role="alert">
          <p>{{ assignmentsError }}</p>
          <button type="button" class="text-action" @click="loadAssignments">
            <Refresh aria-hidden="true" />
            {{ t('studentHome.actions.retry') }}
          </button>
        </div>
        <div v-else-if="pendingAssignments.length" class="assignment-list">
          <p class="panel-summary">
            {{ lt('pendingSummary', { count: pendingAssignments.length }) }}
          </p>
          <div
            v-if="assignmentsPartialError"
            class="resource-state resource-state--partial"
            role="status"
          >
            <p>{{ assignmentsPartialError }}</p>
            <button type="button" class="text-action" @click="loadAssignments">
              <Refresh aria-hidden="true" />
              {{ t('studentHome.actions.retry') }}
            </button>
          </div>
          <button
            v-for="assignment in pendingAssignments.slice(0, 3)"
            :key="assignment.id"
            type="button"
            class="assignment-ticket"
            @click="openAssignment(assignment)"
          >
            <span class="ticket-mark" aria-hidden="true">
              {{
                assignment.submission?.status === 'draft'
                  ? t('studentHome.assignments.draftMark')
                  : t('studentHome.assignments.taskMark')
              }}
            </span>
            <span class="ticket-copy">
              <strong>
                {{
                  assignment.title || t('studentHome.assignments.defaultTitle')
                }}
              </strong>
              <small>
                {{
                  assignment.course?.title ||
                  t('studentHome.assignments.courseFallback')
                }}
              </small>
              <span>
                {{
                  assignment.submission?.status === 'draft'
                    ? t('studentHome.assignments.draft')
                    : t('studentHome.assignments.notStarted')
                }}
                ·
                {{
                  t('studentHome.assignments.due', {
                    date: formatDueDate(assignment.dueAt)
                  })
                }}
              </span>
            </span>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <div v-else class="resource-state resource-state--empty">
          <span class="state-mark" aria-hidden="true">
            {{ t('studentHome.assignments.emptyMark') }}
          </span>
          <div>
            <h3>{{ t('studentHome.assignments.emptyTitle') }}</h3>
            <p>
              {{
                assignmentsPartialError ||
                t('studentHome.assignments.emptyBody')
              }}
            </p>
          </div>
          <button
            v-if="assignmentsPartialError"
            type="button"
            class="text-action"
            @click="loadAssignments"
          >
            <Refresh aria-hidden="true" />
            {{ t('studentHome.actions.retry') }}
          </button>
          <button
            v-else
            type="button"
            class="text-action"
            @click="router.push({ name: 'homeWork' })"
          >
            {{ t('studentHome.actions.openAssignments') }}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>

    <BookingLedger
      v-model="bookingsOpen"
      :revision="bookingRevision"
      :cancelling-id="cancellingId"
      @enter="enterClassroom"
      @cancel="cancelBooking"
    />
    <section class="discovery-section" aria-labelledby="teachers-title">
      <header class="section-header">
        <div>
          <p class="eyebrow">{{ t('studentHome.teachers.eyebrow') }}</p>
          <h2 id="teachers-title">{{ t('studentHome.teachers.title') }}</h2>
          <p>{{ t('studentHome.teachers.lead') }}</p>
        </div>
        <button
          type="button"
          class="text-action"
          @click="router.push({ name: 'orderTeacher' })"
        >
          {{ t('studentHome.actions.viewAllTeachers') }}
          <ArrowRight aria-hidden="true" />
        </button>
      </header>
      <div
        v-if="teachersLoading"
        class="recommendation-grid"
        aria-live="polite"
      >
        <article
          v-for="index in 3"
          :key="index"
          class="recommendation-card recommendation-card--loading"
        >
          <span class="skeleton-avatar"></span>
          <span class="skeleton-line skeleton-line--title"></span>
          <span class="skeleton-line"></span>
        </article>
      </div>
      <div v-else-if="teachersError" class="resource-state" role="alert">
        <p>{{ teachersError }}</p>
        <button type="button" class="text-action" @click="loadTeachers">
          <Refresh aria-hidden="true" />
          {{ t('studentHome.actions.retry') }}
        </button>
      </div>
      <div v-else-if="recommendedTeachers.length" class="recommendation-grid">
        <article
          v-for="teacher in recommendedTeachers"
          :key="teacher.id"
          class="teacher-card"
        >
          <div class="teacher-identity">
            <img
              v-if="teacher.avatarUrl"
              :src="teacher.avatarUrl"
              :alt="
                t('studentHome.teachers.avatarAlt', {
                  name:
                    teacher.displayName ||
                    t('studentHome.common.teacherFallback')
                })
              "
              loading="lazy"
              decoding="async"
            />
            <span v-else class="teacher-seal" aria-hidden="true">
              {{ t('studentHome.teachers.seal') }}
            </span>
            <div>
              <div class="teacher-badges">
                <span class="verified-badge">
                  {{ t('studentHome.teachers.verified') }}
                </span>
                <span
                  v-if="Number(teacher.rating) > 0"
                  class="rating-badge tabular-nums"
                >
                  ★ {{ Number(teacher.rating).toFixed(2) }}
                </span>
              </div>
              <h3>
                {{
                  teacher.displayName || t('studentHome.common.teacherFallback')
                }}
              </h3>
              <p>
                {{
                  [teacher.title, teacher.school].filter(Boolean).join(' · ') ||
                  t('studentHome.teachers.profilePending')
                }}
              </p>
            </div>
          </div>
          <div v-if="teacher.specialties?.length" class="specialty-list">
            <span
              v-for="specialty in teacher.specialties.slice(0, 2)"
              :key="specialty"
            >
              {{ specialty }}
            </span>
          </div>
          <dl>
            <div>
              <dt>{{ t('studentHome.teachers.experience') }}</dt>
              <dd class="tabular-nums">
                {{
                  t('studentHome.teachers.years', {
                    count: teacher.experienceYears
                  })
                }}
              </dd>
            </div>
            <div>
              <dt>{{ t('studentHome.teachers.referenceRate') }}</dt>
              <dd class="tabular-nums">
                {{ formatCurrency(teacher.hourlyRateCents) }}
              </dd>
            </div>
          </dl>
          <button
            type="button"
            class="card-action"
            @click="openTeacher(teacher.id)"
          >
            {{ t('studentHome.actions.viewTeacher') }}
            <ArrowRight aria-hidden="true" />
          </button>
        </article>
      </div>
      <div v-else class="resource-state resource-state--empty">
        <span class="state-mark" aria-hidden="true">
          {{ t('studentHome.teachers.seal') }}
        </span>
        <div>
          <h3>{{ t('studentHome.teachers.emptyTitle') }}</h3>
          <p>{{ t('studentHome.teachers.emptyBody') }}</p>
        </div>
      </div>
    </section>

    <section class="discovery-section" aria-labelledby="courses-title">
      <header class="section-header">
        <div>
          <p class="eyebrow">{{ t('studentHome.courses.eyebrow') }}</p>
          <h2 id="courses-title">{{ t('studentHome.courses.title') }}</h2>
          <p>{{ t('studentHome.courses.lead') }}</p>
        </div>
        <button
          type="button"
          class="text-action"
          @click="router.push({ name: 'onlineCourse' })"
        >
          {{ t('studentHome.actions.viewAllCourses') }}
          <ArrowRight aria-hidden="true" />
        </button>
      </header>
      <div v-if="coursesLoading" class="course-grid" aria-live="polite">
        <article
          v-for="index in 3"
          :key="index"
          class="course-card course-card--loading"
        >
          <span class="skeleton-cover"></span>
          <span class="skeleton-line skeleton-line--title"></span>
          <span class="skeleton-line"></span>
        </article>
      </div>
      <div v-else-if="coursesError" class="resource-state" role="alert">
        <p>{{ coursesError }}</p>
        <button type="button" class="text-action" @click="loadCourses">
          <Refresh aria-hidden="true" />
          {{ t('studentHome.actions.retry') }}
        </button>
      </div>
      <div v-else-if="recommendedCourses.length" class="course-grid">
        <article
          v-for="course in recommendedCourses"
          :key="course.id"
          class="course-card"
        >
          <div class="course-cover">
            <img
              v-if="course.coverUrl"
              :src="course.coverUrl"
              :alt="
                t('studentHome.courses.coverAlt', {
                  title: course.title || t('studentHome.courses.defaultTitle')
                })
              "
              loading="lazy"
              decoding="async"
            />
            <div v-else class="editorial-cover" aria-hidden="true">
              <span>{{ t('studentHome.courses.coverMark') }}</span>
              <i></i>
              <b></b>
            </div>
          </div>
          <div class="course-copy">
            <div class="course-badges">
              <span class="course-category">
                {{ categoryLabel(course.category) }}
              </span>
              <span v-if="course.hskLevel" class="course-hsk">
                {{ course.hskLevel }}
              </span>
            </div>
            <h3>
              {{ course.title || t('studentHome.courses.defaultTitle') }}
            </h3>
            <p>
              {{ course.summary || t('studentHome.courses.summaryPending') }}
            </p>
            <div class="course-meta">
              <span>
                {{
                  course.teacher?.displayName ||
                  t('studentHome.common.teacherFallback')
                }}
              </span>
              <span class="tabular-nums">
                {{
                  t('studentHome.courses.minutes', {
                    count: course.durationMinutes
                  })
                }}
              </span>
              <strong class="tabular-nums">{{
                formatCurrency(course.priceCents)
              }}</strong>
            </div>
            <button
              type="button"
              class="card-action"
              @click="openCourse(course.id)"
            >
              {{ t('studentHome.actions.viewCourse') }}
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
      <div v-else class="resource-state resource-state--empty">
        <span class="state-mark" aria-hidden="true">
          {{ t('studentHome.courses.emptyMark') }}
        </span>
        <div>
          <h3>{{ t('studentHome.courses.emptyTitle') }}</h3>
          <p>{{ t('studentHome.courses.emptyBody') }}</p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.student-home {
  display: grid;
  min-width: 0;
  gap: var(--space-8);
  color: var(--color-ink);
}

.page-intro,
.panel-header,
.section-header,
.teacher-identity,
.status-line,
.lesson-actions,
.course-meta,
.text-action,
.primary-action,
.secondary-action,
.card-action,
.timezone-note {
  display: flex;
  align-items: center;
}

.page-intro {
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-4) var(--space-2) 0;
}

.page-intro > div,
.panel-header > div,
.section-header > div,
.lesson-copy,
.ticket-copy,
.course-copy {
  min-width: 0;
}

.eyebrow {
  margin: 0 0 var(--space-2);
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.eyebrow--light {
  color: color-mix(in srgb, var(--color-paper) 72%, var(--color-gold));
}

.page-intro h1,
.focus-copy h2,
.panel-header h2,
.section-header h2 {
  font-family: var(--font-display);
  font-weight: 700;
  letter-spacing: -0.025em;
}

.page-intro h1 {
  margin: 0;
  font-size: clamp(1.9rem, 4.6vw, 3.1rem);
  line-height: 1.14;
}

.page-lead,
.section-header > div > p:last-child {
  max-width: 46rem;
  margin: var(--space-3) 0 0;
  color: var(--color-ink-muted);
  line-height: 1.65;
}

.timezone-note {
  max-width: 20rem;
  flex: none;
  gap: var(--space-2);
  margin: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  padding: 10px 14px;
  color: var(--color-ink-muted);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  font-size: 0.78rem;
  font-weight: 500;
}

.timezone-note svg,
.panel-header > svg {
  width: 18px;
  flex: none;
}

.focus-card {
  position: relative;
  display: grid;
  min-height: 280px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-gold) 38%, transparent);
  border-radius: var(--radius-xl);
  padding: clamp(26px, 5vw, 52px);
  color: #fffdf8;
  background:
    radial-gradient(
      circle at 86% 18%,
      color-mix(in srgb, var(--color-gold) 24%, transparent),
      transparent 38%
    ),
    linear-gradient(
      125deg,
      var(--color-ink) 0%,
      var(--color-ink-soft) 70%,
      #1d4a46 100%
    );
  box-shadow: var(--shadow-lg);
  isolation: isolate;
}

.focus-card::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  opacity: 0.14;
  background-image:
    linear-gradient(
      90deg,
      transparent 31px,
      color-mix(in srgb, var(--color-paper) 42%, transparent) 32px,
      transparent 33px
    ),
    linear-gradient(
      transparent 31px,
      color-mix(in srgb, var(--color-paper) 42%, transparent) 32px,
      transparent 33px
    );
  background-size: 64px 64px;
  content: '';
  mask-image: linear-gradient(90deg, transparent 20%, black);
}

.focus-copy,
.focus-loading {
  z-index: 1;
  align-self: center;
  max-width: 48rem;
}

.focus-copy h2 {
  max-width: 44rem;
  margin: 0;
  font-size: clamp(1.9rem, 4.4vw, 3.35rem);
  line-height: 1.1;
}

.focus-copy > p:not(.eyebrow) {
  max-width: 42rem;
  margin: var(--space-4) 0 0;
  color: rgba(255, 253, 248, 0.84);
  line-height: 1.65;
}

.focus-decoration {
  position: absolute;
  top: clamp(24px, 4vw, 44px);
  right: clamp(24px, 5vw, 56px);
  display: grid;
  width: 76px;
  height: 76px;
  border: 1.5px solid rgba(255, 253, 248, 0.3);
  border-radius: var(--radius-md);
  color: #fffdf8;
  background: color-mix(in srgb, var(--color-cinnabar) 92%, transparent);
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 700;
  box-shadow: var(--shadow-md);
  place-items: center;
  transform: rotate(4deg);
}

.primary-action,
.secondary-action,
.card-action,
.text-action,
.quiet-action {
  min-height: 44px;
  border: 0;
  font-weight: 600;
  transition:
    transform var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.primary-action {
  width: fit-content;
  gap: var(--space-3);
  margin-top: var(--space-6);
  border-radius: var(--radius-sm);
  padding: 12px 18px 12px 20px;
  color: var(--color-ink);
  background: #fffdf8;
  font-weight: 700;
  box-shadow: var(--shadow-md);
}

.primary-action:hover {
  background: var(--color-paper);
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.primary-action:active,
.secondary-action:active,
.quiet-action:active,
.text-action:active,
.card-action:active {
  transform: scale(0.985);
}

.primary-action svg,
.secondary-action svg,
.card-action svg,
.text-action svg {
  width: 18px;
  height: 18px;
  flex: none;
}

.secondary-action:hover,
.card-action:hover {
  transform: translateY(-1px);
}

.learning-grid {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: var(--space-5);
}

.panel,
.discovery-section {
  min-width: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.panel {
  padding: clamp(20px, 3vw, 28px);
}

.panel-header,
.section-header {
  justify-content: space-between;
  gap: var(--space-4);
}

.panel-header {
  margin-bottom: var(--space-5);
}

.panel-header .text-action {
  white-space: nowrap;
  flex-shrink: 0;
}

.panel-header h2,
.section-header h2 {
  margin: 0;
  font-size: clamp(1.4rem, 2.4vw, 1.9rem);
  line-height: 1.2;
}

.panel-header > svg {
  color: var(--color-jade);
}

.lesson-card {
  display: grid;
  min-width: 0;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--space-4);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-xs);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.lesson-card:hover {
  border-color: var(--color-line-jade);
  box-shadow: var(--shadow-sm);
}

.lesson-date {
  display: grid;
  width: 66px;
  height: 74px;
  border-radius: var(--radius-sm);
  color: #fffdf8;
  background: linear-gradient(
    145deg,
    var(--color-cinnabar),
    var(--color-cinnabar-hover)
  );
  box-shadow: var(--shadow-xs);
  place-content: center;
  text-align: center;
}

.lesson-date strong {
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-weight: 700;
  line-height: 1;
}

.panel-summary {
  margin: 0 0 var(--space-3);
  color: var(--color-ink-muted);
  font-size: 0.8rem;
  font-weight: 600;
}

.lesson-date span {
  display: block;
  margin-top: var(--space-1);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.status-line {
  flex-wrap: wrap;
  gap: var(--space-2);
  color: var(--color-ink-muted);
  font-size: 0.78rem;
}

.status-badge,
.verified-badge,
.rating-badge,
.course-category,
.course-hsk,
.specialty-list span {
  border-radius: var(--radius-pill);
  padding: 4px 10px;
  font-size: 0.75rem;
  font-weight: 700;
}

.teacher-badges,
.course-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.rating-badge,
.course-hsk {
  border: 1px solid rgba(184, 137, 54, 0.34);
  color: var(--color-gold-ink);
  background: var(--color-gold-soft);
}

.status-badge,
.verified-badge {
  border: 1px solid var(--color-line-jade);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
}

.lesson-copy h3 {
  margin: var(--space-2) 0 var(--space-1);
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.lesson-copy p {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.85rem;
}

.lesson-actions {
  grid-column: 1 / -1;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line);
}

.secondary-action {
  gap: var(--space-2);
  border-radius: var(--radius-sm);
  padding: 10px 16px;
  color: #fffdf8;
  background: var(--color-jade);
  box-shadow: 0 2px 8px rgba(36, 94, 83, 0.2);
}

.secondary-action:hover {
  background: var(--color-jade-hover);
}

.quiet-action {
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  padding: 10px 14px;
  color: var(--color-ink-muted);
  background: var(--color-surface);
}

.quiet-action:hover:not(:disabled) {
  border-color: var(--color-cinnabar);
  color: var(--color-cinnabar-hover);
  background: var(--color-danger-soft);
}

.quiet-action:disabled {
  cursor: wait;
  opacity: 0.55;
}

.request-list {
  margin-top: var(--space-5);
  border-top: 1px solid var(--color-line);
  padding-top: var(--space-4);
}

.request-heading {
  margin: 0 0 var(--space-2);
  color: var(--color-ink-muted);
  font-size: 0.78rem;
  font-weight: 700;
}

.request-list article {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) 0;
}

.request-list article + article {
  border-top: 1px dashed var(--color-line);
}

.request-list article > div {
  min-width: 0;
}

.request-list strong,
.request-list span {
  display: block;
  overflow-wrap: anywhere;
}

.request-list span {
  margin-top: var(--space-1);
  color: var(--color-ink-muted);
  font-size: 0.78rem;
}

.assignment-list {
  display: grid;
  gap: var(--space-3);
}

.assignment-ticket {
  display: grid;
  min-width: 0;
  min-height: 76px;
  align-items: center;
  grid-template-columns: 42px minmax(0, 1fr) auto;
  gap: var(--space-3);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  color: inherit;
  text-align: left;
  background: var(--color-paper-soft);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.assignment-ticket:hover {
  border-color: var(--color-line-jade);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}

.assignment-ticket > svg {
  width: 18px;
  color: var(--color-jade);
}

.ticket-mark,
.state-mark {
  display: grid;
  border: 1px solid rgba(179, 66, 52, 0.34);
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  font-family: var(--font-display);
  font-weight: 700;
  place-items: center;
}

.ticket-mark {
  width: 42px;
  height: 42px;
  border-radius: var(--radius-sm);
}

.ticket-copy strong,
.ticket-copy small,
.ticket-copy span {
  display: block;
  overflow-wrap: anywhere;
}

.ticket-copy small {
  margin-top: 2px;
  color: var(--color-ink-soft);
  font-size: 0.8rem;
}

.ticket-copy span {
  margin-top: var(--space-1);
  color: var(--color-ink-muted);
  font-size: 0.75rem;
}

.discovery-section {
  padding: clamp(22px, 4vw, 34px);
}

.section-header {
  margin-bottom: var(--space-6);
}

.text-action,
.card-action {
  gap: var(--space-2);
  color: var(--color-jade);
  background: transparent;
}

.text-action {
  width: fit-content;
  border-radius: var(--radius-sm);
  padding: 8px 12px;
}

.text-action:hover {
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
}

.card-action:hover {
  color: var(--color-jade-hover);
}

.recommendation-grid,
.course-grid {
  display: grid;
  min-width: 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.teacher-card,
.course-card {
  min-width: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-xs);
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base),
    transform var(--transition-base);
}

.teacher-card:hover,
.course-card:hover {
  border-color: var(--color-line-jade);
  box-shadow: var(--shadow-md);
  transform: translateY(-3px);
}

.teacher-card {
  display: flex;
  flex-direction: column;
  padding: var(--space-5);
}

.teacher-identity {
  align-items: flex-start;
  gap: var(--space-3);
}

.teacher-identity img,
.teacher-seal {
  width: 56px;
  height: 56px;
  flex: none;
  border-radius: 50%;
}

.teacher-identity img {
  object-fit: cover;
  border: 1px solid var(--color-line);
}

.teacher-seal {
  display: grid;
  border: 1px solid var(--color-line);
  color: var(--color-cinnabar);
  background: var(--color-paper-tint);
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 700;
  place-items: center;
}

.teacher-identity h3 {
  margin: var(--space-2) 0 0;
  font-family: var(--font-display);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.teacher-identity p {
  margin: var(--space-1) 0 0;
  color: var(--color-ink-muted);
  font-size: 0.8rem;
}

.specialty-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.specialty-list span,
.course-category {
  border: 1px solid rgba(184, 137, 54, 0.34);
  color: var(--color-gold-ink);
  background: var(--color-gold-soft);
}

.teacher-card dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
  margin: auto 0 0;
  padding-top: var(--space-5);
}

.teacher-card dt {
  color: var(--color-ink-muted);
  font-size: 0.75rem;
}

.teacher-card dd {
  margin: var(--space-1) 0 0;
  overflow-wrap: anywhere;
  font-weight: 700;
}

.card-action {
  justify-content: space-between;
  width: 100%;
  margin-top: var(--space-5);
  border-top: 1px solid var(--color-line);
  padding: var(--space-3) 0 0;
}

.course-card {
  overflow: hidden;
}

.course-cover {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--color-paper-warm);
}

.course-cover > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-slow);
}

.course-card:hover .course-cover > img {
  transform: scale(1.04);
}

.editorial-cover {
  position: absolute;
  display: grid;
  inset: 0;
  align-content: center;
  overflow: hidden;
  padding: var(--space-6);
  color: var(--color-surface);
  background: linear-gradient(120deg, var(--color-ink), var(--color-jade));
}

.editorial-cover::before {
  position: absolute;
  top: -35%;
  right: -8%;
  width: 55%;
  height: 170%;
  border-right: 1px solid var(--color-gold);
  border-left: 1px solid color-mix(in srgb, var(--color-gold) 45%, transparent);
  content: '';
  transform: rotate(24deg);
}

.editorial-cover span {
  z-index: 1;
  max-width: 8rem;
  font-family: var(--font-display);
  font-size: clamp(1.3rem, 3vw, 2rem);
  line-height: 1.1;
}

.editorial-cover i,
.editorial-cover b {
  position: absolute;
  right: 18%;
  border: 1px solid color-mix(in srgb, var(--color-paper) 36%, transparent);
  border-radius: 50%;
}

.editorial-cover i {
  width: 70px;
  height: 70px;
}

.editorial-cover b {
  width: 42px;
  height: 42px;
}

.course-copy {
  padding: var(--space-5);
}

.course-copy h3 {
  margin: var(--space-3) 0 var(--space-2);
  font-family: var(--font-display);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.course-copy > p {
  display: -webkit-box;
  min-height: 3.2em;
  margin: 0;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 0.85rem;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.course-meta {
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  margin-top: var(--space-4);
  color: var(--color-ink-muted);
  font-size: 0.78rem;
}

.course-meta strong {
  margin-left: auto;
  color: var(--color-cinnabar);
  font-weight: 700;
}

.resource-state,
.resource-loading,
.recommendation-card--loading,
.course-card--loading {
  border: 1px dashed var(--color-line-strong);
  border-radius: var(--radius-md);
  padding: var(--space-5);
  background: var(--color-paper-tint);
}

.resource-state {
  min-height: 116px;
}

.resource-state p,
.resource-state h3 {
  margin: 0;
}

.resource-state .text-action {
  margin-top: var(--space-3);
}

.resource-state--partial {
  min-height: 0;
  padding: var(--space-3) var(--space-4);
}

.resource-state--partial p {
  font-size: 0.84rem;
  color: var(--color-muted);
}

.resource-state--empty {
  display: grid;
  min-width: 0;
  align-items: center;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--space-4);
}

.resource-state--empty p {
  margin-top: var(--space-1);
  color: var(--color-muted);
  font-size: 0.84rem;
}

.state-mark {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-sm);
}

.resource-loading,
.focus-loading,
.recommendation-card--loading,
.course-card--loading {
  display: grid;
  align-content: center;
  gap: var(--space-3);
}

.skeleton-line,
.skeleton-button,
.skeleton-avatar,
.skeleton-cover {
  display: block;
  background: color-mix(in srgb, var(--color-muted) 12%, transparent);
  animation: pulse 1.4s ease-in-out infinite alternate;
}

.skeleton-line {
  width: 100%;
  height: 12px;
  border-radius: var(--radius-pill);
}

.skeleton-line--short {
  width: 32%;
}

.skeleton-line--title {
  width: 72%;
  height: 24px;
}

.skeleton-button {
  width: 150px;
  height: 44px;
  margin-top: var(--space-3);
  border-radius: var(--radius-sm);
}

.skeleton-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
}

.skeleton-cover {
  aspect-ratio: 16 / 9;
  margin: calc(var(--space-5) * -1) calc(var(--space-5) * -1) 0;
}

@keyframes pulse {
  to {
    opacity: 0.45;
  }
}

@media (max-width: 1024px) {
  .learning-grid {
    grid-template-columns: 1fr;
  }

  .recommendation-grid,
  .course-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .student-home {
    gap: var(--space-5);
  }

  .page-intro,
  .section-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .timezone-note {
    max-width: 100%;
    border-radius: var(--radius-sm);
  }

  .focus-card {
    min-height: 310px;
  }

  .focus-copy {
    padding-top: 52px;
  }

  .focus-decoration {
    top: 20px;
    right: 20px;
    width: 58px;
    height: 58px;
    font-size: 1.1rem;
  }

  .recommendation-grid,
  .course-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .student-home {
    gap: var(--space-4);
  }

  .focus-card {
    min-height: 340px;
    padding: var(--space-5);
  }

  .focus-copy h2 {
    font-size: clamp(1.75rem, 9vw, 2.35rem);
  }

  .primary-action {
    width: 100%;
    justify-content: space-between;
  }

  .lesson-card {
    grid-template-columns: 54px minmax(0, 1fr);
    padding: var(--space-3);
  }

  .lesson-date {
    width: 54px;
    height: 62px;
  }

  .lesson-actions,
  .request-list article {
    align-items: stretch;
    flex-direction: column;
  }

  .lesson-actions > button,
  .request-list .quiet-action {
    width: 100%;
    justify-content: center;
  }

  .assignment-ticket {
    grid-template-columns: 38px minmax(0, 1fr) auto;
    padding-inline: var(--space-2);
  }

  .ticket-mark {
    width: 38px;
    height: 38px;
  }

  .resource-state--partial {
    min-height: 0;
    padding: var(--space-3) var(--space-4);
  }

  .resource-state--partial p {
    font-size: 0.84rem;
    color: var(--color-muted);
  }

  .resource-state--empty {
    align-items: start;
    grid-template-columns: auto minmax(0, 1fr);
  }

  .resource-state--empty .text-action {
    grid-column: 1 / -1;
  }

  .teacher-card dl {
    grid-template-columns: 1fr;
  }

  .course-meta strong {
    width: 100%;
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-line,
  .skeleton-button,
  .skeleton-avatar,
  .skeleton-cover {
    animation: none;
  }

  .primary-action,
  .secondary-action,
  .card-action,
  .text-action,
  .quiet-action,
  .assignment-ticket,
  .lesson-card,
  .teacher-card,
  .course-card,
  .course-cover > img {
    transition: none;
  }
}
</style>
