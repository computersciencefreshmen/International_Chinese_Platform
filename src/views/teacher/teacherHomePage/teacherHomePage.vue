<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import {
  Calendar,
  CircleCheck,
  Clock,
  Collection,
  Connection,
  EditPen,
  Refresh,
  Right,
  TrendCharts,
  VideoCamera
} from '@element-plus/icons-vue'

import { getAppointments, getCourses } from '@/api/platform'
import { useUserStore } from '@/stores'

const router = useRouter()
const userStore = useUserStore()
const { locale, t } = useI18n()

const appointments = ref([])
const nextClass = ref(null)
const appointmentTotal = ref(null)
const pendingTotal = ref(null)
const acceptedTotal = ref(null)
const courseTotal = ref(null)
const publishedTotal = ref(null)
const appointmentLoading = ref(false)
const courseLoading = ref(false)
const appointmentError = ref('')
const courseError = ref('')

const profile = computed(() => userStore.profile || {})
const isVerified = computed(() =>
  Boolean(profile.value.teacherProfile?.verifiedAt)
)
const teacherName = computed(
  () =>
    profile.value.displayName || t('teacherOperations.common.teacherFallback')
)
const teacherInitial = computed(() => teacherName.value.trim().slice(0, 1))

const statusInfo = (status) => {
  const typeMap = {
    pending: 'warning',
    accepted: 'success',
    completed: '',
    rejected: 'danger',
    cancelled: 'info'
  }

  return {
    label: [
      'pending',
      'accepted',
      'completed',
      'rejected',
      'cancelled'
    ].includes(status)
      ? t(`teacherOperations.common.status.${status}`)
      : t('teacherOperations.common.unknown'),
    type: typeMap[status] || 'info'
  }
}

const displayMetric = (value, isLoading, hasError) => {
  if (isLoading) return '…'
  if (hasError || value === null) return '—'
  return value
}

const stats = computed(() => [
  {
    label: t('teacherOperations.dashboard.stats.pending'),
    value: displayMetric(
      pendingTotal.value,
      appointmentLoading.value,
      Boolean(appointmentError.value) && pendingTotal.value === null
    ),
    note: t('teacherOperations.dashboard.stats.pendingNote'),
    icon: Clock,
    to: { name: 'teachingDocking', query: { status: 'pending' } },
    tone: 'gold'
  },
  {
    label: t('teacherOperations.dashboard.stats.accepted'),
    value: displayMetric(
      acceptedTotal.value,
      appointmentLoading.value,
      Boolean(appointmentError.value) && acceptedTotal.value === null
    ),
    note: t('teacherOperations.dashboard.stats.acceptedNote'),
    icon: Calendar,
    to: {
      name: 'teachingDocking',
      query: { status: 'accepted', period: 'upcoming' }
    },
    tone: 'jade'
  },
  {
    label: t('teacherOperations.dashboard.stats.requests'),
    value: displayMetric(
      appointmentTotal.value,
      appointmentLoading.value,
      Boolean(appointmentError.value) && appointmentTotal.value === null
    ),
    note: t('teacherOperations.dashboard.stats.requestsNote'),
    icon: Connection,
    to: { name: 'teachingDocking' },
    tone: 'ink'
  },
  {
    label: t('teacherOperations.dashboard.stats.published'),
    value: displayMetric(
      publishedTotal.value,
      courseLoading.value,
      Boolean(courseError.value) && publishedTotal.value === null
    ),
    note: t('teacherOperations.dashboard.stats.publishedNote', {
      total:
        courseTotal.value === null
          ? t('teacherOperations.common.unknown')
          : courseTotal.value
    }),
    icon: Collection,
    to: { name: 'onlineCourses', query: { status: 'published' } },
    tone: 'cinnabar'
  }
])

const courseProgress = computed(() => {
  const items = [
    {
      status: 'all',
      label: t('teacherOperations.dashboard.studio.all'),
      value: courseTotal.value
    },
    {
      status: 'published',
      label: t('teacherOperations.dashboard.studio.published'),
      value: publishedTotal.value
    }
  ]
  return items.filter((item) => item.value !== null)
})

const dateFormatter = (options) =>
  new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', options)

const formatTime = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return t('teacherOperations.appointments.dateUnavailable')
  }
  return dateFormatter({
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date)
}

const formatDay = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : dateFormatter({ day: '2-digit' }).format(date)
}

