<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import {
  getNotifications,
  readAllNotifications,
  readNotification
} from '@/api/platform'

const router = useRouter()
const { locale, t } = useI18n()
const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      categories: {
        verification: '认证'
      },
      templates: {
        assignmentSubmitted: {
          title: '有新的作业提交',
          body: '学生提交了作业，点击查看详情并批阅。',
          bodyWithTitle: '学生提交了作业《{assignment}》，点击查看并批阅。'
        },
        submissionGraded: {
          title: '作业已批阅',
          body: '你的作业已完成批阅，点击查看分数与反馈。',
          bodyWithScore: '作业《{assignment}》已批阅，得分 {score}/{maxScore}。'
        },
        teacherVerificationRequested: {
          title: '收到教师认证审核请求',
          body: '有教师提交或更新了核心资质信息，请前往审核中心核验。',
          bodyWithTeacher: '{teacher}提交或更新了教师资质信息，等待审核。'
        }
      }
    },
    en: {
      categories: {
        verification: 'Verification'
      },
      templates: {
        assignmentSubmitted: {
          title: 'New assignment submission',
          body: 'A learner submitted an assignment. Open to review and grade.',
          bodyWithTitle:
            'A learner submitted “{assignment}”. Open to review and grade.'
        },
        submissionGraded: {
          title: 'Assignment graded',
          body: 'Your assignment has been graded. Open to view your score and feedback.',
          bodyWithScore: '“{assignment}” has been graded ({score}/{maxScore}).'
        },
        teacherVerificationRequested: {
          title: 'Teacher verification requested',
          body: 'A teacher submitted or updated core credentials for verification review.',
          bodyWithTeacher:
            '{teacher} submitted or updated teaching credentials for verification.'
        }
      }
    }
  }
})
const loading = ref(true)
const actionLoading = ref(false)
const errorMessage = ref('')
const items = ref([])
const unread = ref(0)
const status = ref('all')
const page = ref(1)
const pagination = ref({ page: 1, pageSize: 12, total: 0, totalPages: 0 })

const statusOptions = computed(() =>
  ['all', 'unread', 'read'].map((value) => ({
    value,
    label: t(`accountOperations.notifications.statuses.${value}`)
  }))
)

const emptyText = computed(() =>
  status.value === 'unread'
    ? t('accountOperations.notifications.emptyUnread')
    : t('accountOperations.notifications.emptyAll')
)

function formatTime(value) {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

function emitUnreadUpdate(unreadCount) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent('notifications:updated', {
      detail: { unreadCount: Number(unreadCount || 0) }
    })
  )
}

function category(type) {
  const value = String(type || '')
  if (value.startsWith('course.')) {
    return t('accountOperations.notifications.categories.course')
  }
  if (value.startsWith('appointment.')) {
    return t('accountOperations.notifications.categories.appointment')
  }
  if (value.startsWith('submission.') || value.startsWith('assignment.')) {
    return t('accountOperations.notifications.categories.assignment')
  }
  if (value.startsWith('teacher.')) {
    return localT('categories.verification')
  }
  return t('accountOperations.notifications.categories.system')
}

const systemNotificationTemplates = Object.freeze({
  'appointment.requested': 'appointmentRequested',
  'appointment.accepted': 'appointmentAccepted',
  'appointment.rejected': 'appointmentRejected',
  'appointment.cancelled': 'appointmentCancelled',
  'appointment.completed': 'appointmentCompleted',
  'course.submitted': 'courseSubmitted',
  'course.approved': 'courseApproved',
  'course.rejected': 'courseRejected',
  'teacher.verification.approved': 'teacherVerified',
  'teacher.verification.revoked': 'teacherRevoked'
})

const localNotificationTemplates = Object.freeze({
  'assignment.submitted': 'assignmentSubmitted',
  'submission.graded': 'submissionGraded',
  'teacher.verification_requested': 'teacherVerificationRequested',
  'teacher.verification.requested': 'teacherVerificationRequested',
  'teacher.verification.reset': 'teacherVerificationRequested'
})

function hasCjk(value) {
  return /[\u3400-\u9fff]/u.test(String(value || ''))
}

function renderLocalTemplate(localKey, field, payload) {
  if (field === 'body' && payload && typeof payload === 'object') {
    if (localKey === 'assignmentSubmitted' && payload.assignmentTitle) {
      return localT(`templates.${localKey}.bodyWithTitle`, {
        assignment: payload.assignmentTitle
      })
    }
    if (
      localKey === 'submissionGraded' &&
      payload.assignmentTitle &&
      payload.score !== undefined &&
      payload.maxScore !== undefined
    ) {
      return localT(`templates.${localKey}.bodyWithScore`, {
        assignment: payload.assignmentTitle,
        score: payload.score,
        maxScore: payload.maxScore
      })
    }
    if (
      localKey === 'teacherVerificationRequested' &&
      payload.teacherName &&
      !(locale.value === 'en' && hasCjk(payload.teacherName))
    ) {
      return localT(`templates.${localKey}.bodyWithTeacher`, {
        teacher: payload.teacherName
      })
    }
  }
  return localT(`templates.${localKey}.${field}`)
}

