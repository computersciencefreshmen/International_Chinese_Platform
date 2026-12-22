<script setup>
import { computed, reactive, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { createAppointment, getTeacher } from '@/api/platform'
import CustomModal from '@/components/basic/CustomModal.vue'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import PublicCourseCard from '@/components/public/PublicCourseCard.vue'
import { usePublicMeta } from '@/components/public/usePublicMeta'
import { useUserStore } from '@/stores'
import request from '@/utils/request'

const availabilityMessages = {
  zh: {
    availability: {
      title: '已被预约时段',
      loading: '正在查看教师近期日程…',
      empty: '近期暂无已确认占用的时段，提交后仍需教师确认。',
      hint: '为避免时间冲突，请避开以上已确认时段。',
      overlapWarning: '所选时间与上方已被预约时段重叠，建议调整开始时间或时长。'
    },
    errors: {
      unverified: '该教师尚未通过平台认证，暂不可预约',
      validation:
        '请检查学习主题、开始时间（需为未来一年内）与课堂时长后再试。',
      rateLimited: '提交过于频繁，请稍候片刻再试。',
      sessionExpired: '登录状态已失效，请重新登录后再发送预约请求。'
    }
  },
  en: {
    availability: {
      title: 'Occupied windows',
      loading: 'Checking upcoming schedule…',
      empty:
        'No upcoming occupied windows listed yet. Requests still require teacher confirmation.',
      hint: 'Choose a time outside these confirmed slots to avoid scheduling conflicts.',
      overlapWarning:
        'Your selected time overlaps an occupied window above. Consider adjusting your start time or duration.'
    },
    errors: {
      unverified:
        'This teacher has not completed platform verification and cannot be booked yet.',
      validation:
        'Check your learning topic, future start time (within 1 year), and duration, then try again.',
      rateLimited:
        'Too many booking requests in a short time. Please wait a moment and try again.',
      sessionExpired:
        'Your session has expired. Sign in again to submit your request.'
    }
  }
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { t, locale } = useI18n()
const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: availabilityMessages
})

const teacher = ref(null)
const status = ref('loading')
const failure = ref('load')
const bookingVisible = ref(false)
const submitting = ref(false)
const bookingState = ref('form')
const bookingError = ref('')
const createdAppointment = ref(null)
const isShowcasePreviewBooking = ref(false)
const busySlots = ref([])
const availabilityStatus = ref('idle')
const durationOptions = [30, 45, 60, 90]

const roleHome = {
  teacher: '/teacher/home',
  administrator: '/administrator/courseDocking'
}

const padDatePart = (value) => String(value).padStart(2, '0')

const toLocalDateTimeValue = (date) =>
  [
    date.getFullYear(),
    '-',
    padDatePart(date.getMonth() + 1),
    '-',
    padDatePart(date.getDate()),
    'T',
    padDatePart(date.getHours()),
    ':',
    padDatePart(date.getMinutes())
  ].join('')

const defaultStart = () => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(10, 0, 0, 0)
  return toLocalDateTimeValue(date)
}

const minimumStart = computed(() => {
  const date = new Date(Date.now() + 15 * 60 * 1000)
  date.setSeconds(0, 0)
  return toLocalDateTimeValue(date)
})

const maximumStart = computed(() => {
  const date = new Date()
  date.setDate(date.getDate() + 366)
  return toLocalDateTimeValue(date)
})

const form = reactive({
  courseId: '',
  topic: '',
  message: '',
  scheduledStart: defaultStart(),
  durationMinutes: 60
})

usePublicMeta(
  'public.teacherDetail.metaTitle',
  'public.teacherDetail.metaDescription'
)

const specialties = computed(() =>
  Array.isArray(teacher.value?.specialties) ? teacher.value.specialties : []
)
const languages = computed(() =>
  Array.isArray(teacher.value?.languages) ? teacher.value.languages : []
)
const teachingStyle = computed(() =>
  Array.isArray(teacher.value?.teachingStyle) ? teacher.value.teachingStyle : []
)
const certificates = computed(() =>
  Array.isArray(teacher.value?.certificates) ? teacher.value.certificates : []
)
const achievements = computed(() =>
  Array.isArray(teacher.value?.achievements) ? teacher.value.achievements : []
)
const sampleLessonPlan = computed(() => {
  const plan = teacher.value?.sampleLessonPlan
  if (Array.isArray(plan)) return plan
  if (plan && typeof plan === 'object') {
    return Array.isArray(plan.steps) ? plan.steps : [plan]
  }
  return []
})
const localizedTitle = computed(() => {
  if (locale.value === 'zh' && teacher.value?.headlineZh) {
    return teacher.value.headlineZh
  }
  if (locale.value === 'en' && teacher.value?.headlineEn) {
    return teacher.value.headlineEn
  }
  return teacher.value?.title || t('public.teacher.profilePending')
})
const localizedBio = computed(() => {
  if (locale.value === 'zh' && teacher.value?.bioZh) {
    return teacher.value.bioZh
  }
  if (locale.value === 'en' && teacher.value?.bioEn) {
    return teacher.value.bioEn
  }
  return teacher.value?.bio || t('public.teacher.bioPending')
})
const formattedRating = computed(() => {
  const score = Number(teacher.value?.rating)
  return Number.isFinite(score) && score > 0 ? score.toFixed(2) : ''
})
const completedLessons = computed(() => {
  const count = Number(teacher.value?.completedLessons)
  return Number.isFinite(count) && count > 0 ? count : 0
})

const courses = computed(() =>
  (Array.isArray(teacher.value?.courses) ? teacher.value.courses : []).map(
    (course) => ({
      ...course,
      teacher: {
        id: teacher.value.id,
        displayName: teacher.value.displayName,
        avatarUrl: teacher.value.avatarUrl,
        school: teacher.value.school,
        title: teacher.value.title
      }
    })
  )
)