const formatMonth = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : dateFormatter({ month: 'short' }).format(date)
}

const paginationTotal = (result) =>
  Number(result?.value?.pagination?.total || 0)

const loadAppointmentResource = async () => {
  appointmentLoading.value = true
  appointmentError.value = ''

  const results = await Promise.allSettled([
    getAppointments({ page: 1, pageSize: 5 }),
    getAppointments({ page: 1, pageSize: 1, status: 'pending' }),
    getAppointments({
      page: 1,
      pageSize: 1,
      status: 'accepted',
      from: new Date().toISOString()
    })
  ])
  const [recentResult, pendingResult, upcomingResult] = results

  if (recentResult.status === 'fulfilled') {
    appointments.value = Array.isArray(recentResult.value?.items)
      ? recentResult.value.items
      : []
    appointmentTotal.value = paginationTotal(recentResult)
  } else {
    appointments.value = []
    appointmentTotal.value = null
  }

  pendingTotal.value =
    pendingResult.status === 'fulfilled' ? paginationTotal(pendingResult) : null

  if (upcomingResult.status === 'fulfilled') {
    acceptedTotal.value = paginationTotal(upcomingResult)
    nextClass.value = upcomingResult.value?.items?.[0] || null
  } else {
    acceptedTotal.value = null
    nextClass.value = null
  }

  if (results.some((result) => result.status === 'rejected')) {
    appointmentError.value = t('teacherOperations.dashboard.schedule.errorBody')
  }
  appointmentLoading.value = false
}

const loadCourseResource = async () => {
  courseLoading.value = true
  courseError.value = ''

  const results = await Promise.allSettled([
    getCourses({ page: 1, pageSize: 1 }),
    getCourses({ page: 1, pageSize: 1, status: 'published' })
  ])
  const [allResult, publishedResult] = results

  courseTotal.value =
    allResult.status === 'fulfilled' ? paginationTotal(allResult) : null
  publishedTotal.value =
    publishedResult.status === 'fulfilled'
      ? paginationTotal(publishedResult)
      : null

  if (results.some((result) => result.status === 'rejected')) {
    courseError.value = t('teacherOperations.dashboard.studio.errorBody')
  }
  courseLoading.value = false
}

const loadDashboard = async () => {
  await Promise.allSettled([loadAppointmentResource(), loadCourseResource()])
}

const goToAppointments = (status = '') =>
  router.push({
    name: 'teachingDocking',
    query: status ? { status } : undefined
  })
const goToCourses = () => router.push({ name: 'onlineCourses' })
const goToCreateCourse = () => router.push({ name: 'uploadCourses' })

onMounted(loadDashboard)
</script>

