<script setup>
import { ElMessage } from 'element-plus'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import ScheduleWindow from '@/views/workspace/ScheduleWindow.vue'
import {
  normalizeScheduleWindow,
  scheduleBounds
} from '@/views/workspace/scheduleWindow'
import {
  Check,
  Clock,
  Connection,
  CopyDocument,
  Refresh,
  Search,
  UserFilled,
  VideoCamera
} from '@element-plus/icons-vue'

import {
  getAppointments,
  getClassroomJoinInfo,
  respondToAppointment
} from '@/api/platform'
import { useUserStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { locale, t } = useI18n()
const isVerified = computed(() =>
  Boolean(userStore.profile?.teacherProfile?.verifiedAt)
)

const allowedStatuses = [
  'pending',
  'accepted',
  'completed',
  'rejected',
  'cancelled'
]
const appointments = ref([])
const activeStatus = ref('')
const period = computed(() => normalizeScheduleWindow(route.query.period))
const searchInput = ref('')
const appliedSearch = ref('')
const page = ref(1)
const pageSize = ref(12)
const pagination = ref({
  page: 1,
  pageSize: 12,
  total: 0,
  totalPages: 0
})
const loading = ref(false)
const loadError = ref('')
const actionLoading = ref(false)
const responseDialogVisible = ref(false)
const responseAction = ref('accept')
const selectedAppointment = ref(null)
const responseNote = ref('')
const classroomDialogVisible = ref(false)
const classroomLoadingId = ref('')
const classroomInfo = ref(null)
let requestSequence = 0

const statusOptions = computed(() =>
  ['', ...allowedStatuses].map((value) => ({
    value,
    label: t(`teacherOperations.appointments.statuses.${value || 'all'}`)
  }))
)

const getStatusMeta = (status) => {
  const resolved = allowedStatuses.includes(status) ? status : 'cancelled'
  const typeMap = {
    pending: 'warning',
    accepted: 'success',
    completed: '',
    rejected: 'danger',
    cancelled: 'info'
  }

  return {
    label: allowedStatuses.includes(status)
      ? t(`teacherOperations.common.status.${status}`)
      : t('teacherOperations.common.unknown'),
    type: typeMap[resolved],
    className: `status-${resolved}`
  }
}

const queryValue = (value) =>
  Array.isArray(value) ? String(value[0] || '') : String(value || '')

const normalizePage = (value) => {
  const parsed = Number.parseInt(queryValue(value), 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

const dateTimeFormatter = (options) =>
  new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', options)

const formatDate = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return t('teacherOperations.appointments.dateUnavailable')
  }
  return dateTimeFormatter({
    month: 'long',
    day: 'numeric',
    weekday: 'short'
  }).format(date)
}

const formatTime = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateTimeFormatter({
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date)
}

const formatDateTime = (value) => {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) {
    return t('teacherOperations.appointments.dateUnavailable')
  }
  return dateTimeFormatter({
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date)
}

const avatarText = (name) =>
  String(name || t('teacherOperations.appointments.anonymousStudent'))
    .trim()
    .slice(0, 1)

const loadAppointments = async () => {
  const sequence = ++requestSequence
  loading.value = true
  loadError.value = ''

  try {
    const data = await getAppointments({
      page: page.value,
      pageSize: pageSize.value,
      search: appliedSearch.value || undefined,
      status: activeStatus.value || undefined,
      ...scheduleBounds(period.value)
    })
    if (sequence !== requestSequence) return

    appointments.value = Array.isArray(data?.items) ? data.items : []
    pagination.value = data?.pagination || {
      page: page.value,
      pageSize: pageSize.value,
      total: 0,
      totalPages: 0
    }
  } catch {
    if (sequence !== requestSequence) return
    appointments.value = []
    pagination.value = {
      page: page.value,
      pageSize: pageSize.value,
      total: 0,
      totalPages: 0
    }
    loadError.value = t('teacherOperations.appointments.errorTitle')
  } finally {
    if (sequence === requestSequence) loading.value = false
  }
}

const syncFromRoute = () => {
  const nextStatus = queryValue(route.query.status)
  activeStatus.value = allowedStatuses.includes(nextStatus) ? nextStatus : ''
  appliedSearch.value = queryValue(route.query.q).trim()
  searchInput.value = appliedSearch.value
  page.value = normalizePage(route.query.page)
  loadAppointments()
}

const updateRoute = (changes) => {
  const query = { ...route.query, ...changes }

  for (const key of ['status', 'q', 'page', 'period']) {
    if (
      query[key] === '' ||
      query[key] === null ||
      query[key] === undefined ||
      (key === 'page' && Number(query[key]) === 1) ||
      (key === 'period' && query[key] === 'all')
    ) {
      delete query[key]
    } else {
      query[key] = String(query[key])
    }
  }

  const unchanged =
    queryValue(query.status) === queryValue(route.query.status) &&
    queryValue(query.period) === queryValue(route.query.period) &&
    queryValue(query.q) === queryValue(route.query.q) &&
    normalizePage(query.page) === normalizePage(route.query.page)

  if (unchanged) {
    loadAppointments()
    return
  }

  router.push({ path: route.path, query })
}

const changeStatus = (status) => {
  updateRoute({ status, page: undefined })
}

const applySearch = () => {
  updateRoute({ q: searchInput.value.trim(), page: undefined })
}

const clearSearch = () => {
  searchInput.value = ''
  updateRoute({ q: undefined, page: undefined })
}

const changePage = (nextPage) => {
  updateRoute({ page: nextPage })
}

const openResponseDialog = (appointment, action) => {
  selectedAppointment.value = appointment
  responseAction.value = action
  responseNote.value = ''
  responseDialogVisible.value = true
}

const submitResponse = async () => {
  if (!selectedAppointment.value) return
  if (
    responseAction.value === 'reject' &&
    responseNote.value.trim().length < 2
  ) {
    ElMessage.warning(
      t('teacherOperations.appointments.response.rejectNoteRequired')
    )
    return
  }

  actionLoading.value = true
  try {
    await respondToAppointment(selectedAppointment.value.id, {
      action: responseAction.value,
      note: responseNote.value.trim()
    })
    responseDialogVisible.value = false
    ElMessage.success(
      t(
        responseAction.value === 'accept'
          ? 'teacherOperations.appointments.response.accepted'
          : 'teacherOperations.appointments.response.rejected'
      )
    )
    await loadAppointments()
  } catch (error) {
    ElMessage.error(
      t(
        error?.response?.status === 409
          ? 'teacherOperations.appointments.response.conflict'
          : 'teacherOperations.appointments.response.failed'
      )
    )
  } finally {
    actionLoading.value = false
  }
}

const enterClassroom = async (appointment) => {
  if (!appointment.classroom?.id) {
    ElMessage.warning(t('teacherOperations.appointments.classroom.notReady'))
    return
  }

  classroomLoadingId.value = appointment.id
  try {
    classroomInfo.value = {
      ...(await getClassroomJoinInfo(appointment.classroom.id)),
      appointment
    }
    classroomDialogVisible.value = true
  } catch {
    ElMessage.error(t('teacherOperations.appointments.classroom.loadFailed'))
  } finally {
    classroomLoadingId.value = ''
  }
}

const copyRoomCode = async () => {
  try {
    await navigator.clipboard.writeText(classroomInfo.value?.roomCode || '')
    ElMessage.success(t('teacherOperations.appointments.classroom.copySuccess'))
  } catch {
    ElMessage.warning(t('teacherOperations.appointments.classroom.copyFailed'))
  }
}

const goToClassroom = () => {
  if (!classroomInfo.value?.classroomId) return
  classroomDialogVisible.value = false
  router.push({
    name: 'teacherLiveClass',
    query: { classroomId: classroomInfo.value.classroomId }
  })
}

watch(
  () => [
    route.query.status,
    route.query.q,
    route.query.page,
    route.query.period
  ],
  syncFromRoute,
  { immediate: true }
)
</script>

<template>
  <div class="docking-page">
    <section class="docking-hero">
      <div class="hero-copy">
        <p class="eyebrow">{{ t('teacherOperations.appointments.eyebrow') }}</p>
        <h1>{{ t('teacherOperations.appointments.title') }}</h1>
        <p>{{ t('teacherOperations.appointments.lead') }}</p>
      </div>
      <div class="hero-summary" aria-live="polite">
        <span class="summary-kicker">{{
          t('teacherOperations.appointments.summary')
        }}</span>
        <strong class="tabular-nums">{{ pagination.total }}</strong>
        <small>{{ t('teacherOperations.appointments.summaryHint') }}</small>
      </div>
    </section>

    <section class="workspace-panel">
      <div v-if="!isVerified" class="verification-notice" role="status">
        <div>
          <strong>{{
            t('teacherOperations.appointments.verification.pendingTitle')
          }}</strong>
          <p>
            {{ t('teacherOperations.appointments.verification.pendingBody') }}
          </p>
        </div>
        <RouterLink class="verification-action" to="/teacher/user">
          {{ t('teacherOperations.appointments.verification.goToProfile') }}
        </RouterLink>
      </div>

      <header class="workspace-header">
        <div
          class="status-tabs"
          role="group"
          :aria-label="t('teacherOperations.appointments.filterLabel')"
        >
          <button
            v-for="option in statusOptions"
            :key="option.value"
            type="button"
            :class="['status-tab', { active: activeStatus === option.value }]"
            :aria-pressed="activeStatus === option.value"
            :data-testid="`appointment-status-${option.value || 'all'}`"
            @click="changeStatus(option.value)"
          >
            {{ option.label }}
          </button>
        </div>
        <el-button :icon="Refresh" :loading="loading" @click="loadAppointments">
          {{ t('teacherOperations.common.refresh') }}
        </el-button>
      </header>

      <div class="filter-controls">
        <form class="search-row" role="search" @submit.prevent="applySearch">
          <div class="search-input" data-testid="appointment-search">
            <el-input
              v-model="searchInput"
              clearable
              size="large"
              :prefix-icon="Search"
              :placeholder="
                t('teacherOperations.appointments.searchPlaceholder')
              "
              :aria-label="t('teacherOperations.appointments.searchLabel')"
              @clear="clearSearch"
            />
          </div>
          <el-button type="primary" size="large" native-type="submit">
            {{ t('teacherOperations.appointments.search') }}
          </el-button>
        </form>

        <ScheduleWindow
          :model-value="period"
          @update:model-value="
            (value) => updateRoute({ period: value, page: 1 })
          "
        />
      </div>
      <p v-if="appliedSearch" class="search-caption">
        {{
          t('teacherOperations.appointments.searchCaption', {
            query: appliedSearch
          })
        }}
      </p>

      <el-alert
        v-if="loadError"
        class="load-alert"
        type="error"
        show-icon
        :closable="false"
        :title="loadError"
      >
        <template #default>
          <el-button link type="primary" @click="loadAppointments">
            {{ t('teacherOperations.common.retry') }}
          </el-button>
        </template>
      </el-alert>

      <div
        v-if="loading"
        class="appointment-list"
        role="status"
        :aria-label="t('teacherOperations.appointments.loading')"
      >
        <article
          v-for="item in 3"
          :key="item"
          class="appointment-card skeleton-card"
        >
          <el-skeleton :rows="3" animated />
        </article>
      </div>

      <div v-else-if="appointments.length" class="appointment-list">
        <article
          v-for="appointment in appointments"
          :key="appointment.id"
          :class="[
            'appointment-card',
            getStatusMeta(appointment.status).className
          ]"
        >
          <div class="date-block">
            <span>{{ formatDate(appointment.scheduledStart) }}</span>
            <strong class="tabular-nums">{{
              formatTime(appointment.scheduledStart)
            }}</strong>
            <small class="tabular-nums"
              >— {{ formatTime(appointment.scheduledEnd) }}</small
            >
          </div>

          <div class="student-block">
            <el-avatar
              :size="52"
              :src="appointment.student?.avatarUrl || undefined"
            >
              {{ avatarText(appointment.student?.displayName) }}
            </el-avatar>
            <div>
              <span class="section-label">
                {{ t('teacherOperations.appointments.learner') }}
              </span>
              <strong>{{
                appointment.student?.displayName ||
                t('teacherOperations.appointments.anonymousStudent')
              }}</strong>
              <small class="tabular-nums">
                {{
                  t('teacherOperations.common.minutes', {
                    count: appointment.durationMinutes
                  })
                }}
                · {{ t('teacherOperations.appointments.onlineLesson') }}
              </small>
            </div>
          </div>

          <div class="lesson-block">
            <div class="lesson-heading">
              <div>
                <span class="section-label">
                  {{ t('teacherOperations.appointments.lessonBrief') }}
                </span>
                <h2>{{ appointment.topic }}</h2>
              </div>
              <el-tag
                :type="getStatusMeta(appointment.status).type"
                effect="light"
              >
                {{ getStatusMeta(appointment.status).label }}
              </el-tag>
            </div>
            <p>
              {{
                appointment.message ||
                t('teacherOperations.appointments.noMessage')
              }}
            </p>
            <div class="lesson-meta">
              <span v-if="appointment.course">
                <Connection />
                {{ appointment.course.title }}
              </span>
              <span v-if="appointment.classroom" class="tabular-nums">
                <VideoCamera />
                {{
                  t('teacherOperations.appointments.classroomCode', {
                    code: appointment.classroom.roomCode
                  })
                }}
              </span>
              <span v-if="appointment.responseNote">
                <Check />
                {{
                  t('teacherOperations.appointments.responseNote', {
                    note: appointment.responseNote
                  })
                }}
              </span>
            </div>
          </div>

          <div class="card-actions">
            <template v-if="appointment.status === 'pending'">
              <el-button
                type="primary"
                @click="openResponseDialog(appointment, 'accept')"
              >
                {{ t('teacherOperations.appointments.actions.accept') }}
              </el-button>
              <el-button
                plain
                @click="openResponseDialog(appointment, 'reject')"
              >
                {{ t('teacherOperations.appointments.actions.reject') }}
              </el-button>
            </template>
            <el-button
              v-else-if="
                appointment.status === 'accepted' && appointment.classroom
              "
              type="primary"
              :icon="VideoCamera"
              :loading="classroomLoadingId === appointment.id"
              @click="enterClassroom(appointment)"
            >
              {{ t('teacherOperations.appointments.actions.enterClassroom') }}
            </el-button>
            <span v-else class="resolved-time tabular-nums">
              <Clock />
              {{
                t('teacherOperations.common.updatedAt', {
                  date: formatDateTime(appointment.updatedAt)
                })
              }}
            </span>
          </div>
        </article>
      </div>

      <div v-else-if="!loadError" class="empty-state">
        <div class="empty-mark" aria-hidden="true">○</div>
        <h2>{{ t('teacherOperations.appointments.emptyTitle') }}</h2>
        <p>{{ t('teacherOperations.appointments.emptyBody') }}</p>
        <el-button plain :icon="Refresh" @click="loadAppointments">
          {{ t('teacherOperations.appointments.checkAgain') }}
        </el-button>
      </div>

      <div
        v-if="!loading && !loadError && pagination.totalPages > 1"
        class="pagination-wrap"
        :aria-label="t('teacherOperations.appointments.paginationLabel')"
      >
        <el-pagination
          :current-page="pagination.page"
          :page-size="pageSize"
          :page-count="pagination.totalPages"
          :pager-count="5"
          background
          layout="prev, pager, next"
          @current-change="changePage"
        />
      </div>
    </section>

    <el-dialog
      v-model="responseDialogVisible"
      width="min(520px, 92vw)"
      align-center
      destroy-on-close
      class="response-dialog"
      :title="
        t(
          responseAction === 'accept'
            ? 'teacherOperations.appointments.response.acceptTitle'
            : 'teacherOperations.appointments.response.rejectTitle'
        )
      "
    >
      <div v-if="selectedAppointment" class="dialog-brief">
        <span>{{ selectedAppointment.student?.displayName }}</span>
        <strong>{{ selectedAppointment.topic }}</strong>
        <small class="tabular-nums">{{
          formatDateTime(selectedAppointment.scheduledStart)
        }}</small>
      </div>
      <el-input
        v-model="responseNote"
        type="textarea"
        :rows="4"
        :aria-label="
          t(
            responseAction === 'accept'
              ? 'teacherOperations.appointments.response.acceptTitle'
              : 'teacherOperations.appointments.response.rejectTitle'
          )
        "
        maxlength="300"
        show-word-limit
        :placeholder="
          t(
            responseAction === 'accept'
              ? 'teacherOperations.appointments.response.acceptPlaceholder'
              : 'teacherOperations.appointments.response.rejectPlaceholder'
          )
        "
      />
      <template #footer>
        <el-button @click="responseDialogVisible = false">
          {{ t('teacherOperations.appointments.response.cancel') }}
        </el-button>
        <el-button
          :type="responseAction === 'accept' ? 'primary' : 'danger'"
          :loading="actionLoading"
          @click="submitResponse"
        >
          {{
            t(
              responseAction === 'accept'
                ? 'teacherOperations.appointments.response.confirmAccept'
                : 'teacherOperations.appointments.response.confirmReject'
            )
          }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="classroomDialogVisible"
      width="min(760px, 94vw)"
      align-center
      destroy-on-close
      class="classroom-dialog"
      :title="t('teacherOperations.appointments.classroom.dialogTitle')"
    >
      <section v-if="classroomInfo" class="classroom-pass">
        <div class="room-stage">
          <span class="live-indicator">
            <i></i>
            {{ t('teacherOperations.appointments.classroom.ready') }}
          </span>
          <div class="room-seal" aria-hidden="true">课</div>
          <h2>{{ classroomInfo.appointment.topic }}</h2>
          <p class="tabular-nums">
            {{ formatDateTime(classroomInfo.appointment.scheduledStart) }}
          </p>
        </div>
        <div class="room-details">
          <span class="section-label">
            {{ t('teacherOperations.appointments.classroom.access') }}
          </span>
          <h3>
            {{ t('teacherOperations.appointments.classroom.codeTitle') }}
          </h3>
          <button
            type="button"
            class="room-code tabular-nums"
            @click="copyRoomCode"
          >
            {{ classroomInfo.roomCode }}
            <CopyDocument />
          </button>
          <div class="participant-list">
            <div
              v-for="participant in classroomInfo.participants"
              :key="participant.id"
            >
              <el-avatar :size="38" :src="participant.avatarUrl || undefined">
                {{ avatarText(participant.displayName) }}
              </el-avatar>
              <span>
                <strong>{{ participant.displayName }}</strong>
                <small>{{
                  t(
                    participant.role === 'teacher'
                      ? 'teacherOperations.appointments.classroom.teacherRole'
                      : 'teacherOperations.appointments.classroom.studentRole'
                  )
                }}</small>
              </span>
              <UserFilled />
            </div>
          </div>
          <p class="room-note">
            {{ t('teacherOperations.appointments.classroom.securityNote') }}
          </p>
        </div>
      </section>
      <template #footer>
        <el-button type="primary" @click="goToClassroom">
          {{ t('teacherOperations.appointments.classroom.enter') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.docking-page {
  width: 100%;
  max-width: var(--content-max);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  color: var(--color-ink);
  background: var(--color-paper);
  box-shadow: var(--shadow-md);
}

.docking-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 270px;
  gap: 42px;
  align-items: center;
  min-height: 250px;
  padding: 44px 52px;
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 84% 20%,
      color-mix(in srgb, var(--color-gold) 24%, transparent),
      transparent 28%
    ),
    repeating-linear-gradient(
      135deg,
      transparent 0 24px,
      color-mix(in srgb, var(--color-surface) 3%, transparent) 24px 25px
    ),
    linear-gradient(125deg, var(--color-ink), var(--color-ink-soft));
}

.eyebrow,
.summary-kicker,
.section-label {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.eyebrow {
  margin: 0 0 14px;
  color: color-mix(in srgb, var(--color-gold) 55%, var(--color-surface));
}

.hero-copy h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(34px, 4vw, 52px);
  font-weight: 700;
  line-height: 1.15;
}

.hero-copy > p:last-child {
  max-width: 730px;
  margin: 18px 0 0;
  color: color-mix(in srgb, var(--color-surface) 76%, transparent);
  font-size: 15px;
  line-height: 1.8;
}

.hero-summary {
  border: 1px solid color-mix(in srgb, var(--color-surface) 18%, transparent);
  border-radius: var(--radius-lg);
  padding: 24px 26px;
  background: color-mix(in srgb, var(--color-surface) 8%, transparent);
}

.summary-kicker {
  display: block;
  color: color-mix(in srgb, var(--color-gold) 55%, var(--color-surface));
}

.hero-summary > strong {
  display: block;
  margin-top: 5px;
  font-family: var(--font-display);
  font-size: 54px;
  font-weight: 700;
  line-height: 1;
}

.hero-summary > small {
  color: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.workspace-panel {
  padding: 28px 34px 42px;
}

.verification-notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 20px;
  padding: 16px 20px;
  border: 1px solid color-mix(in srgb, var(--color-gold) 45%, transparent);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-gold) 14%, var(--color-surface));
  box-shadow: var(--shadow-xs);
}