const initials = computed(() =>
  String(teacher.value?.displayName || t('public.teacher.unnamed'))
    .trim()
    .slice(0, 1)
    .toUpperCase()
)

const referenceRate = computed(() => {
  const cents = Number(teacher.value?.hourlyRateCents)
  if (!Number.isFinite(cents) || cents <= 0) {
    return t('public.teacher.priceOnRequest')
  }
  return new Intl.NumberFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(cents / 100)
})

const timezone = computed(() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
})

const bookingLabel = computed(() => {
  if (!userStore.isAuthenticated) return t('public.teacherDetail.signInToBook')
  if (userStore.role === 'student')
    return t('public.teacherDetail.requestBooking')
  return t('public.teacherDetail.returnToWorkspace')
})

const bookingDialogTitle = computed(() => {
  if (bookingState.value === 'success') {
    return isShowcasePreviewBooking.value
      ? t('public.booking.showcasePreviewTitle')
      : t('public.booking.successTitle')
  }
  return t('public.booking.dialogTitle')
})

const bookingConfirmLabel = computed(() => {
  if (bookingState.value === 'success') {
    return t('public.booking.goToStudentHome')
  }
  if (submitting.value) return t('public.booking.submitting')
  return t('public.booking.submit')
})

const bookingCancelLabel = computed(() =>
  bookingState.value === 'success'
    ? t('public.booking.stayHere')
    : t('public.booking.cancel')
)

const successTime = computed(() => {
  const value =
    createdAppointment.value?.scheduledStart || form.scheduledStart || null
  const date = value ? new Date(value) : null
  if (!date || !Number.isFinite(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short'
  }).format(date)
})

const formattedBusySlots = computed(() => {
  const intlLocale = locale.value === 'zh' ? 'zh-CN' : 'en-US'
  const dateFormatter = new Intl.DateTimeFormat(intlLocale, {
    month: 'short',
    day: 'numeric'
  })
  const timeFormatter = new Intl.DateTimeFormat(intlLocale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })

  return busySlots.value.map((slot) => {
    const startDate = new Date(slot.startMs)
    const endDate = new Date(slot.endMs)
    const sameDay =
      startDate.getFullYear() === endDate.getFullYear() &&
      startDate.getMonth() === endDate.getMonth() &&
      startDate.getDate() === endDate.getDate()

    const label = sameDay
      ? `${dateFormatter.format(startDate)} · ${timeFormatter.format(startDate)}–${timeFormatter.format(endDate)}`
      : `${dateFormatter.format(startDate)} ${timeFormatter.format(startDate)} – ${dateFormatter.format(endDate)} ${timeFormatter.format(endDate)}`

    return {
      key: `${slot.startMs}-${slot.endMs}`,
      startMs: slot.startMs,
      endMs: slot.endMs,
      label
    }
  })
})

const hasSlotOverlap = computed(() => {
  if (!busySlots.value.length || !form.scheduledStart) return false
  const startMs = Date.parse(form.scheduledStart)
  if (!Number.isFinite(startMs)) return false
  const endMs = startMs + Number(form.durationMinutes || 60) * 60 * 1000
  return busySlots.value.some(
    (slot) => startMs < slot.endMs && endMs > slot.startMs
  )
})

let latestAvailabilityRequest = 0

const loadAvailability = async (teacherId) => {
  if (!teacherId) return
  const requestId = ++latestAvailabilityRequest
  availabilityStatus.value = 'loading'
  try {
    const response = await request({
      method: 'GET',
      url: `/teachers/${teacherId}/availability`,
      suppressGlobalError: true
    })
    if (requestId !== latestAvailabilityRequest) return
    const payload = response?.data?.data ?? response?.data
    const rawSlots = Array.isArray(payload?.busySlots)
      ? payload.busySlots
      : Array.isArray(payload)
        ? payload
        : []
    const nowMs = Date.now()
    busySlots.value = rawSlots
      .map((slot) => ({
        startMs: Date.parse(slot?.start),
        endMs: Date.parse(slot?.end)
      }))
      .filter(
        (slot) =>
          Number.isFinite(slot.startMs) &&
          Number.isFinite(slot.endMs) &&
          slot.endMs > slot.startMs &&
          slot.endMs > nowMs
      )
      .sort((a, b) => a.startMs - b.startMs)
      .slice(0, 8)
    availabilityStatus.value = 'ready'
  } catch {
    if (requestId !== latestAvailabilityRequest) return
    busySlots.value = []
    availabilityStatus.value = 'unavailable'
  }
}

const resetBooking = () => {
  const selected = courses.value.find(
    (course) => course.id === route.query.courseId
  )
  form.courseId = selected?.id || ''
  form.topic = selected?.title || t('public.booking.defaultTopic')
  form.message = ''
  form.scheduledStart = defaultStart()
  form.durationMinutes = 60
  bookingError.value = ''
  bookingState.value = 'form'
  createdAppointment.value = null
  isShowcasePreviewBooking.value = false
}

const openBooking = () => {
  if (!teacher.value || submitting.value) return
  resetBooking()
  bookingVisible.value = true
  loadAvailability(teacher.value.id)
}

const bookingIntentTarget = () =>
  router.resolve({
    name: 'publicTeacherDetail',
    params: { teacherId: route.params.teacherId },
    query: { ...route.query, intent: 'book' }
  }).fullPath

const consumeBookingIntent = () => {
  const query = { ...route.query }
  delete query.intent
  return router
    .replace({
      name: 'publicTeacherDetail',
      params: { teacherId: route.params.teacherId },
      query
    })
    .catch(() => {})
}

const handleBooking = () => {
  if (!userStore.isAuthenticated) {
    router.push({
      path: '/login',
      query: {
        mode: 'login',
        redirect: bookingIntentTarget()
      }
    })
    return
  }

  if (userStore.role === 'student') {
    openBooking()
    return
  }

  router.push(roleHome[userStore.role] || '/')
}

const handleCourseChange = () => {
  const selected = courses.value.find((course) => course.id === form.courseId)
  if (selected) form.topic = selected.title
}