<template>
  <div class="teacher-dashboard">
    <section class="welcome-panel">
      <div class="welcome-copy">
        <p class="eyebrow">{{ t('teacherOperations.dashboard.eyebrow') }}</p>
        <h1>
          {{
            t('teacherOperations.dashboard.title', {
              name: teacherName
            })
          }}
        </h1>
        <p>{{ t('teacherOperations.dashboard.lead') }}</p>
        <div class="welcome-actions">
          <el-button
            type="primary"
            size="large"
            @click="goToAppointments('pending')"
          >
            {{ t('teacherOperations.dashboard.actions.appointments') }}
          </el-button>
          <el-button size="large" @click="goToCreateCourse">
            {{ t('teacherOperations.dashboard.actions.createCourse') }}
          </el-button>
        </div>
      </div>

      <div class="teacher-portrait" :class="{ 'has-lesson': nextClass }">
        <span class="portrait-label">{{
          t('teacherOperations.dashboard.eyebrow')
        }}</span>
        <el-avatar
          :size="94"
          :src="profile.avatarUrl || undefined"
          class="portrait-avatar"
        >
          {{ teacherInitial }}
        </el-avatar>
        <strong>{{ teacherName }}</strong>
        <small>{{
          profile.teacherProfile?.title ||
          t('teacherOperations.dashboard.profileTitle')
        }}</small>
        <span v-if="isVerified" class="verification-pill">
          <CircleCheck aria-hidden="true" />
          {{ t('teacherOperations.dashboard.verification.verifiedBadge') }}
        </span>
        <RouterLink
          v-if="nextClass"
          class="next-class-chip"
          :to="
            nextClass.classroom?.id
              ? {
                  name: 'teacherLiveClass',
                  query: { classroomId: nextClass.classroom.id }
                }
              : {
                  name: 'teachingDocking',
                  query: { status: 'accepted', period: 'upcoming' }
                }
          "
        >
          <VideoCamera />
          <span>
            {{
              t('teacherOperations.dashboard.nextClass', {
                topic: nextClass.topic
              })
            }}
            <b>{{ formatTime(nextClass.scheduledStart) }}</b>
            <small
              >{{
                nextClass.classroom?.id
                  ? t('teacherOperations.appointments.classroom.enter')
                  : t('teacherOperations.dashboard.schedule.viewAll')
              }}
              →</small
            >
          </span>
        </RouterLink>
        <div v-else-if="acceptedTotal !== null" class="next-class-chip quiet">
          <CircleCheck />
          <span>
            {{ t('teacherOperations.dashboard.noNextClass') }}
            <b>{{ t('teacherOperations.dashboard.noNextClassHint') }}</b>
          </span>
        </div>
      </div>
    </section>

    <section
      v-if="!isVerified"
      class="verification-banner"
      role="status"
      aria-live="polite"
    >
      <div>
        <strong>{{
          t('teacherOperations.dashboard.verification.pendingTitle')
        }}</strong>
        <p>{{ t('teacherOperations.dashboard.verification.pendingBody') }}</p>
      </div>
      <RouterLink class="verification-link" to="/teacher/user">
        {{ t('teacherOperations.dashboard.verification.manageProfile') }}
        <Right aria-hidden="true" />
      </RouterLink>
    </section>

    <section class="stat-grid" aria-live="polite">
      <RouterLink
        v-for="stat in stats"
        :key="stat.label"
        :to="stat.to"
        :class="['stat-card', stat.tone]"
      >
        <span class="stat-icon"><component :is="stat.icon" /></span>
        <div>
          <strong>{{ stat.value }}</strong>
          <span>{{ stat.label }}</span>
          <small>{{ stat.note }}</small>
        </div>
      </RouterLink>
    </section>

    <section class="dashboard-grid">
      <section class="panel schedule-panel">
        <header class="panel-header">
          <div>
            <p>{{ t('teacherOperations.dashboard.schedule.eyebrow') }}</p>
            <h2>{{ t('teacherOperations.dashboard.schedule.title') }}</h2>
          </div>
          <el-button text type="primary" @click="goToAppointments()">
            {{ t('teacherOperations.dashboard.schedule.viewAll') }}
            <el-icon><Right /></el-icon>
          </el-button>
        </header>

        <el-alert
          v-if="appointmentError"
          class="resource-alert"
          type="error"
          show-icon
          :closable="false"
          :title="t('teacherOperations.dashboard.schedule.errorTitle')"
          :description="appointmentError"
        >
          <template #default>
            <el-button
              link
              type="primary"
              :icon="Refresh"
              @click="loadAppointmentResource"
            >
              {{ t('teacherOperations.common.retry') }}
            </el-button>
          </template>
        </el-alert>

        <div v-if="appointmentLoading" class="schedule-list">
          <el-skeleton v-for="item in 3" :key="item" :rows="2" animated />
        </div>
        <div v-else-if="appointments.length" class="schedule-list">
          <button
            v-for="appointment in appointments"
            :key="appointment.id"
            type="button"
            class="schedule-row"
            @click="goToAppointments(appointment.status)"
          >
            <span class="date-tile">
              <strong>{{ formatDay(appointment.scheduledStart) }}</strong>
              <small>{{ formatMonth(appointment.scheduledStart) }}</small>
            </span>
            <span class="schedule-copy">
              <span class="schedule-title">
                <strong>{{ appointment.topic }}</strong>
                <el-tag
                  :type="statusInfo(appointment.status).type"
                  size="small"
                >
                  {{ statusInfo(appointment.status).label }}
                </el-tag>
              </span>
              <small>
                {{
                  appointment.student?.displayName ||
                  t('teacherOperations.dashboard.schedule.anonymousStudent')
                }}
                · {{ formatTime(appointment.scheduledStart) }} ·
                {{
                  t('teacherOperations.common.minutes', {
                    count: appointment.durationMinutes
                  })
                }}
              </small>
            </span>
            <Right />
          </button>
        </div>
        <el-empty
          v-else-if="!appointmentError"
          :description="t('teacherOperations.dashboard.schedule.emptyTitle')"
        >
          <el-button type="primary" @click="goToCourses">
            {{ t('teacherOperations.dashboard.schedule.emptyAction') }}
          </el-button>
        </el-empty>
      </section>

      <aside class="panel studio-panel">
        <header class="panel-header">
          <div>
            <p>{{ t('teacherOperations.dashboard.studio.eyebrow') }}</p>
            <h2>{{ t('teacherOperations.dashboard.studio.title') }}</h2>
          </div>
          <el-icon class="studio-mark"><TrendCharts /></el-icon>
        </header>

        <el-skeleton v-if="courseLoading" :rows="2" animated />
        <el-alert
          v-else-if="courseError"
          class="resource-alert studio-alert"
          type="error"
          show-icon
          :closable="false"
          :title="t('teacherOperations.dashboard.studio.errorTitle')"
          :description="courseError"
        >
          <template #default>
            <el-button link :icon="Refresh" @click="loadCourseResource">
              {{ t('teacherOperations.common.retry') }}
            </el-button>
          </template>
        </el-alert>
        <div v-else-if="courseProgress.length" class="course-progress">
          <div v-for="item in courseProgress" :key="item.status">
            <span><i :class="item.status"></i>{{ item.label }}</span>
            <strong>{{ item.value }}</strong>
          </div>
        </div>
        <p v-else class="no-course-copy">
          {{ t('teacherOperations.dashboard.studio.empty') }}
        </p>

        <button type="button" class="studio-action" @click="goToCourses">
          <Collection />
          <span>
            <strong>{{
              t('teacherOperations.dashboard.studio.manageTitle')
            }}</strong>
            <small>{{
              t('teacherOperations.dashboard.studio.manageBody')
            }}</small>
          </span>
          <Right />
        </button>
        <button
          type="button"
          class="studio-action accent"
          @click="goToCreateCourse"
        >
          <EditPen />
          <span>
            <strong>{{
              t('teacherOperations.dashboard.studio.createTitle')
            }}</strong>
            <small>{{
              t('teacherOperations.dashboard.studio.createBody')
            }}</small>
          </span>
          <Right />
        </button>
      </aside>
    </section>
  </div>
