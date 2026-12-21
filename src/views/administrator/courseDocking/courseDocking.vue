<script setup>
import { computed, nextTick, onMounted, onUpdated, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  Connection,
  Refresh,
  Search,
  User,
  View
} from '@element-plus/icons-vue'

import { getAppointments } from '@/api/platform'
import ScheduleWindow from '@/views/workspace/ScheduleWindow.vue'
import {
  normalizeScheduleWindow,
  scheduleBounds
} from '@/views/workspace/scheduleWindow'

const VALID_STATUSES = [
  'pending',
  'accepted',
  'completed',
  'rejected',
  'cancelled'
]
const PAGE_SIZES = [10, 20, 50]
const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()

const appointments = ref([])
const activeStatus = ref('')
const period = computed(() => normalizeScheduleWindow(route.query.period))
const searchKeyword = ref('')
const loading = ref(false)
const loadError = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const detailVisible = ref(false)
const selectedAppointment = ref(null)
const paginationWrap = ref(null)
let requestSequence = 0

const dateLocale = computed(() => (locale.value === 'zh' ? 'zh-CN' : 'en-US'))
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const statusOptions = computed(() => [
  { label: t('administratorOperations.common.all'), value: '' },
  ...VALID_STATUSES.map((value) => ({
    label: t('administratorOperations.docking.statuses.' + value),
    value
  }))
])
const statusType = {
  pending: 'warning',
  accepted: 'success',
  completed: 'primary',
  rejected: 'danger',
  cancelled: 'info'
}
const statusLabel = (status) =>
  VALID_STATUSES.includes(status)
    ? t('administratorOperations.docking.statuses.' + status)
    : t('administratorOperations.docking.statuses.unknown')