const validateBooking = () => {
  bookingError.value = ''
  if (!form.topic.trim()) {
    bookingError.value = t('public.booking.errors.topicRequired')
    return null
  }

  const scheduledStart = new Date(form.scheduledStart)
  if (!form.scheduledStart || !Number.isFinite(scheduledStart.getTime())) {
    bookingError.value = t('public.booking.errors.startInvalid')
    return null
  }

  if (scheduledStart.getTime() <= Date.now()) {
    bookingError.value = t('public.booking.errors.startPast')
    return null
  }

  const latestAllowed = Date.now() + 366 * 24 * 60 * 60 * 1000
  if (scheduledStart.getTime() > latestAllowed) {
    bookingError.value = t('public.booking.errors.startTooLate')
    return null
  }

  return scheduledStart
}

const saveShowcasePreviewBooking = (payload) => {
  if (typeof window === 'undefined') return
  try {
    const key = 'icp-showcase-booking-previews-v1'
    const existing = JSON.parse(window.sessionStorage.getItem(key) || '[]')
    const next = Array.isArray(existing) ? existing.slice(-19) : []
    next.push(payload)
    window.sessionStorage.setItem(key, JSON.stringify(next))
  } catch {
    // Ignore storage failures in restricted browsing contexts.
  }
}

const submitBooking = async () => {
  if (submitting.value || bookingState.value === 'success' || !teacher.value) {
    return
  }

  const scheduledStart = validateBooking()
  if (!scheduledStart) return

  submitting.value = true
  bookingError.value = ''
  try {
    createdAppointment.value = await createAppointment({
      teacherId: teacher.value.id,
      courseId: form.courseId || null,
      topic: form.topic.trim(),
      message: form.message.trim(),
      scheduledStart: scheduledStart.toISOString(),
      durationMinutes: Number(form.durationMinutes)
    })
    isShowcasePreviewBooking.value = false
    bookingState.value = 'success'
  } catch (error) {
    const httpStatus = Number(error?.response?.status)
    const serverMsg = String(error?.response?.data?.msg || '').trim()

    if (httpStatus === 404 && teacher.value?.isSimulated === true) {
      const previewRecord = {
        id: `preview-${Date.now()}`,
        teacherId: teacher.value.id,
        teacherName: teacher.value.displayName,
        courseId: form.courseId || null,
        topic: form.topic.trim(),
        message: form.message.trim(),
        scheduledStart: scheduledStart.toISOString(),
        durationMinutes: Number(form.durationMinutes),
        isPreview: true
      }
      saveShowcasePreviewBooking(previewRecord)
      createdAppointment.value = previewRecord
      isShowcasePreviewBooking.value = true
      bookingState.value = 'success'
      return
    }

    if (httpStatus === 409) {
      if (
        serverMsg.includes('尚未通过平台认证') ||
        /not verified|unverified/i.test(serverMsg)
      ) {
        bookingError.value = localT('errors.unverified')
      } else {
        bookingError.value = t('public.booking.errors.conflict')
        loadAvailability(teacher.value.id)
      }
    } else if (httpStatus === 400 || httpStatus === 422) {
      bookingError.value =
        locale.value === 'zh' && serverMsg
          ? serverMsg
          : localT('errors.validation')
    } else if (httpStatus === 429) {
      bookingError.value = localT('errors.rateLimited')
    } else if (httpStatus === 401) {
      bookingError.value = localT('errors.sessionExpired')
    } else {
      bookingError.value = t('public.booking.errors.submitFailed')
    }
  } finally {
    submitting.value = false
  }
}

const closeBooking = () => {
  if (submitting.value) return
  bookingVisible.value = false
}

const goToStudentHome = () => {
  const appointmentId = createdAppointment.value?.id
  bookingVisible.value = false
  router.push({
    name: 'studentHome',
    query: appointmentId ? { appointmentId } : {}
  })
}

const handleBookingConfirm = () => {
  if (bookingState.value === 'success') {
    goToStudentHome()
    return
  }
  submitBooking()
}

const handleBookingKeydown = (event) => {
  if (event.key !== 'Enter' || event.isComposing) return
  const tagName = event.target?.tagName
  if (tagName === 'TEXTAREA' || tagName === 'SELECT' || tagName === 'BUTTON') {
    return
  }
  event.preventDefault()
  submitBooking()
}

let latestRequest = 0

const loadTeacher = async () => {
  const requestId = ++latestRequest
  bookingVisible.value = false
  status.value = 'loading'
  failure.value = 'load'
  teacher.value = null
  try {
    const result = await getTeacher(route.params.teacherId)
    if (requestId !== latestRequest) return
    teacher.value = result
    status.value = 'ready'
  } catch (error) {
    if (requestId !== latestRequest) return
    failure.value =
      Number(error?.response?.status) === 404 ? 'notFound' : 'load'
    status.value = 'error'
  }
}

watch(
  () => route.params.teacherId,
  () => loadTeacher(),
  { immediate: true }
)

watch(
  [
    status,
    () => userStore.isAuthenticated,
    () => userStore.role,
    () => route.query.intent
  ],
  ([currentStatus, isAuthenticated, role, intent]) => {
    if (currentStatus !== 'ready' || !isAuthenticated || intent !== 'book') {
      return
    }

    if (role === 'student') {
      if (!bookingVisible.value) openBooking()
      consumeBookingIntent()
      return
    }

    if (roleHome[role]) router.replace(roleHome[role])
  },
  { immediate: true }
)

watchEffect(() => {
  if (typeof document === 'undefined' || !teacher.value?.displayName) return
  document.title = [teacher.value.displayName, t('public.brand.name')].join(
    ' · '
  )
})
</script>