.verification-notice strong {
  display: block;
  font-size: 14px;
}

.verification-notice p {
  margin: 4px 0 0;
  color: var(--color-ink-muted);
  font-size: 13px;
}

.verification-action {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  padding: 0 14px;
  border-radius: var(--radius-sm);
  color: var(--color-surface);
  background: var(--color-ink);
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.verification-action:hover {
  background: var(--color-ink-soft);
  transform: translateY(-1px);
}

.verification-action:active {
  transform: translateY(0) scale(0.985);
}

.verification-action:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.workspace-header {
  display: flex;
  gap: 22px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.workspace-header :deep(.el-button) {
  min-height: 44px;
}

.status-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.status-tab {
  min-height: 44px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  padding: 10px 14px;
  color: var(--color-ink-muted);
  background: color-mix(in srgb, var(--color-surface) 70%, transparent);
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.status-tab:hover,
.status-tab.active {
  border-color: var(--color-line-jade);
  color: var(--color-jade);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.status-tab:focus-visible,
.room-code:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.filter-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px 20px;
  margin-bottom: 22px;
}

.search-row {
  display: flex;
  width: min(540px, 100%);
  flex: 1 1 320px;
  gap: 8px;
  margin: 0;
}

.search-input {
  min-width: 0;
  flex: 1;
}

.search-row :deep(.el-button) {
  min-height: 44px;
}

.filter-controls :deep(.date-range) {
  flex: 0 0 auto;
  margin: 0;
}

.search-caption {
  margin: -10px 0 20px;
  color: var(--color-ink-muted);
  font-size: 13px;
}

.load-alert {
  margin-bottom: 20px;
}

.appointment-list {
  display: grid;
  gap: 14px;
}

.appointment-card {
  position: relative;
  display: grid;
  grid-template-columns: 132px 190px minmax(260px, 1fr) 145px;
  gap: 22px;
  align-items: center;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: 22px 24px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.appointment-card:not(.skeleton-card):hover {
  border-color: var(--color-line-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.appointment-card::before {
  position: absolute;
  inset: 0 auto 0 0;
  width: 4px;
  background: var(--color-ink-subtle);
  content: '';
}

.appointment-card.status-pending::before {
  background: var(--color-gold);
}

.appointment-card.status-accepted::before {
  background: var(--color-jade);
}

.appointment-card.status-rejected::before {
  background: var(--color-cinnabar);
}

.skeleton-card {
  min-height: 140px;
}

.date-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  border-right: 1px solid var(--color-line);
  padding-right: 18px;
}

.date-block span {
  color: var(--color-jade);
  font-size: 12px;
  font-weight: 700;
}

.date-block strong {
  margin: 4px 0 -2px;
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 700;
}

.date-block small {
  color: var(--color-ink-muted);
}

.student-block {
  display: flex;
  gap: 12px;
  align-items: center;
  min-width: 0;
}

.student-block > div {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.section-label {
  color: var(--color-jade);
}

.student-block strong {
  overflow: hidden;
  margin-top: 3px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.student-block small {
  margin-top: 3px;
  color: var(--color-ink-muted);
  font-size: 12px;
}

.lesson-block {
  min-width: 0;
}

.lesson-heading {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  justify-content: space-between;
}

.lesson-heading h2 {
  margin: 4px 0 0;
  overflow-wrap: anywhere;
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 700;
}

.lesson-block > p {
  display: -webkit-box;
  margin: 9px 0 11px;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 13px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.lesson-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.lesson-meta span {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  color: var(--color-ink-subtle);
  font-size: 12px;
}

.lesson-meta svg {
  width: 14px;
}

.card-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: stretch;
}

.card-actions :deep(.el-button) {
  min-height: 44px;
}

.card-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.resolved-time {
  display: flex;
  gap: 5px;
  align-items: center;
  color: var(--color-ink-muted);
  font-size: 12px;
}

.resolved-time svg {
  width: 15px;
}

.empty-state {
  display: flex;
  min-height: 330px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--color-line-strong);
  border-radius: var(--radius-lg);
  padding: 30px;
  text-align: center;
  background: color-mix(in srgb, var(--color-surface) 70%, transparent);
}

.empty-state :deep(.el-button) {
  min-height: 44px;
}

.empty-mark {
  display: grid;
  width: 62px;
  height: 62px;
  place-items: center;
  border-radius: var(--radius-md);
  color: var(--color-jade);
  background: var(--color-jade-soft);
  font-family: var(--font-display);
  font-size: 26px;
}

.empty-state h2 {
  margin: 18px 0 4px;
  font-family: var(--font-display);
  font-weight: 700;
}

.empty-state p {
  margin: 0 0 20px;
  color: var(--color-ink-muted);
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 30px;
  overflow-x: auto;
  padding: 3px;
}

.dialog-brief {
  display: flex;
  flex-direction: column;
  margin-bottom: 18px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  padding: 15px 17px;
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.dialog-brief span,
.dialog-brief small {
  color: var(--color-ink-muted);
  font-size: 12px;
}

.dialog-brief strong {
  margin: 4px 0;
}

.classroom-pass {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}

.room-stage {
  display: flex;
  min-height: 390px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 34px;
  text-align: center;
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 50% 35%,
      color-mix(in srgb, var(--color-gold) 20%, transparent),
      transparent 34%
    ),
    linear-gradient(155deg, var(--color-ink), var(--color-ink-soft));
}

.live-indicator {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  color: color-mix(in srgb, var(--color-gold) 55%, var(--color-surface));
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.live-indicator i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-jade-soft);
  box-shadow: 0 0 0 5px
    color-mix(in srgb, var(--color-jade-soft) 20%, transparent);
}

.room-seal {
  display: grid;
  width: 82px;
  height: 82px;
  margin: 30px 0 22px;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--color-surface) 24%, transparent);
  border-radius: var(--radius-lg);
  font-family: var(--font-display);
  font-size: 37px;
  font-weight: 700;
  background: color-mix(in srgb, var(--color-surface) 8%, transparent);
}

.room-stage h2 {
  margin: 0;
  overflow-wrap: anywhere;
  font-family: var(--font-display);
  font-size: 23px;
  font-weight: 700;
}

.room-stage p {
  margin: 8px 0 0;
  color: color-mix(in srgb, var(--color-surface) 70%, transparent);
}

.room-details {
  min-width: 0;
  padding: 38px 34px;
}

.room-details h3 {
  margin: 6px 0 14px;
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 700;
}

.room-code {
  display: flex;
  width: 100%;
  min-height: 48px;
  align-items: center;
  justify-content: space-between;
  border: 1px dashed var(--color-line-jade);
  border-radius: var(--radius-sm);
  padding: 14px 16px;
  color: var(--color-jade);
  background: var(--color-jade-soft);
  font-family: var(--font-mono);
  font-weight: 700;
  cursor: copy;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.room-code:hover {
  border-color: var(--color-jade);
  background: var(--color-surface);
}

.room-code svg {
  width: 17px;
}

.participant-list {
  display: grid;
  gap: 9px;
  margin-top: 20px;
}

.participant-list > div {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 18px;
  gap: 11px;
  align-items: center;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  background: var(--color-surface);
}

.participant-list span {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.participant-list strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.participant-list small {
  color: var(--color-ink-muted);
  font-size: 12px;
}

.participant-list svg {
  width: 17px;
  color: var(--color-jade);
}

.room-note {
  margin: 18px 0 0;
  color: var(--color-ink-muted);
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 1120px) {
  .appointment-card {
    grid-template-columns: 120px minmax(160px, 0.65fr) minmax(260px, 1fr);
  }

  .card-actions {
    grid-column: 2 / -1;
    flex-direction: row;
    justify-content: flex-end;
  }
}

@media (max-width: 820px) {
  .docking-hero {
    grid-template-columns: 1fr;
    padding: 38px 28px;
  }

  .hero-summary {
    max-width: 320px;
  }

  .appointment-card {
    grid-template-columns: 115px minmax(0, 1fr);
  }

  .lesson-block,
  .card-actions {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .docking-page {
    border-radius: var(--radius-lg);
  }

  .docking-hero {
    gap: 26px;
    padding: 34px 20px;
  }

  .hero-summary {
    width: 100%;
    max-width: none;
  }

  .workspace-panel {
    padding: 22px 16px 34px;
  }

  .workspace-header {
    align-items: stretch;
    flex-direction: column;
  }

  .status-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .status-tab {
    flex: 0 0 auto;
  }

  .filter-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .search-row {
    flex: 1 1 auto;
    flex-direction: column;
  }

  .search-row :deep(.el-button) {
    width: 100%;
  }

  .filter-controls :deep(.date-range) {
    justify-content: space-between;
    width: 100%;
  }

  .appointment-card {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 20px;
  }

  .date-block {
    border-right: 0;
    border-bottom: 1px solid var(--color-line);
    padding: 0 0 14px;
  }

  .lesson-block,
  .card-actions {
    grid-column: auto;
  }

  .card-actions {
    flex-direction: column;
  }

  .classroom-pass {
    grid-template-columns: 1fr;
  }

  .room-stage {
    min-height: 280px;
  }

  .room-details {
    padding: 28px 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .verification-action,
  .status-tab,
  .appointment-card,
  .room-code {
    transition: none;
  }
}
</style>