</template>

<style scoped>
.teacher-dashboard {
  --ink: var(--color-ink, #102a2f);
  --muted: var(--color-ink-muted, #435658);
  --line: var(--color-line, rgba(16, 42, 47, 0.14));
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding-bottom: 44px;
  color: var(--ink);
}

.welcome-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 330px;
  gap: 48px;
  align-items: center;
  overflow: hidden;
  min-height: 300px;
  border-radius: var(--radius-hero, 24px);
  padding: 46px 52px;
  color: #fffdf7;
  background:
    radial-gradient(
      circle at 82% 16%,
      rgba(184, 138, 59, 0.2),
      transparent 24%
    ),
    repeating-linear-gradient(
      145deg,
      transparent 0 25px,
      rgba(255, 255, 255, 0.025) 25px 26px
    ),
    var(--color-ink, #102a2f);
  box-shadow: var(--shadow-raised, 0 20px 54px rgba(16, 42, 47, 0.16));
}

.eyebrow,
.panel-header p,
.portrait-label {
  margin: 0;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.eyebrow {
  color: #d6b56f;
}

.welcome-copy h1 {
  max-width: 800px;
  margin: 15px 0 0;
  font-family: var(--font-display);
  font-size: clamp(34px, 4vw, 52px);
  line-height: 1.18;
}

.welcome-copy > p:last-of-type {
  max-width: 720px;
  margin: 18px 0 0;
  color: rgba(255, 253, 247, 0.72);
  font-size: 15px;
  line-height: 1.75;
}

.welcome-actions {
  display: flex;
  gap: 10px;
  margin-top: 28px;
}

.welcome-actions :deep(.el-button) {
  min-height: 44px;
}

.welcome-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.teacher-portrait {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  border: 1px solid rgba(255, 253, 247, 0.15);
  border-radius: var(--radius-card, 16px);
  padding: 23px 22px;
  background: rgba(255, 253, 247, 0.07);
}

.portrait-label {
  color: rgba(214, 181, 111, 0.82);
}

.portrait-avatar {
  margin: 18px 0 12px;
  border: 3px solid rgba(255, 253, 247, 0.2);
}

.teacher-portrait > strong {
  font-family: var(--font-display);
  font-size: 21px;
}

.teacher-portrait > small {
  margin-top: 3px;
  color: rgba(255, 253, 247, 0.72);
  font-size: 13px;
}

.verification-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding: 4px 12px;
  border: 1px solid rgba(119, 196, 163, 0.45);
  border-radius: var(--radius-pill, 999px);
  color: #bcebd6;
  background: rgba(119, 196, 163, 0.14);
  font-size: 12px;
  font-weight: 700;
}

.verification-pill svg {
  width: 14px;
  height: 14px;
}

.verification-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
  padding: 18px 22px;
  border: 1px solid
    color-mix(in srgb, var(--color-gold, #b88a3b) 45%, transparent);
  border-radius: var(--radius-md, 16px);
  color: var(--ink);
  background: color-mix(
    in srgb,
    var(--color-gold, #b88a3b) 14%,
    var(--color-surface, #fffdf7)
  );
}

.verification-banner strong {
  display: block;
  font-size: 15px;
}

.verification-banner p {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.55;
}

.verification-link {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  border: 1px solid var(--color-ink, #102a2f);
  border-radius: var(--radius-sm, 10px);
  color: var(--color-surface, #fffdf7);
  background: var(--color-ink, #102a2f);
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
}

.verification-link svg {
  width: 16px;
  height: 16px;
}

.next-class-chip {
  text-decoration: none;
  display: flex;
  width: 100%;
  gap: 10px;
  align-items: center;
  margin-top: 20px;
  border-radius: var(--radius-control, 10px);
  padding: 12px 14px;
  color: var(--ink);
  background: #d9c99e;
}

.next-class-chip.quiet {
  color: #fffdf7;
  background: rgba(255, 253, 247, 0.12);
}

.next-class-chip svg {
  width: 22px;
  flex: 0 0 auto;
}

.next-class-chip span {
  display: flex;
  min-width: 0;
  flex-direction: column;
  font-size: 12px;
}

.next-class-chip b {
  overflow: hidden;
  margin-top: 2px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-top: 20px;
}

.stat-card {
  color: var(--ink);
  text-decoration: none;
  display: flex;
  min-width: 0;
  gap: 16px;
  align-items: center;
  border: 1px solid var(--line);
  border-radius: var(--radius-card, 16px);
  padding: 20px;
  background: #fffdf7;
  box-shadow: 0 10px 26px rgba(16, 42, 47, 0.06);
}

.stat-icon {
  display: grid;
  width: 48px;
  height: 48px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--radius-control, 10px);
  color: var(--color-jade, #2f746b);
  background: #dce9e2;
}

.stat-icon svg {
  width: 23px;
}

.stat-card.gold .stat-icon {
  color: #7a5915;
  background: #f0e4c3;
}

.stat-card:hover,
.stat-card:focus-visible {
  border-color: var(--color-jade);
  box-shadow: 0 5px 18px rgb(29 68 55 / 12%);
}

.next-class-chip[href]:hover,
.next-class-chip[href]:focus-visible {
  background: #f1e5c4;
}

.stat-card.cinnabar .stat-icon {
  color: var(--color-cinnabar, #b64738);
  background: #f3ded8;
}

.stat-card.ink .stat-icon {
  color: #fffdf7;
  background: var(--ink);
}

.stat-card > div {
  display: grid;
  min-width: 0;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  column-gap: 9px;
}

.stat-card strong {
  font-family: var(--font-display);
  font-size: 30px;
}

.stat-card span {
  overflow: hidden;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stat-card small {
  grid-column: 1 / -1;
  margin-top: 3px;
  color: var(--muted);
  font-size: 12px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(300px, 0.72fr);
  gap: 20px;
  margin-top: 20px;
}

.panel {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-card, 16px);
  padding: 26px;
  background: #fffdf7;
  box-shadow: 0 12px 30px rgba(16, 42, 47, 0.07);
}

.panel-header {
  display: flex;
  gap: 18px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.panel-header p {
  color: var(--color-cinnabar, #b64738);
}

.panel-header h2 {
  margin: 4px 0 0;
  font-family: var(--font-display);
  font-size: 24px;
}

.teacher-dashboard :deep(.el-empty__description p) {
  color: var(--color-ink-muted, #435658);
}

.resource-alert {
  margin-bottom: 18px;
}

.schedule-list {
  display: grid;
  gap: 9px;
}

.schedule-row {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr) 18px;
  gap: 14px;
  align-items: center;
  width: 100%;
  min-height: 72px;
  border: 1px solid transparent;
  border-radius: var(--radius-control, 10px);
  padding: 10px 14px;
  text-align: left;
  color: inherit;
  background: #f2f1e9;
  cursor: pointer;
  transition: 170ms ease;
}

.schedule-row:hover {
  border-color: rgba(47, 116, 107, 0.22);
  background: #e9efe8;
  transform: translateX(3px);
}

.schedule-row:focus-visible,
.studio-action:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 2px;
}

.schedule-row > svg {
  width: 17px;
  color: var(--muted);
}

.date-tile {
  display: flex;
  height: 54px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-control, 10px);
  color: var(--color-jade, #2f746b);
  background: #dce9e2;
}

.date-tile strong {
  font-family: var(--font-display);
  font-size: 22px;
  line-height: 1;
}

.date-tile small {
  margin-top: 2px;
  font-size: 12px;
}

.schedule-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.schedule-title {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.schedule-title strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schedule-copy > small {
  overflow: hidden;
  margin-top: 6px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.studio-panel {
  color: #fffdf7;
  background:
    radial-gradient(
      circle at 100% 0,
      rgba(184, 138, 59, 0.18),
      transparent 34%
    ),
    var(--color-ink, #102a2f);
}

.studio-panel .panel-header p,
.studio-mark {
  color: #d6b56f;
}

.studio-mark {
  font-size: 27px;
}

.studio-alert :deep(.el-alert__content) {
  min-width: 0;
}

.course-progress {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 9px;
  margin-bottom: 18px;
}

.course-progress > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid rgba(255, 253, 247, 0.1);
  border-radius: var(--radius-control, 10px);
  padding: 10px 12px;
  background: rgba(255, 253, 247, 0.06);
}

.course-progress span {
  display: flex;
  gap: 7px;
  align-items: center;
  color: rgba(255, 253, 247, 0.72);
  font-size: 12px;
}

.course-progress i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #b6aaa0;
}

.course-progress i.published {
  background: #77c4a3;
}

.no-course-copy {
  color: rgba(255, 253, 247, 0.65);
}

.studio-action {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 17px;
  gap: 12px;
  align-items: center;
  width: 100%;
  min-height: 68px;
  margin-top: 9px;
  border: 1px solid rgba(255, 253, 247, 0.12);
  border-radius: var(--radius-control, 10px);
  padding: 14px;
  text-align: left;
  color: #fffdf7;
  background: rgba(255, 253, 247, 0.07);
  cursor: pointer;
  transition: 180ms ease;
}

.studio-action:hover {
  background: rgba(255, 253, 247, 0.13);
  transform: translateY(-2px);
}

.studio-action.accent {
  color: var(--ink);
  background: #d9c99e;
}

.studio-action > svg:first-child {
  width: 25px;
}

.studio-action > svg:last-child {
  width: 16px;
}

.studio-action span {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.studio-action small {
  margin-top: 3px;
  color: inherit;
  opacity: 0.78;
  font-size: 12px;
}

@media (max-width: 1080px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 820px) {
  .welcome-panel {
    grid-template-columns: 1fr;
    gap: 18px;
    padding: 38px 30px;
  }

  .teacher-portrait:not(.has-lesson),
  .teacher-portrait > :not(.next-class-chip) {
    display: none;
  }
  .teacher-portrait.has-lesson {
    border: none;
    padding: 0;
    background: transparent;
  }
  .next-class-chip {
    margin-top: 0;
  }
}

@media (max-width: 640px) {
  .teacher-dashboard {
    padding-bottom: 28px;
  }

  .welcome-panel {
    border-radius: 0;
    padding: 34px 20px;
  }

  .welcome-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .welcome-actions :deep(.el-button) {
    width: 100%;
    margin-left: 0;
  }

  .stat-grid {
    grid-template-columns: 1fr;
    padding-inline: 16px;
  }

  .dashboard-grid {
    padding-inline: 16px;
  }

  .panel {
    padding: 20px 16px;
  }

  .panel-header {
    align-items: flex-start;
  }

  .schedule-row {
    grid-template-columns: 48px minmax(0, 1fr);
    gap: 10px;
    padding-inline: 10px;
  }

  .schedule-row > svg {
    display: none;
  }

  .date-tile {
    height: 48px;
  }

  .schedule-title {
    align-items: flex-start;
    flex-direction: column;
    gap: 4px;
  }

  .course-progress {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .schedule-row,
  .studio-action {
    transition: none;
  }
}
</style>
