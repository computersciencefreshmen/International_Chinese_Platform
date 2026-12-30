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
        <strong class="tabular-nums">{{ unread }}</strong>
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
        @keydown.space.prevent="openNotification(item)"
      >
        <span class="notice-dot" aria-hidden="true"></span>
        <div class="notice-content">
          <div class="notice-meta">
            <span>{{ category(item.type) }}</span>
            <time class="tabular-nums" :datetime="item.createdAt">{{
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
  min-height: 100%;
  padding: clamp(24px, 4.5vw, 52px);
  color: var(--color-ink);
  background:
    radial-gradient(
      circle at 90% 8%,
      color-mix(in srgb, var(--color-cinnabar) 7%, transparent),
      transparent 28%
    ),
    var(--color-surface);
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
  flex-wrap: wrap;
  gap: 20px;
  margin-bottom: 24px;
}

.notice-header p {
  margin: 0;
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.notice-header h1 {
  margin: 6px 0 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 5vw, 3.25rem);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
}

.unread-counter {
  align-items: baseline;
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid rgba(179, 66, 52, 0.22);
  border-radius: var(--radius-md);
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
}

.unread-counter strong {
  font-family: var(--font-mono);
  font-size: clamp(1.75rem, 3.5vw, 2.5rem);
  font-weight: 700;
  line-height: 1;
}

.unread-counter span {
  font-size: 0.8125rem;
  font-weight: 600;
}

.notice-nav {
  align-items: center;
  gap: 8px;
  margin-bottom: 22px;
  border-block: 1px solid var(--color-line);
  padding: 10px 0;
}

.notice-nav button {
  min-width: 44px;
  min-height: 44px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  padding: 8px 16px;
  color: var(--color-ink-muted);
  background: transparent;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.notice-nav button:hover {
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.notice-nav button.active {
  border-color: var(--color-jade);
  color: #fffdf8;
  background: var(--color-jade);
}

.notice-nav button:focus-visible,
.notice-item:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.notice-nav :deep(.el-button) {
  min-height: 44px;
  margin-left: auto;
  color: var(--color-cinnabar);
  font-weight: 600;
}

.notice-list {
  display: grid;
  gap: 10px;
}

.notice-item {
  position: relative;
  align-items: flex-start;
  gap: 16px;
  min-height: 76px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  background: var(--color-paper-soft);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.notice-item.unread {
  border-color: rgba(179, 66, 52, 0.25);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.notice-item.actionable {
  cursor: pointer;
}

.notice-item.actionable:hover,
.notice-item.actionable:focus-visible {
  border-color: var(--color-line-jade);
  background: var(--color-surface-elevated);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}

.notice-dot {
  width: 9px;
  height: 9px;
  flex: 0 0 auto;
  margin-top: 7px;
  border: 1px solid var(--color-line-strong);
  border-radius: 50%;
  background: transparent;
}

.unread .notice-dot {
  border-color: var(--color-cinnabar);
  background: var(--color-cinnabar);
  box-shadow: 0 0 0 5px rgba(179, 66, 52, 0.12);
}

.notice-content {
  min-width: 0;
  flex: 1;
}

.notice-meta {
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  color: var(--color-ink-subtle);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.notice-content h2 {
  margin: 6px 0 4px;
  overflow-wrap: anywhere;
  font-family: var(--font-display);
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.35;
}

.unread .notice-content h2 {
  color: var(--color-cinnabar-hover);
}

.notice-content p {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--color-ink-muted);
  font-size: 0.92rem;
  line-height: 1.65;
}

.notice-arrow {
  display: inline-grid;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--radius-xs);
  color: var(--color-jade);
  background: var(--color-jade-soft);
  font-size: 1rem;
  font-weight: 700;
  transition: transform var(--transition-fast);
}

.notice-item.actionable:hover .notice-arrow {
  transform: translate(2px, -2px);
}

.notice-pagination {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}

@media (max-width: 640px) {
  .notice-room {
    padding: 20px 14px;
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
    padding: 14px;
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
  .notice-item,
  .notice-arrow {
    transition: none;
  }
}
</style>