function notificationText(item, field) {
  const type = String(item?.type || '')
  const localKey = localNotificationTemplates[type]
  const globalKey = systemNotificationTemplates[type]
  const value = String(item?.[field] || '').trim()

  if (localKey && item?.payload && typeof item.payload === 'object') {
    const rendered = renderLocalTemplate(localKey, field, item.payload)
    if (!(locale.value === 'en' && hasCjk(rendered))) {
      return rendered
    }
  }

  if (locale.value !== 'en') {
    if (value) return value
    if (localKey) return renderLocalTemplate(localKey, field, item?.payload)
    if (globalKey) {
      return t(
        `accountOperations.notifications.templates.${globalKey}.${field}`
      )
    }
    return t(`accountOperations.notifications.templates.fallback.${field}`)
  }

  if (value && !hasCjk(value)) {
    return value
  }
  if (localKey) {
    return renderLocalTemplate(localKey, field, null)
  }
  if (globalKey) {
    return t(`accountOperations.notifications.templates.${globalKey}.${field}`)
  }
  return t(`accountOperations.notifications.templates.fallback.${field}`)
}

async function loadNotifications() {
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await getNotifications({
      status: status.value,
      page: page.value,
      pageSize: 12
    })
    items.value = Array.isArray(data?.items) ? data.items : []
    unread.value = Number(data?.unread || 0)
    emitUnreadUpdate(unread.value)
    pagination.value = data?.pagination || {
      page: page.value,
      pageSize: 12,
      total: 0,
      totalPages: 0
    }
  } catch {
    items.value = []
    errorMessage.value = t('accountOperations.notifications.loadFailed')
  } finally {
    loading.value = false
  }
}

function changeStatus(nextStatus) {
  if (status.value === nextStatus) return
  status.value = nextStatus
  page.value = 1
  loadNotifications()
}

async function openNotification(item) {
  if (!item.isRead) {
    try {
      const updated = await readNotification(item.id)
      Object.assign(item, updated)
      unread.value = Math.max(0, unread.value - 1)
      emitUnreadUpdate(unread.value)
    } catch {
      ElMessage.error(t('accountOperations.notifications.markReadFailed'))
      return
    }
  }

  if (item.link?.startsWith('/')) await router.push(item.link)
}

async function markAllRead() {
  actionLoading.value = true
  try {
    await readAllNotifications()
    unread.value = 0
    emitUnreadUpdate(0)
    ElMessage.success(t('accountOperations.notifications.allReadSuccess'))
    await loadNotifications()
  } catch {
    ElMessage.error(t('accountOperations.notifications.allReadFailed'))
  } finally {
    actionLoading.value = false
  }
}

function changePage(nextPage) {
  page.value = nextPage
  loadNotifications()
}

onMounted(loadNotifications)
</script>

<template>
  <section class="notice-room" aria-labelledby="notice-title">
    <header class="notice-header">
      <div>
        <p>{{ t('accountOperations.notifications.eyebrow') }}</p>
        <h1 id="notice-title">
          {{ t('accountOperations.notifications.title') }}
        </h1>
      </div>
      <div class="unread-counter" aria-live="polite">
        <strong>{{ unread }}</strong>
        <span>{{ t('accountOperations.notifications.unreadCount') }}</span>
      </div>
    </header>

    <nav
      class="notice-nav"
      :aria-label="t('accountOperations.notifications.filterLabel')"
    >
      <button
        v-for="option in statusOptions"
        :key="option.value"
        type="button"
        :class="{ active: status === option.value }"
        :aria-pressed="status === option.value"
        :data-testid="`notification-filter-${option.value}`"
        @click="changeStatus(option.value)"
      >
        {{ option.label }}
      </button>
      <el-button
        link
        :disabled="unread === 0"
        :loading="actionLoading"
        @click="markAllRead"
      >
        {{ t('accountOperations.notifications.markAllRead') }}
      </el-button>
    </nav>

    <div
      v-if="loading"
      class="notice-loading"
      role="status"
      :aria-label="t('accountOperations.notifications.loading')"
    >
      <el-skeleton :rows="6" animated />
    </div>
    <el-result v-else-if="errorMessage" icon="error" :title="errorMessage">
      <template #extra>
        <el-button type="primary" @click="loadNotifications">
          {{ t('accountOperations.notifications.retry') }}
        </el-button>
      </template>
    </el-result>
    <el-empty v-else-if="items.length === 0" :description="emptyText" />
    <div v-else class="notice-list">
      <article
        v-for="item in items"
        :key="item.id"
        class="notice-item"
        :class="{ unread: !item.isRead, actionable: item.link || !item.isRead }"
        :role="item.link || !item.isRead ? 'button' : undefined"
        :tabindex="item.link || !item.isRead ? 0 : undefined"
        @click="openNotification(item)"
        @keyup.enter="openNotification(item)"
        @keyup.space.prevent="openNotification(item)"
      >
        <span class="notice-dot" aria-hidden="true"></span>
        <div class="notice-content">
          <div class="notice-meta">
            <span>{{ category(item.type) }}</span>
            <time :datetime="item.createdAt">{{
              formatTime(item.createdAt)
            }}</time>
          </div>
          <h2>{{ notificationText(item, 'title') }}</h2>
          <p>{{ notificationText(item, 'body') }}</p>
        </div>
        <span v-if="item.link" class="notice-arrow" aria-hidden="true">↗</span>
      </article>
    </div>

    <div
      v-if="pagination.totalPages > 1"
      class="notice-pagination"
      :aria-label="t('accountOperations.notifications.paginationLabel')"
    >
      <el-pagination
        layout="prev, pager, next"
        :current-page="pagination.page"
        :page-count="pagination.totalPages"
        @current-change="changePage"
      />
    </div>
  </section>