<template>
  <div class="teacher-detail">
    <PublicAsyncState
      v-if="status !== 'ready'"
      :state="status"
      :title="
        status === 'loading'
          ? t('public.teacherDetail.loading')
          : failure === 'notFound'
            ? t('public.teacherDetail.notFoundTitle')
            : t('public.common.teacherLoadErrorTitle')
      "
      :description="
        status === 'error'
          ? failure === 'notFound'
            ? t('public.teacherDetail.notFoundBody')
            : t('public.common.loadErrorBody')
          : ''
      "
      :action-label="
        status === 'error'
          ? failure === 'notFound'
            ? t('public.teacherDetail.backToTeachers')
            : t('public.common.retry')
          : ''
      "
      @action="
        failure === 'notFound' ? $router.push('/teachers') : loadTeacher()
      "
    />

    <template v-else>
      <nav
        class="detail-breadcrumb"
        :aria-label="t('public.common.breadcrumb')"
      >
        <RouterLink to="/">{{ t('public.nav.home') }}</RouterLink>
        <span aria-hidden="true">/</span>
        <RouterLink to="/teachers">{{ t('public.nav.teachers') }}</RouterLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{{ teacher.displayName }}</span>
      </nav>

      <section class="teacher-profile" aria-labelledby="teacher-name">
        <div class="teacher-profile__identity">
          <div class="teacher-profile__avatar">
            <img
              v-if="teacher.avatarUrl"
              :src="teacher.avatarUrl"
              :alt="teacher.displayName || t('public.teacher.unnamed')"
              width="144"
              height="144"
              decoding="async"
            />
            <span v-else>{{ initials }}</span>
          </div>
          <div>
            <div class="teacher-profile__name-line">
              <h1 id="teacher-name">
                {{ teacher.displayName || t('public.teacher.unnamed') }}
              </h1>
              <span v-if="teacher.verified" class="teacher-profile__verified">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m6.2 10.1 2.3 2.3 5.3-5.4" />
                </svg>
                {{ t('public.teacher.verified') }}
              </span>
            </div>
            <p class="teacher-profile__title">
              {{ localizedTitle }}
            </p>
            <p v-if="teacher.school" class="teacher-profile__school">
              {{ teacher.school }}
            </p>
            <div
              v-if="formattedRating || completedLessons || teacher.accent"
              class="teacher-profile__signals"
            >
              <span
                v-if="formattedRating"
                class="teacher-profile__rating tabular-nums"
                :aria-label="
                  t('public.teacher.ratingLabel', { rating: formattedRating })
                "
              >
                <span aria-hidden="true">★</span> {{ formattedRating }}
              </span>
              <span v-if="completedLessons" class="tabular-nums">
                {{
                  t('public.teacher.lessonsCompleted', {
                    count: completedLessons
                  })
                }}
              </span>
              <span v-if="teacher.accent">{{ teacher.accent }}</span>
            </div>
            <div class="teacher-profile__tags">
              <span v-for="item in specialties" :key="item">{{ item }}</span>
            </div>
          </div>
        </div>

        <aside class="booking-panel" aria-labelledby="booking-panel-title">
          <p>{{ t('public.teacher.referenceRate') }}</p>
          <strong id="booking-panel-title" class="tabular-nums">{{
            referenceRate
          }}</strong>
          <button type="button" class="booking-cta" @click="handleBooking">
            {{ bookingLabel }} <span aria-hidden="true">→</span>
          </button>
          <RouterLink
            :to="{
              path: '/digital-human',
              query: { teacher: teacher.id }
            }"
            class="booking-digital-cta"
          >
            {{ t('public.teacherDetail.practiseDigitalHuman') }}
            <span aria-hidden="true">→</span>
          </RouterLink>
          <ul>
            <li>{{ t('public.teacherDetail.confirmationRequired') }}</li>
            <li>{{ t('public.teacherDetail.noCharge') }}</li>
            <li>
              {{ t('public.teacherDetail.timezone', { timezone }) }}
            </li>
          </ul>
        </aside>
      </section>

      <section class="teacher-detail__content">
        <div class="teacher-story">
          <p class="detail-eyebrow">
            {{ t('public.teacherDetail.aboutEyebrow') }}
          </p>
          <h2>{{ t('public.teacherDetail.aboutTitle') }}</h2>
          <p class="teacher-story__bio">
            {{ localizedBio }}
          </p>

          <dl class="teacher-story__facts">
            <div>
              <dt>{{ t('public.teacher.experience') }}</dt>
              <dd class="tabular-nums">
                {{
                  t('public.teacher.years', {
                    count: Number(teacher.experienceYears) || 0
                  })
                }}
              </dd>
            </div>
            <div>
              <dt>{{ t('public.teacher.languages') }}</dt>
              <dd>{{ languages.length ? languages.join(' · ') : '—' }}</dd>
            </div>
            <div>
              <dt>{{ t('public.teacherDetail.location') }}</dt>
              <dd>
                {{
                  [teacher.region, teacher.country]
                    .filter(Boolean)
                    .join(', ') || '—'
                }}
              </dd>
            </div>
          </dl>

          <div v-if="certificates.length" class="teacher-story__certs">
            <h3>{{ t('public.teacherDetail.certificatesTitle') }}</h3>
            <div class="teacher-cert-pills">
              <span v-for="cert in certificates" :key="cert">{{ cert }}</span>
            </div>
          </div>

          <ul v-if="achievements.length" class="teacher-story__achievements">
            <li v-for="item in achievements" :key="item">{{ item }}</li>
          </ul>
        </div>

        <aside class="teacher-method">
          <p class="detail-eyebrow">
            {{ t('public.teacherDetail.methodEyebrow') }}
          </p>
          <h2>{{ t('public.teacherDetail.methodTitle') }}</h2>
          <div v-if="teachingStyle.length" class="teacher-method__list">
            <span v-for="item in teachingStyle" :key="item">{{ item }}</span>
          </div>
          <p v-else>{{ t('public.teacherDetail.methodPending') }}</p>
        </aside>
      </section>

      <section
        v-if="sampleLessonPlan.length"
        class="teacher-lesson-plan"
        aria-labelledby="lesson-plan-title"
      >
        <p class="detail-eyebrow">
          {{ t('public.teacherDetail.lessonPlanEyebrow') }}
        </p>
        <h2 id="lesson-plan-title">
          {{ t('public.teacherDetail.lessonPlanTitle') }}
        </h2>
        <div class="lesson-plan-grid">
          <article
            v-for="(step, idx) in sampleLessonPlan"
            :key="idx"
            class="lesson-plan-card"
          >
            <span class="lesson-plan-step tabular-nums">{{
              String(idx + 1).padStart(2, '0')
            }}</span>
            <h3>
              {{
                typeof step === 'string'
                  ? step
                  : locale === 'zh'
                    ? step.titleZh || step.title || step.phase
                    : step.titleEn || step.title || step.phase
              }}
            </h3>
            <p v-if="typeof step === 'object' && (step.focus || step.detail)">
              {{
                locale === 'zh'
                  ? step.detailZh || step.detail || step.focus
                  : step.detailEn || step.detail || step.focus
              }}
            </p>
            <small
              v-if="typeof step === 'object' && step.minutes"
              class="tabular-nums"
            >
              {{ t('public.course.minutes', { count: step.minutes }) }}
            </small>
          </article>
        </div>
      </section>

      <section class="teacher-courses" aria-labelledby="teacher-courses-title">
        <div class="teacher-courses__heading">
          <div>
            <p class="detail-eyebrow">
              {{ t('public.teacherDetail.coursesEyebrow') }}
            </p>
            <h2 id="teacher-courses-title">
              {{ t('public.teacherDetail.coursesTitle') }}
            </h2>
          </div>
          <span class="tabular-nums">
            {{
              t('public.teacherDetail.publishedCourses', {
                count: courses.length
              })
            }}
          </span>
        </div>

        <div v-if="courses.length" class="teacher-courses__grid">
          <PublicCourseCard
            v-for="course in courses"
            :key="course.id"
            :course="course"
          />
        </div>
        <PublicAsyncState
          v-else
          state="empty"
          compact
          :title="t('public.teacherDetail.noCoursesTitle')"
          :description="t('public.teacherDetail.noCoursesBody')"
        />
      </section>
    </template>

    <CustomModal
      :is-visible="bookingVisible"
      :close-on-backdrop="false"
      :cancel-text="bookingCancelLabel"
      :confirm-text="bookingConfirmLabel"
      :confirm-disabled="submitting"
      :cancel-disabled="submitting"
      @close="closeBooking"
      @confirm="handleBookingConfirm"
    >
      <template #title>{{ bookingDialogTitle }}</template>
      <template #content>
        <div class="booking-dialog" :aria-busy="submitting">
          <section
            v-if="bookingState === 'success'"
            class="booking-success"
            role="status"
          >
            <span class="booking-success__mark" aria-hidden="true">✓</span>
            <p>
              {{
                isShowcasePreviewBooking
                  ? t('public.booking.showcasePreviewBody', {
                      teacher: teacher?.displayName
                    })
                  : t('public.booking.successBody', {
                      teacher: teacher?.displayName
                    })
              }}
            </p>
            <dl>
              <div>
                <dt>{{ t('public.booking.statusLabel') }}</dt>
                <dd>
                  {{
                    isShowcasePreviewBooking
                      ? t('public.booking.showcasePreviewStatus')
                      : t('public.booking.pendingStatus')
                  }}
                </dd>
              </div>
              <div v-if="successTime">
                <dt>{{ t('public.booking.startLabel') }}</dt>
                <dd class="tabular-nums">
                  {{ t('public.booking.successTime', { time: successTime }) }}
                </dd>
              </div>
            </dl>
            <p v-if="isShowcasePreviewBooking" class="booking-success__note">
              {{ t('public.booking.showcasePreviewNote') }}
            </p>
          </section>

          <form
            v-else
            class="booking-form"
            novalidate
            @submit.prevent="submitBooking"
            @keydown="handleBookingKeydown"
          >
            <p class="booking-form__intro">
              {{
                t('public.booking.intro', {
                  teacher: teacher?.displayName
                })
              }}
            </p>

            <div class="booking-form__assurances">
              <p>{{ t('public.booking.confirmationNotice') }}</p>
              <p>{{ t('public.booking.noChargeNotice') }}</p>
            </div>

            <section
              v-if="
                availabilityStatus !== 'unavailable' &&
                availabilityStatus !== 'idle'
              "
              class="booking-availability"
              aria-live="polite"
            >
              <div class="booking-availability__header">
                <strong>{{ localT('availability.title') }}</strong>
                <span v-if="availabilityStatus === 'loading'">{{
                  localT('availability.loading')
                }}</span>
              </div>
              <ul
                v-if="formattedBusySlots.length"
                class="booking-availability__list"
              >
                <li
                  v-for="slot in formattedBusySlots"
                  :key="slot.key"
                  class="tabular-nums"
                >
                  {{ slot.label }}
                </li>
              </ul>
              <p
                v-if="
                  availabilityStatus === 'ready' && !formattedBusySlots.length
                "
                class="booking-availability__note"
              >
                {{ localT('availability.empty') }}
              </p>
              <p
                v-else-if="formattedBusySlots.length"
                class="booking-availability__note"
              >
                {{ localT('availability.hint') }}
              </p>
            </section>

            <label class="booking-field" for="booking-course">
              <span>{{ t('public.booking.courseLabel') }}</span>
              <select
                id="booking-course"
                v-model="form.courseId"
                :disabled="submitting"
                @change="handleCourseChange"
              >
                <option value="">
                  {{ t('public.booking.customCourseOption') }}
                </option>
                <option
                  v-for="course in courses"
                  :key="course.id"
                  :value="course.id"
                >
                  {{ course.title }}
                </option>
              </select>
            </label>

            <label class="booking-field" for="booking-topic">
              <span>{{ t('public.booking.topicLabel') }}</span>
              <input
                id="booking-topic"
                v-model="form.topic"
                type="text"
                maxlength="160"
                required
                :disabled="submitting"
                :placeholder="t('public.booking.topicPlaceholder')"
              />
            </label>

            <label class="booking-field" for="booking-start">
              <span>{{ t('public.booking.startLabel') }}</span>
              <input
                id="booking-start"
                v-model="form.scheduledStart"
                type="datetime-local"
                :min="minimumStart"
                :max="maximumStart"
                step="900"
                required
                :disabled="submitting"
                aria-describedby="booking-time-help"
              />
              <small id="booking-time-help">
                {{
                  t('public.booking.timezoneHelp', {
                    timezone
                  })
                }}
              </small>
              <p
                v-if="hasSlotOverlap"
                class="booking-form__overlap"
                role="status"
                aria-live="polite"
              >
                {{ localT('availability.overlapWarning') }}
              </p>
            </label>

            <fieldset class="booking-duration" :disabled="submitting">
              <legend>{{ t('public.booking.durationLegend') }}</legend>
              <div>
                <label v-for="minutes in durationOptions" :key="minutes">
                  <input
                    v-model="form.durationMinutes"
                    type="radio"
                    name="booking-duration"
                    :value="minutes"
                  />
                  <span>
                    {{
                      t('public.booking.durationOption', {
                        minutes
                      })
                    }}
                  </span>
                </label>
              </div>
            </fieldset>

            <label class="booking-field" for="booking-message">
              <span>{{ t('public.booking.messageLabel') }}</span>
              <textarea
                id="booking-message"
                v-model="form.message"
                rows="3"
                maxlength="2000"
                :disabled="submitting"
                :placeholder="t('public.booking.messagePlaceholder')"
              ></textarea>
            </label>

            <p
              v-if="bookingError"
              class="booking-form__error"
              role="alert"
              aria-live="assertive"
            >
              {{ bookingError }}
            </p>
          </form>
        </div>
      </template>
    </CustomModal>
  </div>