const formatDate = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(dateLocale.value, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        weekday: 'short'
      }).format(date)
}
const formatTime = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(dateLocale.value, {
        hour: '2-digit',
        minute: '2-digit'
      }).format(date)
}
const formatDateTime = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(dateLocale.value, {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(date)
}
const avatarText = (name, fallback) =>
  String(name || fallback)
    .trim()
    .slice(0, 1)
    .toLocaleUpperCase()
const queryNumber = (value, fallback) => {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

const hydrateFromRoute = () => {
  const status = String(route.query.status || '')
  activeStatus.value = VALID_STATUSES.includes(status) ? status : ''
  searchKeyword.value = String(route.query.q || '').slice(0, 160)
  currentPage.value = queryNumber(route.query.page, 1)
  const requestedSize = queryNumber(route.query.pageSize, 10)
  pageSize.value = PAGE_SIZES.includes(requestedSize) ? requestedSize : 10
}

const loadAppointments = async () => {
  const sequence = ++requestSequence
  loading.value = true
  loadError.value = ''
  try {
    const data = await getAppointments({
      page: currentPage.value,
      pageSize: pageSize.value,
      status: activeStatus.value || undefined,
      search:
        String(route.query.q || '')
          .trim()
          .slice(0, 160) || undefined,
      ...scheduleBounds(period.value)
    })
    if (sequence !== requestSequence) return
    appointments.value = Array.isArray(data?.items) ? data.items : []
    total.value = Number(data?.pagination?.total || 0)
    const lastPage = Math.max(1, Number(data?.pagination?.totalPages || 1))
    if (currentPage.value > lastPage && total.value > 0) {
      await updateQuery({ page: lastPage }, { replace: true })
    }
  } catch (error) {
    if (sequence !== requestSequence) return
    appointments.value = []
    total.value = 0
    loadError.value =
      locale.value === 'zh' && error?.response?.data?.msg
        ? error.response.data.msg
        : t('administratorOperations.docking.loadError')
  } finally {
    if (sequence === requestSequence) loading.value = false
  }
}

const serializedQuery = (state) => {
  const query = {}
  if (state.q) query.q = state.q
  if (state.status) query.status = state.status
  if (state.period !== 'all') query.period = state.period
  if (state.page > 1) query.page = String(state.page)
  if (state.pageSize !== 10) query.pageSize = String(state.pageSize)
  return query
}
const updateQuery = async (changes = {}, { replace = false } = {}) => {
  const query = serializedQuery({
    q: String(route.query.q || '').trim(),
    period: period.value,
    status: activeStatus.value,
    page: currentPage.value,
    pageSize: pageSize.value,
    ...changes
  })
  await (replace ? router.replace : router.push)({ query })
}
const submitSearch = () =>
  updateQuery({ q: searchKeyword.value.trim(), page: 1 })
const clearSearch = () => {
  searchKeyword.value = ''
  return updateQuery({ q: '', page: 1 })
}
const clearFilters = () => {
  searchKeyword.value = ''
  return updateQuery({ q: '', status: '', period: 'all', page: 1 })
}
const showDetail = (appointment) => {
  selectedAppointment.value = appointment
  detailVisible.value = true
}

const syncPaginationSelectLabel = () => {
  const root = paginationWrap.value
  if (!root) return
  const label = locale.value === 'zh' ? '每页显示条数' : 'Items per page'
  const targets = root.querySelectorAll(
    '.el-pagination__sizes input.el-select__input, .el-pagination__sizes .el-select__wrapper'
  )
  for (const el of targets) {
    if (el.getAttribute('aria-label') !== label) {
      el.setAttribute('aria-label', label)
    }
  }
}

onMounted(() => {
  nextTick(syncPaginationSelectLabel)
})

onUpdated(() => {
  syncPaginationSelectLabel()
})

watch([total, pageSize, locale], () => {
  nextTick(syncPaginationSelectLabel)
})

watch(
  () => route.fullPath,
  () => {
    hydrateFromRoute()
    loadAppointments()
  },
  { immediate: true }
)
</script>

<template>
  <div class="admin-docking">
    <section class="overview-hero" aria-labelledby="docking-title">
      <div>
        <p class="eyebrow">
          {{ t('administratorOperations.docking.eyebrow') }}
        </p>
        <h1 id="docking-title">
          {{ t('administratorOperations.docking.title') }}
        </h1>
        <p>{{ t('administratorOperations.docking.description') }}</p>
        <span class="timezone-note tabular-nums">
          {{
            t('administratorOperations.docking.timezone', {
              timezone: timeZone
            })
          }}
        </span>
      </div>
      <span class="hero-seal" aria-hidden="true">{{
        locale === 'zh' ? '约' : 'AP'
      }}</span>
    </section>

    <section class="data-panel" aria-labelledby="ledger-title">
      <header class="panel-header">
        <div>
          <p class="eyebrow">
            {{ t('administratorOperations.docking.panelEyebrow') }}
          </p>
          <h2 id="ledger-title">
            {{ t('administratorOperations.docking.panelTitle') }}
          </h2>
          <span class="tabular-nums">
            {{
              t('administratorOperations.docking.resultCount', { count: total })
            }}
            ·
            {{
              t('administratorOperations.docking.pageCount', {
                count: appointments.length
              })
            }}
          </span>
        </div>
        <form
          class="header-actions"
          role="search"
          @submit.prevent="submitSearch"
        >
          <el-input
            v-model="searchKeyword"
            :prefix-icon="Search"
            clearable
            maxlength="160"
            :aria-label="t('administratorOperations.common.search')"
            :placeholder="
              t('administratorOperations.docking.searchPlaceholder')
            "
            @clear="clearSearch"
          />
          <el-button native-type="submit" type="primary">
            {{ t('administratorOperations.common.search') }}
          </el-button>
          <el-button
            :icon="Refresh"
            :loading="loading"
            :aria-label="t('administratorOperations.common.refresh')"
            @click="loadAppointments"
          />
        </form>
      </header>

      <div
        class="status-tabs"
        role="tablist"
        :aria-label="t('administratorOperations.docking.filterLabel')"
      >
        <button
          v-for="option in statusOptions"
          :key="option.value || 'all'"
          type="button"
          role="tab"
          :aria-selected="activeStatus === option.value"
          :class="{ active: activeStatus === option.value }"
          @click="updateQuery({ status: option.value, page: 1 })"
        >
          {{ option.label }}
        </button>
      </div>

      <ScheduleWindow
        :model-value="period"
        @update:model-value="(value) => updateQuery({ period: value, page: 1 })"
      />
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
            {{ t('administratorOperations.common.retry') }}
          </el-button>
        </template>
      </el-alert>

      <div v-if="loading" class="record-list" aria-live="polite">
        <article
          v-for="item in 4"
          :key="item"
          class="record-card skeleton-card"
        >
          <el-skeleton :rows="3" animated />
        </article>
      </div>

      <div v-else-if="appointments.length" class="record-list">
        <article
          v-for="appointment in appointments"
          :key="appointment.id"
          :class="['record-card', 'record-card--' + appointment.status]"
        >
          <div class="schedule">
            <span class="tabular-nums">{{
              formatDate(appointment.scheduledStart)
            }}</span>
            <strong class="tabular-nums"
              >{{ formatTime(appointment.scheduledStart) }}–{{
                formatTime(appointment.scheduledEnd)
              }}</strong
            >
            <small class="tabular-nums">{{
              t('administratorOperations.common.minutes', {
                count: appointment.durationMinutes
              })
            }}</small>
          </div>

          <div class="people">
            <div class="person">
              <el-avatar
                :size="40"
                :src="appointment.student?.avatarUrl || undefined"
              >
                {{
                  avatarText(
                    appointment.student?.displayName,
                    t('administratorOperations.docking.learner')
                  )
                }}
              </el-avatar>
              <span>
                <small>{{
                  t('administratorOperations.docking.learner')
                }}</small>
                <strong>{{
                  appointment.student?.displayName ||
                  t('administratorOperations.docking.anonymousLearner')
                }}</strong>
              </span>
            </div>
            <Connection class="connection-icon" aria-hidden="true" />
            <div class="person">
              <el-avatar
                :size="40"
                :src="appointment.teacher?.avatarUrl || undefined"
              >
                {{
                  avatarText(
                    appointment.teacher?.displayName,
                    t('administratorOperations.docking.teacher')
                  )
                }}
              </el-avatar>
              <span>
                <small>{{
                  t('administratorOperations.docking.teacher')
                }}</small>
                <strong>{{
                  appointment.teacher?.displayName ||
                  t('administratorOperations.docking.unnamedTeacher')
                }}</strong>
              </span>
            </div>
          </div>

          <div class="lesson">
            <span class="label">{{
              t('administratorOperations.docking.lesson')
            }}</span>
            <h3>{{ appointment.topic }}</h3>
            <p>
              {{
                appointment.course?.title ||
                t('administratorOperations.docking.standaloneTopic')
              }}
            </p>
          </div>

          <div class="classroom">
            <span class="label">{{
              t('administratorOperations.docking.classroom')
            }}</span>
            <template v-if="appointment.classroom">
              <strong class="tabular-nums">{{
                appointment.classroom.roomCode
              }}</strong>
              <small>{{ appointment.classroom.status }}</small>
            </template>
            <template v-else>
              <strong>{{
                t('administratorOperations.docking.notCreated')
              }}</strong>
              <small>{{
                t('administratorOperations.docking.createdAfterAcceptance')
              }}</small>
            </template>
          </div>

          <div class="record-actions">
            <el-tag :type="statusType[appointment.status] || 'info'">
              {{ statusLabel(appointment.status) }}
            </el-tag>
            <el-button
              text
              type="primary"
              :icon="View"
              @click="showDetail(appointment)"
            >
              {{ t('administratorOperations.common.viewDetails') }}
            </el-button>
          </div>
        </article>
      </div>

      <div v-else-if="!loadError" class="empty-state">
        <span aria-hidden="true">{{ locale === 'zh' ? '录' : '0' }}</span>
        <h2>{{ t('administratorOperations.docking.emptyTitle') }}</h2>
        <p>{{ t('administratorOperations.docking.emptyDescription') }}</p>
        <el-button plain @click="clearFilters">
          {{ t('administratorOperations.docking.clearFilters') }}
        </el-button>
      </div>

      <footer v-if="total > 0" ref="paginationWrap" class="pagination-footer">
        <span class="tabular-nums">{{
          t('administratorOperations.docking.resultCount', { count: total })
        }}</span>
        <el-pagination
          background
          :current-page="currentPage"
          :page-size="pageSize"
          :page-sizes="PAGE_SIZES"
          layout="sizes, prev, pager, next"
          :total="total"
          @current-change="(page) => updateQuery({ page })"
          @size-change="(size) => updateQuery({ pageSize: size, page: 1 })"
        />
      </footer>
    </section>

    <el-dialog
      v-model="detailVisible"
      width="min(680px, calc(100vw - 24px))"
      align-center
      destroy-on-close
      :title="t('administratorOperations.docking.detailsTitle')"
    >
      <section v-if="selectedAppointment" class="detail-sheet">
        <header>
          <h2>{{ selectedAppointment.topic }}</h2>
          <el-tag :type="statusType[selectedAppointment.status] || 'info'">
            {{ statusLabel(selectedAppointment.status) }}
          </el-tag>
        </header>
        <div class="detail-people">
          <div>
            <User /><span
              ><small>{{ t('administratorOperations.docking.learner') }}</small
              ><strong>{{
                selectedAppointment.student?.displayName
              }}</strong></span
            >
          </div>
          <Connection />
          <div>
            <User /><span
              ><small>{{ t('administratorOperations.docking.teacher') }}</small
              ><strong>{{
                selectedAppointment.teacher?.displayName
              }}</strong></span
            >
          </div>
        </div>
        <dl>
          <div>
            <dt>{{ t('administratorOperations.docking.scheduledTime') }}</dt>
            <dd class="tabular-nums">
              {{ formatDateTime(selectedAppointment.scheduledStart) }}
            </dd>
          </div>
          <div>
            <dt>{{ t('administratorOperations.docking.duration') }}</dt>
            <dd class="tabular-nums">
              {{
                t('administratorOperations.common.minutes', {
                  count: selectedAppointment.durationMinutes
                })
              }}
            </dd>
          </div>
          <div>
            <dt>{{ t('administratorOperations.docking.course') }}</dt>
            <dd>
              {{
                selectedAppointment.course?.title ||
                t('administratorOperations.docking.standaloneTopic')
              }}
            </dd>
          </div>
          <div>
            <dt>{{ t('administratorOperations.docking.roomCode') }}</dt>
            <dd class="tabular-nums">
              {{
                selectedAppointment.classroom?.roomCode ||
                t('administratorOperations.docking.notCreated')
              }}
            </dd>
          </div>
          <div class="wide">
            <dt>{{ t('administratorOperations.docking.learnerRequest') }}</dt>
            <dd>
              {{
                selectedAppointment.message ||
                t('administratorOperations.docking.noRequest')
              }}
            </dd>
          </div>
          <div class="wide">
            <dt>{{ t('administratorOperations.docking.teacherReply') }}</dt>
            <dd>
              {{
                selectedAppointment.responseNote ||
                t('administratorOperations.docking.noReply')
              }}
            </dd>
          </div>
          <div class="wide technical">
            <dt>{{ t('administratorOperations.docking.appointmentId') }}</dt>
            <dd>{{ selectedAppointment.id }}</dd>
          </div>
        </dl>
      </section>
      <template #footer>
        <el-button type="primary" @click="detailVisible = false">{{
          t('administratorOperations.common.close')
        }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.admin-docking {
  width: 100%;
  min-width: 0;
  color: var(--color-ink);
}
.overview-hero {
  display: flex;
  min-height: 224px;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  overflow: hidden;
  padding: clamp(28px, 4vw, 48px);
  border-radius: var(--radius-xl);
  color: var(--color-surface);
  background:
    linear-gradient(
      90deg,
      transparent 0 48px,
      rgba(255, 255, 255, 0.035) 49px 50px
    ),
    linear-gradient(
      0deg,
      transparent 0 48px,
      rgba(255, 255, 255, 0.035) 49px 50px
    ),
    radial-gradient(
      circle at 90% 25%,
      rgba(184, 137, 54, 0.28),
      transparent 30%
    ),
    linear-gradient(128deg, var(--color-ink), var(--color-ink-soft));
  background-size:
    50px 50px,
    50px 50px,
    auto,
    auto;
  box-shadow: var(--shadow-md);
}
.overview-hero > div {
  min-width: 0;
  max-width: 780px;
}
.eyebrow,
.label {
  margin: 0;
  color: var(--color-gold);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.data-panel .eyebrow,
.data-panel .label {
  color: var(--color-cinnabar);
}
.overview-hero h1 {
  margin: 12px 0 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 4vw, 3.25rem);
  font-weight: 700;
  line-height: 1.15;
}
.overview-hero p:not(.eyebrow) {
  max-width: 720px;
  margin: 16px 0 0;
  color: rgba(255, 253, 248, 0.8);
  line-height: 1.65;
}
.timezone-note {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  margin-top: 20px;
  padding: 4px 12px;
  border: 1px solid rgba(255, 253, 248, 0.22);
  border-radius: var(--radius-pill);
  color: rgba(255, 253, 248, 0.9);
  background: rgba(255, 253, 248, 0.08);
  font-family: var(--font-mono);
  font-size: 0.76rem;
}
.hero-seal {
  display: grid;
  width: 92px;
  height: 92px;
  flex: 0 0 auto;
  place-items: center;
  margin-inline: 28px;
  border: 2px solid rgba(255, 253, 248, 0.65);
  border-radius: var(--radius-md);
  color: #fffdf8;
  background: linear-gradient(
    145deg,
    var(--color-cinnabar),
    var(--color-cinnabar-hover)
  );
  box-shadow: var(--shadow-md);
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 700;
  transform: rotate(-3deg);
}
.data-panel {
  min-width: 0;
  margin-top: var(--space-5);
  padding: clamp(18px, 3vw, 30px);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}
.panel-header {
  display: flex;
  gap: 24px;
  align-items: flex-end;
  justify-content: space-between;
}
.panel-header h2 {
  margin: 4px 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.55rem, 3vw, 2rem);
  font-weight: 700;
  line-height: 1.2;
}
.panel-header > div > span,
.pagination-footer > span {
  display: inline-block;
  margin-top: 4px;
  color: var(--color-muted);
  font-size: 0.82rem;
}
.header-actions {
  display: grid;
  width: min(580px, 55%);
  grid-template-columns: minmax(200px, 1fr) auto 44px;
  gap: 8px;
}
.header-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}
.header-actions :deep(.el-input__wrapper),
.header-actions :deep(.el-button),
.status-tabs button,
.record-actions :deep(.el-button),
.load-alert :deep(.el-button) {
  min-height: 44px;
}
.status-tabs {
  display: flex;
  max-width: 100%;
  gap: 8px;
  overflow-x: auto;
  margin: 22px 0 18px;
  padding: 18px 0 4px;
  border-top: 1px solid var(--color-line);
}
.status-tabs button {
  flex: 0 0 auto;
  padding: 8px 16px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  color: var(--color-muted);
  background: var(--color-paper-soft);
  font-weight: 600;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}
.status-tabs button:hover {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
}
.status-tabs button.active {
  border-color: var(--color-ink);
  color: var(--color-surface);
  background: var(--color-ink);
  box-shadow: var(--shadow-xs);
  font-weight: 700;
}
.status-tabs button:active {
  transform: scale(0.985);
}
.status-tabs button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}
.load-alert {
  margin-bottom: 18px;
}
.record-list {
  display: grid;
  gap: 10px;
}
.record-card {
  position: relative;
  display: grid;
  min-width: 0;
  grid-template-columns:
    155px minmax(250px, 1.2fr) minmax(170px, 0.9fr)
    155px 130px;
  gap: 18px;
  align-items: center;
  overflow: hidden;
  padding: 18px 18px 18px 22px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}
