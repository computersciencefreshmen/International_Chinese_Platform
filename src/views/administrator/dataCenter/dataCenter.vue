<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { getAdminMetrics } from '@/api/platform'

const { locale, t } = useI18n()
const metrics = ref(null)
const isLoading = ref(false)
const loadError = ref('')
const dateLocale = computed(() => (locale.value === 'zh' ? 'zh-CN' : 'en-US'))

const teacherVerificationStats = computed(() => {
  const data = metrics.value
  const total = Number(data?.teachers?.total ?? data?.users?.teachers ?? 0)
  const verified = Number(data?.teachers?.verified ?? 0)
  const pendingVerification = Number(
    data?.teachers?.pendingVerification ?? Math.max(0, total - verified)
  )
  const verifiedRate = total > 0 ? Math.round((verified / total) * 100) : 0
  return { total, verified, pendingVerification, verifiedRate }
})

const metricCards = computed(() => {
  const data = metrics.value
  if (!data) return []
  const tv = teacherVerificationStats.value
  return [
    {
      label: t('administratorOperations.data.users'),
      value: data.users?.total || 0,
      detail: t('administratorOperations.data.usersDetail', {
        students: data.users?.students || 0,
        teachers: data.users?.teachers || 0
      }),
      tone: 'ink'
    },
    {
      label: t('administratorOperations.data.courses'),
      value: data.courses?.total || 0,
      detail: t('administratorOperations.data.coursesDetail', {
        count: data.courses?.published || 0
      }),
      tone: 'jade'
    },
    {
      label: t('administratorOperations.data.pendingCourses'),
      value: data.courses?.pending || 0,
      detail: t('administratorOperations.data.pendingCoursesDetail', {
        count: data.reviews?.total || 0
      }),
      tone: 'gold'
    },
    {
      label: t('administratorOperations.data.teacherVerification'),
      value: tv.pendingVerification,
      detail: t('administratorOperations.data.teacherVerificationDetail', {
        verified: tv.verified,
        pending: tv.pendingVerification
      }),
      tone: 'gold'
    },
    {
      label: t('administratorOperations.data.activeAppointments'),
      value: data.learning?.activeAppointments || 0,
      detail: t('administratorOperations.data.activeAppointmentsDetail', {
        count: data.learning?.appointments || 0
      }),
      tone: 'jade'
    },
    {
      label: t('administratorOperations.data.pendingGrading'),
      value: data.learning?.pendingGrading || 0,
      detail: t('administratorOperations.data.pendingGradingDetail', {
        count: data.learning?.submissions || 0
      }),
      tone: 'cinnabar'
    }
  ]
})

const courseStatusRows = computed(() => {
  const courses = metrics.value?.courses
  if (!courses) return []
  const total = Number(courses.total || 0)
  const rows = [
    {
      key: 'published',
      value: courses.published || 0,
      color: 'var(--color-jade)'
    },
    { key: 'pending', value: courses.pending || 0, color: 'var(--color-gold)' },
    { key: 'draft', value: courses.draft || 0, color: 'var(--color-muted)' },
    {
      key: 'rejected',
      value: courses.rejected || 0,
      color: 'var(--color-cinnabar)'
    },
    {
      key: 'archived',
      value: courses.archived || 0,
      color: 'var(--color-ink-soft)'
    }
  ]
  return rows.map((item) => ({
    ...item,
    label: t('administratorOperations.data.statuses.' + item.key),
    percentage: total > 0 ? Math.round((Number(item.value) / total) * 100) : 0
  }))
})

const reviewApprovalRate = computed(() => {
  const reviews = metrics.value?.reviews
  const reviewed =
    Number(reviews?.approved || 0) + Number(reviews?.rejected || 0)
  return reviewed > 0
    ? Math.round((Number(reviews.approved || 0) / reviewed) * 100)
    : 0
})

const loadMetrics = async () => {
  isLoading.value = true
  loadError.value = ''
  try {
    metrics.value = await getAdminMetrics()
  } catch (error) {
    metrics.value = null
    loadError.value =
      locale.value === 'zh' && error?.response?.data?.msg
        ? error.response.data.msg
        : t('administratorOperations.data.loadError')
  } finally {
    isLoading.value = false
  }
}