</template>

<style scoped>
.notice-room {
  --ink: var(--color-ink, #102a2f);
  --muted: var(--color-muted, #53696b);
  --cinnabar: var(--color-cinnabar, #b64738);
  min-height: 100%;
  padding: clamp(26px, 5vw, 64px);
  color: var(--ink);
  background:
    radial-gradient(circle at 90% 8%, rgba(182, 71, 56, 0.08), transparent 25%),
    var(--color-surface, #fffdf7);
}

.notice-header,
.notice-nav,
.notice-item,
.notice-meta,
.unread-counter {
  display: flex;
}

.notice-header {
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 28px;
}

.notice-header p {
  margin: 0;
  color: var(--cinnabar);
  font: 700 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.17em;
  text-transform: uppercase;
}

.notice-header h1 {
  margin: 6px 0 0;
  font-family: var(--font-display);
  font-size: clamp(34px, 6vw, 58px);
  letter-spacing: -0.045em;
}

.unread-counter {
  align-items: baseline;
  gap: 8px;
  color: var(--cinnabar);
}

.unread-counter strong {
  font:
    500 clamp(36px, 6vw, 64px) ui-monospace,
    monospace;
}

.notice-nav {
  align-items: center;
  gap: 6px;
  margin-bottom: 22px;
  border-block: 1px solid var(--color-line, rgba(16, 42, 47, 0.18));
  padding: 10px 0;
}

.notice-nav button {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: var(--radius-control, 10px);
  padding: 8px 14px;
  color: var(--muted);
  background: transparent;
  cursor: pointer;
}

.notice-nav button:hover,
.notice-nav button.active {
  color: var(--color-surface, #fffdf7);
  background: var(--ink);
}

.notice-nav button:focus-visible,
.notice-item:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 2px;
}

.notice-nav :deep(.el-button) {
  min-height: 44px;
  margin-left: auto;
  color: var(--cinnabar);
}

.notice-list {
  border-top: 1px solid var(--ink);
}

.notice-item {
  position: relative;
  align-items: flex-start;
  gap: 18px;
  min-height: 72px;
  border-bottom: 1px solid var(--color-line, rgba(16, 42, 47, 0.18));
  padding: 22px 10px;
  transition:
    padding 0.2s ease,
    background 0.2s ease;
}

.notice-item.actionable {
  cursor: pointer;
}

.notice-item.actionable:hover,
.notice-item.actionable:focus-visible {
  padding-inline: 18px;
  background: rgba(16, 42, 47, 0.045);
}

.notice-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 auto;
  margin-top: 8px;
  border: 1px solid #8f9a9d;
  border-radius: 50%;
}

.unread .notice-dot {
  border-color: var(--cinnabar);
  background: var(--cinnabar);
  box-shadow: 0 0 0 5px rgba(182, 71, 56, 0.1);
}

.notice-content {
  min-width: 0;
  flex: 1;
}

.notice-meta {
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  color: var(--muted);
  font: 12px var(--font-mono, ui-monospace, monospace);
  letter-spacing: 0.08em;
}

.notice-content h2 {
  margin: 7px 0 5px;
  overflow-wrap: anywhere;
  font-family: var(--font-display);
  font-size: 19px;
}

.unread .notice-content h2 {
  color: var(--cinnabar);
}

.notice-content p {
  margin: 0;
  overflow-wrap: anywhere;
  color: #53686c;
  line-height: 1.7;
}

.notice-arrow {
  color: var(--cinnabar);
  font-size: 20px;
}

.notice-pagination {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}

@media (max-width: 640px) {
  .notice-room {
    padding-inline: 16px;
  }

  .notice-header {
    align-items: flex-start;
  }

  .notice-nav {
    flex-wrap: wrap;
  }

  .notice-nav :deep(.el-button) {
    width: 100%;
    margin-left: 0;
  }

  .notice-item {
    gap: 12px;
    padding-inline: 4px;
  }

  .notice-arrow {
    display: none;
  }

  .notice-meta {
    align-items: flex-start;
    flex-direction: column;
    gap: 4px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .notice-item {
    transition: none;
  }
}
</style>