</template>

<style scoped>
.teacher-detail {
  width: min(100% - 2rem, var(--content-max));
  min-height: 70vh;
  margin-inline: auto;
  padding: 2rem 0 clamp(4rem, 8vw, 6.5rem);
}

.detail-breadcrumb {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.25rem;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 0.8rem;
  white-space: nowrap;
}

.detail-breadcrumb a {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding-inline: 6px;
  color: var(--color-jade);
  font-weight: 600;
  text-decoration: none;
  transition: color var(--transition-fast);
}

.detail-breadcrumb a:hover {
  color: var(--color-jade-hover);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.detail-breadcrumb span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
}

.teacher-profile {
  position: relative;
  display: grid;
  margin-top: 0.75rem;
  padding: clamp(1.5rem, 4vw, 3rem);
  overflow: hidden;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) minmax(17rem, 0.38fr);
  gap: clamp(1.5rem, 3.5vw, 2.5rem);
  border: 1px solid rgba(255, 253, 248, 0.12);
  border-radius: var(--radius-lg);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 82% 12%,
      rgba(36, 94, 83, 0.36),
      transparent 16rem
    ),
    linear-gradient(
      145deg,
      var(--color-ink) 0%,
      var(--color-ink-soft) 62%,
      var(--color-jade-hover) 100%
    );
  box-shadow: var(--shadow-md);
}