const formatDate = (value) => {
  const date = new Date(value)
  return !value || Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(dateLocale.value, {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(date)
}

const actionKeys = {
  'course.created': 'courseCreated',
  'course.updated': 'courseUpdated',
  'course.submitted': 'courseSubmitted',
  'course.approved': 'courseApproved',
  'course.rejected': 'courseRejected',
  'appointment.created': 'appointmentCreated',
  'appointment.requested': 'appointmentRequested',
  'appointment.accepted': 'appointmentAccepted',
  'appointment.rejected': 'appointmentRejected',
  'appointment.cancelled': 'appointmentCancelled',
  'appointment.completed': 'appointmentCompleted',
  'assignment.created': 'assignmentCreated',
  'assignment.updated': 'assignmentUpdated',
  'assignment.published': 'assignmentPublished',
  'assignment.closed': 'assignmentClosed',
  'submission.submitted': 'submissionSubmitted',
  'submission.graded': 'submissionGraded',
  'teacher.verification.approved': 'teacherVerificationApproved',
  'teacher.verification.revoked': 'teacherVerificationRevoked',
  'teacher.verification.reset': 'teacherVerificationReset',
  'administrator.bootstrapped': 'administratorBootstrapped',
  'profile.updated': 'profileUpdated',
  'password.updated': 'passwordUpdated'
}
const entityKeys = [
  'course',
  'appointment',
  'assignment',
  'submission',
  'teacher',
  'user'
]
const getActionLabel = (action) => {
  const key = actionKeys[action]
  return key
    ? t('administratorOperations.data.actions.' + key)
    : action || t('administratorOperations.common.system')
}
const getRoleLabel = (role) =>
  ['student', 'teacher', 'administrator'].includes(role)
    ? t('administratorOperations.data.roles.' + role)
    : t('administratorOperations.common.system')
const translatedState = (value) =>
  ['published', 'pending', 'draft', 'rejected', 'archived'].includes(value)
    ? t('administratorOperations.data.statuses.' + value)
    : value
const getActivityDetail = (activity) => {
  const details = activity.details || {}
  if (details.previousStatus && details.nextStatus) {
    return (
      translatedState(details.previousStatus) +
      ' → ' +
      translatedState(details.nextStatus)
    )
  }
  if (details.decision) {
    return t('administratorOperations.data.decision', {
      decision: translatedState(details.decision)
    })
  }
  if (activity.entityType && activity.entityId) {
    const entityLabel = entityKeys.includes(activity.entityType)
      ? t('administratorOperations.data.entities.' + activity.entityType)
      : activity.entityType
    return entityLabel + ' · ' + String(activity.entityId).slice(0, 8)
  }
  return t('administratorOperations.data.activityFallback')
}

loadMetrics()
</script>

<template>
  <section class="data-center">
    <header class="dashboard-header">
      <div>
        <p class="eyebrow">{{ t('administratorOperations.data.eyebrow') }}</p>
        <h1>{{ t('administratorOperations.data.title') }}</h1>
        <p>{{ t('administratorOperations.data.description') }}</p>
      </div>
      <div class="header-actions">
        <div v-if="metrics?.generatedAt" class="generated-time">
          <span>{{ t('administratorOperations.data.generatedAt') }}</span>
          <strong class="tabular-nums">{{
            formatDate(metrics.generatedAt)
          }}</strong>
        </div>
        <el-button :loading="isLoading" @click="loadMetrics">
          {{ t('administratorOperations.common.refresh') }}
        </el-button>
      </div>
    </header>

    <section
      v-if="isLoading && !metrics"
      class="metric-grid"
      aria-live="polite"
    >
      <article v-for="index in 6" :key="index" class="metric-skeleton">
        <el-skeleton animated :rows="2" />
      </article>
    </section>

    <section v-else-if="loadError" class="error-panel" role="alert">
      <span aria-hidden="true">!</span>
      <h2>{{ t('administratorOperations.data.loadErrorTitle') }}</h2>
      <p>{{ loadError }}</p>
      <el-button type="primary" @click="loadMetrics">
        {{ t('administratorOperations.common.retry') }}
      </el-button>
    </section>

    <template v-else-if="metrics">
      <section
        class="metric-grid"
        :aria-label="t('administratorOperations.data.metricsLabel')"
      >
        <article
          v-for="(item, index) in metricCards"
          :key="item.label"
          class="metric-card"
          :class="'tone-' + item.tone"
        >
          <span class="metric-index tabular-nums">0{{ index + 1 }}</span>
          <p>{{ item.label }}</p>
          <strong class="tabular-nums">{{ item.value }}</strong>
          <small class="tabular-nums">{{ item.detail }}</small>
        </article>
      </section>

      <section class="insight-grid">
        <article class="course-health panel">
          <div class="panel-heading">
            <div>
              <p class="section-label">
                {{ t('administratorOperations.data.pipelineEyebrow') }}
              </p>
              <h2>{{ t('administratorOperations.data.pipelineTitle') }}</h2>
            </div>
            <span class="tabular-nums">
              {{
                t('administratorOperations.data.courseCount', {
                  count: metrics.courses?.total || 0
                })
              }}
            </span>
          </div>
          <div class="status-chart">
            <div
              v-for="item in courseStatusRows"
              :key="item.key"
              class="status-row"
            >
              <div>
                <span
                  ><i :style="{ background: item.color }"></i
                  >{{ item.label }}</span
                >
                <strong class="tabular-nums"
                  >{{ item.value }}
                  <small>/ {{ item.percentage }}%</small></strong
                >
              </div>
              <div
                class="bar-track"
                role="progressbar"
                :aria-label="item.label"
                :aria-valuenow="item.percentage"
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <span
                  :style="{
                    width: item.percentage + '%',
                    background: item.color
                  }"
                ></span>
              </div>
            </div>
          </div>
        </article>

        <article class="quality-card panel">
          <p class="section-label">
            {{ t('administratorOperations.data.qualityEyebrow') }}
          </p>
          <h2>{{ t('administratorOperations.data.qualityTitle') }}</h2>
          <div
            class="approval-ring"
            :style="{ '--rate': reviewApprovalRate * 3.6 + 'deg' }"
          >
            <div>
              <strong class="tabular-nums">{{ reviewApprovalRate }}%</strong>
              <span>{{ t('administratorOperations.data.approvalRate') }}</span>
            </div>
          </div>
          <div class="review-summary">
            <div>
              <span>{{ t('administratorOperations.data.approved') }}</span
              ><strong class="tabular-nums">{{
                metrics.reviews?.approved || 0
              }}</strong>
            </div>
            <div>
              <span>{{ t('administratorOperations.data.rejected') }}</span
              ><strong class="tabular-nums">{{
                metrics.reviews?.rejected || 0
              }}</strong>
            </div>
          </div>
        </article>

        <article class="learning-card panel">
          <p class="section-label">
            {{ t('administratorOperations.data.learningEyebrow') }}
          </p>
          <h2>{{ t('administratorOperations.data.learningTitle') }}</h2>
          <div class="learning-flow">
            <div>
              <span>{{ t('administratorOperations.data.appointments') }}</span
              ><strong class="tabular-nums">{{
                metrics.learning?.appointments || 0
              }}</strong>
            </div>
            <i aria-hidden="true">→</i>
            <div>
              <span>{{ t('administratorOperations.data.assignments') }}</span
              ><strong class="tabular-nums">{{
                metrics.learning?.assignments || 0
              }}</strong>
            </div>
            <i aria-hidden="true">→</i>
            <div>
              <span>{{ t('administratorOperations.data.submissions') }}</span
              ><strong class="tabular-nums">{{
                metrics.learning?.submissions || 0
              }}</strong>
            </div>
          </div>
          <p class="learning-note tabular-nums">
            {{
              t('administratorOperations.data.learningNote', {
                appointments: metrics.learning?.activeAppointments || 0,
                submissions: metrics.learning?.pendingGrading || 0
              })
            }}
          </p>
        </article>
      </section>

      <section class="teacher-verification panel">
        <div class="panel-heading">
          <div>
            <p class="section-label">
              {{ t('administratorOperations.data.teacherVerificationEyebrow') }}
            </p>
            <h2>
              {{ t('administratorOperations.data.teacherVerificationTitle') }}
            </h2>
          </div>
          <RouterLink
            class="verification-link"
            to="/administrator/auditCenter?tab=teachers"
          >
            {{ t('administratorOperations.data.openAuditCenter') }} →
          </RouterLink>
        </div>
        <div class="verification-kpis">
          <div class="verification-kpi">
            <span>{{
              t('administratorOperations.data.verifiedTeachers')
            }}</span>
            <strong class="tabular-nums">{{
              teacherVerificationStats.verified
            }}</strong>
          </div>
          <div class="verification-kpi is-pending">
            <span>{{
              t('administratorOperations.data.pendingVerificationTeachers')
            }}</span>
            <strong class="tabular-nums">{{
              teacherVerificationStats.pendingVerification
            }}</strong>
          </div>
          <div class="verification-kpi">
            <span class="tabular-nums">{{
              t('administratorOperations.data.teacherVerificationSummary', {
                total: teacherVerificationStats.total,
                rate: teacherVerificationStats.verifiedRate
              })
            }}</span>
            <div
              class="bar-track"
              role="progressbar"
              :aria-label="
                t('administratorOperations.data.teacherVerificationTitle')
              "
              :aria-valuenow="teacherVerificationStats.verifiedRate"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span
                :style="{
                  width: teacherVerificationStats.verifiedRate + '%',
                  background: 'var(--color-jade)'
                }"
              ></span>
            </div>
          </div>
        </div>
      </section>

      <section class="activity-panel panel">
        <div class="panel-heading">
          <div>
            <p class="section-label">
              {{ t('administratorOperations.data.activityEyebrow') }}
            </p>
            <h2>{{ t('administratorOperations.data.activityTitle') }}</h2>
          </div>
          <span class="tabular-nums">
            {{
              t('administratorOperations.data.activityCount', {
                count: metrics.recentActivity?.length || 0
              })
            }}
          </span>
        </div>
        <div v-if="metrics.recentActivity?.length" class="activity-list">
          <article
            v-for="activity in metrics.recentActivity"
            :key="activity.id"
            class="activity-row"
          >
            <span class="activity-dot" aria-hidden="true"></span>
            <div class="activity-main">
              <div>
                <strong>{{ activity.actorName }}</strong>
                <span class="role-chip">{{
                  getRoleLabel(activity.actorRole)
                }}</span>
              </div>
              <p>{{ getActionLabel(activity.action) }}</p>
            </div>
            <span class="activity-detail">{{
              getActivityDetail(activity)
            }}</span>
            <time class="tabular-nums" :datetime="activity.createdAt">{{
              formatDate(activity.createdAt)
            }}</time>
          </article>
        </div>
        <div v-else class="empty-activity">
          <span aria-hidden="true">{{ locale === 'zh' ? '记' : '—' }}</span>
          <p>{{ t('administratorOperations.data.emptyActivity') }}</p>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.data-center {
  min-width: 0;
  color: var(--color-ink);
}
.dashboard-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
  margin-bottom: 28px;
  padding: 22px 0 28px;
  border-bottom: 1px solid var(--color-line);
}
.eyebrow,
.section-label {
  margin: 0 0 8px;
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.dashboard-header h1 {
  max-width: 800px;
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 4vw, 3.15rem);
  font-weight: 700;
  line-height: 1.15;
}
.dashboard-header > div:first-child > p:last-child {
  margin: 13px 0 0;
  color: var(--color-muted);
  line-height: 1.65;
}
.header-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 16px;
}
.header-actions :deep(.el-button) {
  min-height: 44px;
}
.generated-time {
  padding-right: 16px;
  border-right: 1px solid var(--color-line);
  text-align: right;
}
.generated-time span,
.generated-time strong {
  display: block;
}
.generated-time span {
  color: var(--color-muted);
  font-size: 0.75rem;
}
.metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.metric-card,
.metric-skeleton {
  min-width: 0;
  min-height: 164px;
  padding: 20px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}