.record-card::before {
  position: absolute;
  inset: 0 auto 0 0;
  width: 4px;
  background: var(--color-muted);
  content: '';
}
.record-card--pending::before {
  background: var(--color-gold);
}
.record-card--accepted::before,
.record-card--completed::before {
  background: var(--color-jade);
}
.record-card--rejected::before,
.record-card--cancelled::before {
  background: var(--color-cinnabar);
}
.record-card:hover {
  border-color: var(--color-line-jade);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}
.skeleton-card {
  display: block;
  min-height: 112px;
}
.schedule,
.classroom {
  display: flex;
  min-width: 0;
  flex-direction: column;
}
.schedule {
  padding-right: 16px;
  border-right: 1px solid var(--color-line);
}
.schedule span,
.schedule small,
.classroom small,
.person small,
.lesson p {
  color: var(--color-muted);
  font-size: 0.75rem;
}
.schedule strong {
  margin: 4px 0;
  font-weight: 700;
}
.people {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr) 20px minmax(0, 1fr);
  gap: 8px;
  align-items: center;
}
.person {
  display: flex;
  min-width: 0;
  gap: 9px;
  align-items: center;
}
.person :deep(.el-avatar) {
  flex: 0 0 auto;
}
.person > span,
.record-actions {
  display: flex;
  min-width: 0;
  flex-direction: column;
}
.person strong,
.lesson h3,
.lesson p,
.classroom strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.connection-icon {
  width: 18px;
  color: var(--color-jade);
}
.lesson {
  min-width: 0;
}
.lesson h3 {
  margin: 4px 0 2px;
  font-size: 0.95rem;
  font-weight: 700;
}
.lesson p {
  margin: 0;
}
.classroom strong {
  margin-top: 4px;
  color: var(--color-jade);
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 600;
}
.record-actions {
  gap: 6px;
  align-items: flex-end;
}
.empty-state {
  display: flex;
  min-height: 300px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 24px;
  border: 1px dashed var(--color-line-strong);
  border-radius: var(--radius-md);
  text-align: center;
  background: var(--color-paper);
}
.empty-state > span {
  display: grid;
  width: 58px;
  height: 58px;
  place-items: center;
  border: 1px solid rgba(179, 66, 52, 0.34);
  border-radius: var(--radius-md);
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
}
.empty-state h2 {
  margin: 16px 0 6px;
  font-family: var(--font-display);
  font-weight: 700;
}
.empty-state p {
  margin: 0 0 18px;
  color: var(--color-muted);
}
.pagination-footer {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--color-line);
}
.detail-sheet header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-line);
}
.detail-sheet h2 {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 700;
}
.detail-people {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 26px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  margin: 20px 0;
}
.detail-people > div {
  display: flex;
  min-width: 0;
  gap: 10px;
  align-items: center;
  padding: 12px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-sm);
  background: var(--color-jade-soft);
}
.detail-people svg {
  width: 20px;
  flex: 0 0 auto;
  color: var(--color-jade);
}
.detail-people span {
  display: flex;
  min-width: 0;
  flex-direction: column;
}
.detail-people small {
  color: var(--color-muted);
  font-size: 0.75rem;
}
.detail-people strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.detail-sheet dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}
.detail-sheet dl > div {
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-paper-soft);
}
.detail-sheet .wide {
  grid-column: 1 / -1;
}
.detail-sheet dt {
  color: var(--color-muted);
  font-size: 0.75rem;
  font-weight: 600;
}
.detail-sheet dd {
  margin: 4px 0 0;
  overflow-wrap: anywhere;
}
.technical dd {
  font-family: var(--font-mono);
  font-size: 0.75rem;
}
@media (prefers-reduced-motion: reduce) {
  .status-tabs button,
  .record-card {
    transition: none;
  }
}
@media (max-width: 1120px) {
  .record-card {
    grid-template-columns: 145px minmax(250px, 1fr) minmax(160px, 0.8fr) 130px;
  }
  .classroom {
    grid-column: 2 / 4;
  }
  .record-actions {
    grid-column: 4;
    grid-row: 1 / 3;
  }
}
@media (max-width: 800px) {
  .hero-seal {
    display: none;
  }
  .panel-header {
    align-items: stretch;
    flex-direction: column;
  }
  .header-actions {
    width: 100%;
  }
  .record-card {
    grid-template-columns: 130px minmax(0, 1fr);
  }
  .lesson,
  .classroom,
  .record-actions {
    grid-column: 1 / -1;
  }
  .record-actions {
    grid-row: auto;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
  .pagination-footer {
    align-items: flex-start;
    flex-direction: column;
  }
  .pagination-footer :deep(.el-pagination__sizes) {
    display: none;
  }
}
@media (max-width: 560px) {
  .overview-hero {
    min-height: 0;
    padding: 24px 20px;
    border-radius: var(--radius-lg);
  }
  .data-panel {
    padding: 16px 12px;
    border-radius: var(--radius-md);
  }
  .header-actions {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .header-actions > :last-child {
    grid-column: 1 / -1;
    width: 100%;
  }
  .record-card {
    grid-template-columns: 1fr;
    gap: 14px;
    padding: 16px 16px 16px 20px;
  }
  .schedule {
    padding: 0 0 12px;
    border-right: 0;
    border-bottom: 1px solid var(--color-line);
  }
  .lesson,
  .classroom,
  .record-actions {
    grid-column: 1;
  }
  .detail-people,
  .detail-sheet dl {
    grid-template-columns: 1fr;
  }
  .detail-people > svg {
    display: none;
  }
  .detail-sheet .wide {
    grid-column: 1;
  }
  .pagination-footer {
    overflow: hidden;
  }
  .pagination-footer :deep(.el-pagination) {
    max-width: 100%;
    flex-wrap: wrap;
  }
}
</style>