.teacher-profile::after {
  position: absolute;
  top: -7rem;
  right: 16%;
  width: 19rem;
  height: 19rem;
  border: 1px solid rgba(255, 253, 248, 0.12);
  border-radius: 50%;
  content: '';
  pointer-events: none;
}

.teacher-profile__identity {
  position: relative;
  z-index: 1;
  display: flex;
  min-width: 0;
  align-items: center;
  gap: clamp(1.2rem, 3vw, 2rem);
}

.teacher-profile__avatar {
  display: grid;
  width: clamp(6.5rem, 13vw, 9rem);
  aspect-ratio: 1;
  flex: 0 0 auto;
  overflow: hidden;
  place-items: center;
  border: 2px solid rgba(255, 253, 248, 0.48);
  border-radius: 50%;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 3.2rem;
  font-weight: 700;
  background: var(--color-paper);
  box-shadow: var(--shadow-sm);
}

.teacher-profile__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
}

.teacher-profile__name-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.8rem;
}

.teacher-profile h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.15rem, 4.8vw, 4.25rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1.06;
  overflow-wrap: break-word;
}

.teacher-profile__verified {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--color-jade-soft);
  font-size: 0.75rem;
  font-weight: 700;
}

.teacher-profile__verified svg {
  width: 1.15rem;
  height: 1.15rem;
  border-radius: 50%;
  fill: var(--color-jade);
  stroke: var(--color-surface);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.teacher-profile__title,
.teacher-profile__school {
  margin: 0.5rem 0 0;
  color: rgba(255, 253, 248, 0.86);
  line-height: 1.6;
}

.teacher-profile__school {
  font-size: 0.82rem;
}

.teacher-profile__signals {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.85rem;
}

.teacher-profile__signals span {
  padding: 0.25rem 0.68rem;
  border: 1px solid rgba(255, 253, 248, 0.22);
  border-radius: var(--radius-pill);
  background: rgba(255, 253, 248, 0.09);
  color: rgba(255, 253, 248, 0.94);
  font-size: 0.76rem;
  font-weight: 600;
}

.teacher-profile__rating {
  border-color: rgba(228, 198, 134, 0.45) !important;
  background: rgba(184, 137, 54, 0.24) !important;
  color: #f6e3b6 !important;
  font-weight: 700 !important;
}

.teacher-profile__tags {
  display: flex;
  margin-top: 1rem;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.teacher-profile__tags span {
  padding: 0.35rem 0.75rem;
  border: 1px solid rgba(255, 253, 248, 0.24);
  border-radius: var(--radius-pill);
  color: rgba(255, 253, 248, 0.92);
  background: rgba(255, 253, 248, 0.06);
  font-size: 0.75rem;
  font-weight: 600;
}

.booking-panel {
  position: relative;
  z-index: 2;
  padding: 1.35rem;
  border: 1px solid rgba(255, 253, 248, 0.24);
  border-radius: var(--radius-lg);
  color: var(--color-ink);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.booking-panel > p {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
}

.booking-panel > strong {
  display: block;
  margin-top: 0.3rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
}

.booking-panel > .booking-cta {
  display: flex;
  min-height: 3rem;
  margin-top: 1rem;
  padding: 0 1.2rem;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  border-radius: var(--radius-pill);
  color: var(--color-surface);
  font-size: 0.86rem;
  font-weight: 700;
  text-decoration: none;
  background: var(--color-cinnabar);
  box-shadow: var(--shadow-sm);
  transition:
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.booking-panel > .booking-cta:hover {
  background: var(--color-cinnabar-hover);
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.booking-panel > .booking-cta:active {
  transform: translateY(0) scale(0.985);
}

.booking-digital-cta {
  display: flex;
  min-height: 2.75rem;
  margin-top: 0.6rem;
  padding: 0 1rem;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
  font-size: 0.82rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.booking-digital-cta:hover {
  border-color: var(--color-jade);
  background: color-mix(in srgb, var(--color-jade-soft) 75%, var(--color-jade));
}

.booking-panel ul {
  display: grid;
  margin: 1rem 0 0;
  padding: 0;
  gap: 0.45rem;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  line-height: 1.5;
  list-style: none;
}

.booking-panel li::before {
  margin-right: 0.42rem;
  color: var(--color-jade);
  content: '✓';
}

.teacher-detail__content {
  display: grid;
  padding: clamp(2.5rem, 6vw, 4.5rem) 0;
  grid-template-columns: minmax(0, 1.3fr) minmax(18rem, 0.7fr);
  gap: 1.15rem;
}

.teacher-story,
.teacher-method {
  min-width: 0;
  padding: clamp(1.5rem, 4vw, 2.75rem);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.detail-eyebrow {
  margin: 0;
  color: var(--color-cinnabar);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.teacher-story h2,
.teacher-method h2,
.teacher-courses h2 {
  margin: 0.65rem 0 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3.2vw, 2.6rem);
  font-weight: 600;
  letter-spacing: -0.025em;
}

.teacher-story__bio,
.teacher-method > p:last-child {
  margin: 1.2rem 0 0;
  color: var(--color-ink-muted);
  line-height: 1.85;
  white-space: pre-wrap;
}

.teacher-story__facts {
  display: grid;
  margin: 1.75rem 0 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
}

.teacher-story__facts div {
  padding: 1rem 0.65rem;
}

.teacher-story__facts div + div {
  border-left: 1px solid var(--color-line);
}

.teacher-story__facts dt,
.teacher-story__facts dd {
  margin: 0;
}

.teacher-story__facts dt {
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
}

.teacher-story__facts dd {
  margin-top: 0.35rem;
  color: var(--color-ink);
  font-size: 0.9rem;
  font-weight: 700;
}

.teacher-story__certs {
  margin-top: 1.5rem;
}

.teacher-story__certs h3 {
  margin: 0 0 0.65rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
}

.teacher-cert-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.teacher-cert-pills span {
  padding: 0.34rem 0.78rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-size: 0.78rem;
  font-weight: 600;
}

.teacher-story__achievements {
  margin: 1.15rem 0 0;
  padding-left: 1.2rem;
  color: var(--color-ink-muted);
  font-size: 0.9rem;
  line-height: 1.75;
}

.teacher-lesson-plan {
  margin-bottom: clamp(2.5rem, 6vw, 4rem);
  padding: clamp(1.5rem, 4vw, 2.5rem);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.teacher-lesson-plan h2 {
  margin: 0.55rem 0 1.4rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: clamp(1.55rem, 2.8vw, 2.2rem);
  font-weight: 600;
}

.lesson-plan-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 1rem;
}

.lesson-plan-card {
  padding: 1.15rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}

.lesson-plan-step {
  display: inline-block;
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
}

.lesson-plan-card h3 {
  margin: 0.4rem 0 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
}

.lesson-plan-card p {
  margin: 0.45rem 0 0;
  color: var(--color-ink-muted);
  font-size: 0.86rem;
  line-height: 1.6;
}

.lesson-plan-card small {
  display: inline-block;
  margin-top: 0.55rem;
  color: var(--color-jade-hover);
  font-size: 0.76rem;
  font-weight: 700;
}

.teacher-method {
  border-color: rgba(255, 253, 248, 0.14);
  color: var(--color-surface);
  background: linear-gradient(
    145deg,
    var(--color-jade) 0%,
    var(--color-jade-hover) 100%
  );
  box-shadow: var(--shadow-md);
}

.teacher-method h2 {
  color: var(--color-surface);
}

.teacher-method .detail-eyebrow {
  color: color-mix(in srgb, var(--color-gold) 72%, var(--color-surface));
}

.teacher-method > p:last-child {
  color: rgba(255, 253, 248, 0.86);
}

.teacher-method__list {
  display: flex;
  margin-top: 1.5rem;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.teacher-method__list span {
  padding: 0.45rem 0.8rem;
  border: 1px solid rgba(255, 253, 248, 0.28);
  border-radius: var(--radius-pill);
  color: rgba(255, 253, 248, 0.92);
  background: rgba(255, 253, 248, 0.08);
  font-size: 0.78rem;
  font-weight: 600;
}

.teacher-courses__heading {
  display: flex;
  margin-bottom: 2rem;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.teacher-courses__heading > span {
  color: var(--color-ink-muted);
  font-size: 0.8rem;
  font-weight: 600;
}

.teacher-courses__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.15rem;
}

@media (max-width: 62rem) {
  .teacher-profile {
    grid-template-columns: 1fr;
  }

  .booking-panel {
    max-width: none;
  }

  .teacher-courses__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 46rem) {
  .teacher-detail {
    width: min(100% - 1.25rem, var(--content-max));
  }

  .teacher-profile {
    border-radius: var(--radius-md);
  }

  .teacher-profile__identity {
    align-items: flex-start;
    flex-direction: column;
  }

  .teacher-detail__content,
  .teacher-courses__grid {
    grid-template-columns: 1fr;
  }

  .teacher-story__facts {
    grid-template-columns: 1fr;
  }

  .teacher-story__facts div + div {
    border-top: 1px solid var(--color-line);
    border-left: 0;
  }

  .teacher-courses__heading {
    align-items: flex-start;
    flex-direction: column;
  }
}

.booking-cta {
  width: 100%;
  border: 0;
  cursor: pointer;
  font: inherit;
}

.booking-cta:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 3px;
}

.booking-dialog {
  color: var(--color-ink);
}

.booking-form {
  display: grid;
  gap: 1rem;
}

.booking-form__intro {
  margin: 0;
  color: var(--color-ink-muted);
  line-height: 1.65;
}

.booking-form__assurances {
  display: grid;
  padding: 0.85rem 1rem;
  gap: 0.35rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-md);
  background: var(--color-jade-soft);
}

.booking-form__assurances p {
  margin: 0;
  color: var(--color-jade-hover);
  font-size: 0.78rem;
}

.booking-form__assurances p::before {
  margin-right: 0.45rem;
  color: var(--color-jade);
  content: '✓';
}

.booking-availability {
  display: grid;
  gap: 0.5rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}

.booking-availability__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.78rem;
}

.booking-availability__header span {
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  font-weight: 500;
}

.booking-availability__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.booking-availability__list li {
  padding: 0.28rem 0.65rem;
  border: 1px solid
    color-mix(in srgb, var(--color-cinnabar) 28%, var(--color-line));
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--color-surface);
}

.booking-availability__note {
  margin: 0;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  line-height: 1.5;
}

.booking-form__overlap {
  margin: 0.2rem 0 0;
  padding: 0.55rem 0.75rem;
  border-left: 3px solid var(--color-gold);
  border-radius: var(--radius-sm);
  color: var(--color-gold-ink);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  background: var(--color-gold-soft);
}

.booking-field {
  display: grid;
  gap: 0.45rem;
  color: var(--color-ink);
  font-size: 0.8rem;
  font-weight: 700;
}

.booking-field input,
.booking-field select,
.booking-field textarea {
  width: 100%;
  min-height: 3rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  padding: 0.7rem 0.85rem;
  color: var(--color-ink);
  font: inherit;
  font-weight: 400;
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    background-color var(--transition-fast);
}

.booking-field input:hover:not(:disabled),
.booking-field select:hover:not(:disabled),
.booking-field textarea:hover:not(:disabled) {
  border-color: var(--color-jade);
}

.booking-field textarea {
  min-height: 6rem;
  resize: vertical;
}

.booking-field input:focus-visible,
.booking-field select:focus-visible,
.booking-field textarea:focus-visible {
  border-color: var(--color-jade);
  background: var(--color-surface-elevated);
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.booking-field :disabled,
.booking-duration :disabled {
  cursor: wait;
  opacity: 0.65;
}

.booking-field small {
  color: var(--color-ink-muted);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.5;
}

.booking-duration {
  margin: 0;
  padding: 0;
  border: 0;
}

.booking-duration legend {
  margin-bottom: 0.55rem;
  color: var(--color-ink);
  font-size: 0.8rem;
  font-weight: 700;
}

.booking-duration > div {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.45rem;
}

.booking-duration label {
  position: relative;
  cursor: pointer;
}

.booking-duration input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.booking-duration span {
  display: grid;
  min-height: 3rem;
  place-items: center;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  color: var(--color-ink-muted);
  background: var(--color-surface);
  font-size: 0.75rem;
  font-weight: 700;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.booking-duration label:hover span {
  border-color: var(--color-jade);
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.booking-duration label:active span {
  transform: scale(0.985);
}

.booking-duration input:checked + span {
  border-color: var(--color-jade);
  color: var(--color-surface);
  background: var(--color-jade);
  box-shadow: var(--shadow-xs);
}

.booking-duration input:focus-visible + span {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.booking-form__error {
  margin: 0;
  padding: 0.8rem 0.9rem;
  border: 1px solid rgba(179, 66, 52, 0.28);
  border-left: 3px solid var(--color-cinnabar);
  border-radius: var(--radius-sm);
  color: var(--color-cinnabar-hover);
  font-size: 0.78rem;
  line-height: 1.55;
  background: var(--color-danger-soft);
}

.booking-success {
  display: grid;
  text-align: center;
}

.booking-success__mark {
  display: grid;
  width: 3.5rem;
  height: 3.5rem;
  margin-inline: auto;
  place-items: center;
  border-radius: 50%;
  color: var(--color-surface);
  font-size: 1.5rem;
  font-weight: 700;
  background: var(--color-jade);
  box-shadow: var(--shadow-sm);
}

.booking-success > p {
  margin: 1rem 0;
  color: var(--color-ink-muted);
}

.booking-success dl {
  display: grid;
  margin: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  text-align: left;
  background: var(--color-paper);
}

.booking-success dl > div {
  display: grid;
  padding: 0.8rem 1rem;
  grid-template-columns: 0.65fr 1fr;
  gap: 0.75rem;
}

.booking-success dl > div + div {
  border-top: 1px solid var(--color-line);
}

.booking-success dt,
.booking-success dd {
  margin: 0;
}

.booking-success dt {
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
}

.booking-success dd {
  color: var(--color-ink);
  font-size: 0.78rem;
  font-weight: 700;
}

.booking-success__note {
  margin: 0.85rem 0 0 !important;
  padding: 0.7rem 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover) !important;
  font-size: 0.78rem;
  line-height: 1.55;
}

@media (max-width: 30rem) {
  .booking-duration > div {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