.metric-card {
  position: relative;
  overflow: hidden;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}
.metric-card:hover {
  border-color: var(--color-line-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}
.metric-card::after {
  position: absolute;
  inset: auto 0 0;
  height: 4px;
  background: var(--tone, var(--color-ink));
  content: '';
}
.tone-ink {
  --tone: var(--color-ink);
}
.tone-jade {
  --tone: var(--color-jade);
}
.tone-gold {
  --tone: var(--color-gold);
}
.tone-cinnabar {
  --tone: var(--color-cinnabar);
}
.metric-index {
  color: var(--color-muted);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
}
.metric-card p {
  margin: 18px 0 0;
  color: var(--color-muted);
  font-size: 0.84rem;
  font-weight: 500;
}
.metric-card > strong {
  display: block;
  margin: 4px 0;
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-weight: 700;
  line-height: 1.15;
}
.metric-card small {
  color: var(--color-muted);
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}
.insight-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(240px, 0.7fr) minmax(
      300px,
      0.95fr
    );
  gap: 14px;
  margin-top: 14px;
}
.panel {
  min-width: 0;
  padding: 24px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}
.panel h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.25;
}
.panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.panel-heading > span {
  color: var(--color-muted);
  font-size: 0.78rem;
}
.status-chart {
  display: grid;
  gap: 15px;
  margin-top: 24px;
}
.status-row > div:first-child {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.status-row span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.status-row i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.status-row small {
  color: var(--color-muted);
  font-weight: 400;
}
.bar-track {
  height: 7px;
  overflow: hidden;
  margin-top: 7px;
  border-radius: var(--radius-pill);
  background: var(--color-paper-warm);
}
.bar-track > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  transition: width var(--transition-slow);
}
.quality-card {
  text-align: center;
}
.quality-card .section-label {
  text-align: left;
}
.quality-card h2 {
  text-align: left;
}
.approval-ring {
  display: grid;
  width: 148px;
  height: 148px;
  place-items: center;
  margin: 22px auto;
  border-radius: 50%;
  background: conic-gradient(
    var(--color-jade) var(--rate),
    var(--color-paper-warm) 0
  );
  box-shadow: var(--shadow-xs);
}
.approval-ring > div {
  display: grid;
  width: 112px;
  height: 112px;
  place-items: center;
  align-content: center;
  border-radius: 50%;
  background: var(--color-surface);
}
.approval-ring strong {
  font-family: var(--font-display);
  font-size: 1.8rem;
  font-weight: 700;
}
.approval-ring span {
  color: var(--color-muted);
  font-size: 0.75rem;
}
.review-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.review-summary > div {
  padding: 10px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-paper-soft);
}
.review-summary span,
.review-summary strong {
  display: block;
}
.review-summary span {
  color: var(--color-muted);
  font-size: 0.75rem;
}
.learning-flow {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  gap: 8px;
  align-items: center;
  margin-top: 28px;
}
.learning-flow > div {
  min-width: 0;
  padding: 14px 6px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  text-align: center;
  background: var(--color-paper-tint);
}
.learning-flow span,
.learning-flow strong {
  display: block;
}
.learning-flow span {
  color: var(--color-muted);
  font-size: 0.75rem;
}
.learning-flow strong {
  margin-top: 4px;
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 700;
}
.learning-flow i {
  color: var(--color-gold-ink);
  font-style: normal;
  font-weight: 700;
}
.learning-note {
  margin: 18px 0 0;
  color: var(--color-muted);
  line-height: 1.65;
}
.teacher-verification {
  margin-top: 14px;
}
.verification-link {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  padding: 6px 14px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-sm);
  color: var(--color-jade-hover);
  background: var(--color-paper-soft);
  font-size: 0.85rem;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}
.verification-link:hover {
  border-color: var(--color-jade);
  background: var(--color-jade-soft);
}
.verification-link:active {
  transform: scale(0.985);
}
.verification-link:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}
.verification-kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}
.verification-kpi {
  min-width: 0;
  padding: 14px 16px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper);
}
.verification-kpi.is-pending {
  border-color: rgba(179, 66, 52, 0.24);
}
.verification-kpi span {
  display: block;
  color: var(--color-muted);
  font-size: 0.8rem;
}
.verification-kpi strong {
  display: block;
  margin-top: 6px;
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 700;
}
.verification-kpi.is-pending strong {
  color: var(--color-cinnabar);
}
.activity-panel {
  margin-top: 14px;
}
.activity-list {
  display: grid;
  margin-top: 18px;
}
.activity-row {
  display: grid;
  min-width: 0;
  grid-template-columns: 12px minmax(190px, 1.1fr) minmax(150px, 0.9fr) auto;
  gap: 14px;
  align-items: center;
  padding: 14px 8px;
  border-bottom: 1px solid var(--color-line);
  border-radius: var(--radius-xs);
  transition: background-color var(--transition-fast);
}
.activity-row:hover {
  background: var(--color-paper-tint);
}
.activity-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-cinnabar);
}
.activity-main > div {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.activity-main p {
  margin: 3px 0 0;
}
.role-chip {
  padding: 2px 9px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
  font-size: 0.75rem;
  font-weight: 600;
}
.activity-detail,
.activity-row time {
  color: var(--color-muted);
  font-size: 0.78rem;
  overflow-wrap: anywhere;
}
.activity-row time {
  white-space: nowrap;
}
.empty-activity {
  display: grid;
  min-height: 160px;
  place-items: center;
  align-content: center;
  color: var(--color-muted);
  text-align: center;
}
.empty-activity > span {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 1px solid rgba(179, 66, 52, 0.32);
  border-radius: var(--radius-sm);
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
  font-family: var(--font-display);
  font-weight: 700;
}
.error-panel {
  display: grid;
  min-height: 340px;
  place-items: center;
  align-content: center;
  padding: 24px;
  border: 1px dashed var(--color-line-strong);
  border-radius: var(--radius-lg);
  text-align: center;
  background: var(--color-surface);
}
.error-panel > span {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 50%;
  color: var(--color-surface);
  background: var(--color-cinnabar);
  font-size: 1.5rem;
  font-weight: 700;
}
.error-panel h2 {
  margin: 16px 0 4px;
  font-family: var(--font-display);
  font-weight: 700;
}
.error-panel p {
  max-width: 560px;
  margin: 0 0 18px;
  color: var(--color-muted);
}
@media (prefers-reduced-motion: reduce) {
  .metric-card,
  .bar-track > span,
  .verification-link,
  .activity-row {
    transition: none;
  }
}
@media (max-width: 1100px) {
  .metric-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .insight-grid {
    grid-template-columns: 1fr 1fr;
  }
  .course-health {
    grid-column: 1 / -1;
  }
}
@media (max-width: 760px) {
  .dashboard-header {
    align-items: stretch;
    flex-direction: column;
  }
  .header-actions {
    justify-content: space-between;
  }
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .insight-grid {
    grid-template-columns: 1fr;
  }
  .verification-kpis {
    grid-template-columns: 1fr;
  }
  .course-health {
    grid-column: auto;
  }
  .activity-row {
    grid-template-columns: 12px minmax(0, 1fr);
  }
  .activity-detail,
  .activity-row time {
    grid-column: 2;
  }
}
@media (max-width: 440px) {
  .panel {
    padding: 18px 16px;
    border-radius: var(--radius-md);
  }
  .panel-heading {
    flex-direction: column;
    align-items: flex-start;
  }
  .verification-link {
    white-space: normal;
  }
  .metric-grid {
    grid-template-columns: 1fr;
  }
  .metric-card {
    min-height: 140px;
  }
  .header-actions {
    align-items: stretch;
    flex-direction: column;
  }
  .generated-time {
    padding: 0 0 8px;
    border-right: 0;
    border-bottom: 1px solid var(--color-line);
    text-align: left;
  }
  .learning-flow {
    grid-template-columns: 1fr;
  }
  .learning-flow i {
    justify-self: center;
    transform: rotate(90deg);
  }
}
</style>
