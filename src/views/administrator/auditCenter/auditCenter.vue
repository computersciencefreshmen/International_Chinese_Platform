<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import {
  Check,
  DocumentChecked,
  Refresh,
  Search
} from '@element-plus/icons-vue'

import { useRoute, useRouter } from 'vue-router'
import { getCourseReviewQueue, reviewCourse } from '@/api/platform'
import TeacherVerificationPanel from './teacherVerificationPanel.vue'

const VALID_MODES = ['courses', 'teachers']
const VALID_STATUSES = ['pending', 'published', 'rejected']

const { locale, t } = useI18n()
const route = useRoute()
const router = useRouter()
const reviewMode = ref('courses')
const queue = ref([])
const loading = ref(false)
const loadError = ref('')
const search = ref('')
const status = ref('pending')
const currentPage = ref(1)
const pageSize = 10
const total = ref(0)
const selectedItem = ref(null)
const detailVisible = ref(false)
const reviewDialogVisible = ref(false)
const reviewAction = ref('approve')
const reviewNote = ref('')
const reviewing = ref(false)
let requestSequence = 0
const queryValue = (value) =>
  Array.isArray(value) ? String(value[0] || '') : String(value || '')
const notificationCourseId = computed(() => queryValue(route.query.courseId))

const dateLocale = computed(() => (locale.value === 'zh' ? 'zh-CN' : 'en-US'))
const statusTabs = computed(() =>
  ['pending', 'published', 'rejected'].map((value) => ({
    value,
    label: t('administratorOperations.audit.statuses.' + value)
  }))
)
const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / pageSize))
)
const statusType = {
  pending: 'warning',
  published: 'success',
  rejected: 'danger',
  draft: 'info',
  archived: 'info'
}
const statusLabel = (value) =>
  t('administratorOperations.audit.statuses.' + value, value)
const levelLabel = (value) =>
  ['beginner', 'elementary', 'intermediate', 'advanced', 'all'].includes(value)
    ? t('courseCreate.levels.' + value)
    : value

const formatTime = (value) => {
  const date = new Date(value)
  return !value || Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(dateLocale.value, {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(date)
}
const formatPrice = (priceCents) =>
  new Intl.NumberFormat(dateLocale.value, {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(Number(priceCents || 0) / 100)
const localizedError = (error, key) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : t(key)

const loadQueue = async ({ resetPage = false } = {}) => {
  if (resetPage) currentPage.value = 1
  const sequence = ++requestSequence
  const targetCourseId = notificationCourseId.value
  loading.value = true
  loadError.value = ''
  try {
    const result = await getCourseReviewQueue({
      page: currentPage.value,
      pageSize,
      status: status.value,
      search: search.value.trim() || undefined,
      courseId: targetCourseId || undefined
    })
    if (sequence !== requestSequence) return
    let items = Array.isArray(result?.items) ? result.items : []
    let totalCount = Number(result?.pagination?.total || 0)
    let matchedItem = targetCourseId
      ? items.find((item) => item.course?.id === targetCourseId)
      : null

    if (targetCourseId && !matchedItem && status.value !== 'all') {
      const fallback = await getCourseReviewQueue({
        page: 1,
        pageSize: 1,
        courseId: targetCourseId,
        status: 'all'
      })
      if (sequence !== requestSequence) return
      const fallbackItems = Array.isArray(fallback?.items) ? fallback.items : []
      matchedItem =
        fallbackItems.find((item) => item.course?.id === targetCourseId) || null
      if (matchedItem) {
        const matchedStatus = matchedItem.course?.status
        if (['pending', 'published', 'rejected'].includes(matchedStatus)) {
          status.value = matchedStatus
          currentPage.value = 1
          const tabResult = await getCourseReviewQueue({
            page: 1,
            pageSize,
            status: matchedStatus,
            search: search.value.trim() || undefined,
            courseId: targetCourseId
          })
          if (sequence !== requestSequence) return
          items = Array.isArray(tabResult?.items)
            ? tabResult.items
            : [matchedItem]
          totalCount = Number(tabResult?.pagination?.total || items.length)
          matchedItem =
            items.find((item) => item.course?.id === targetCourseId) ||
            matchedItem
        } else {
          items = [matchedItem]
          totalCount = 1
        }
      }
    }

    queue.value = items
    total.value = totalCount
    if (matchedItem) openDetail(matchedItem)
  } catch (error) {
    if (sequence !== requestSequence) return
    queue.value = []
    total.value = 0
    loadError.value = localizedError(
      error,
      'administratorOperations.audit.loadError'
    )
  } finally {
    if (sequence === requestSequence) loading.value = false
  }
}

const selectReviewMode = async (mode) => {
  const nextMode = VALID_MODES.includes(mode) ? mode : 'courses'
  if (reviewMode.value === nextMode) return
  reviewMode.value = nextMode
  await updateQuery({ tab: nextMode, courseId: '' })
}

const selectStatus = async (value) => {
  status.value = value
  currentPage.value = 1
  await updateQuery({ tab: 'courses', status: value, page: 1 })
}

const submitSearch = () =>
  updateQuery({ tab: 'courses', q: search.value.trim(), page: 1 })

const clearSearch = () => {
  search.value = ''
  return updateQuery({ tab: 'courses', q: '', page: 1 })
}

const changePage = (page) => updateQuery({ tab: 'courses', page })

function hydrateFromRoute() {
  const courseId = queryValue(route.query.courseId)
  const rawTab = queryValue(route.query.tab)
  reviewMode.value = courseId
    ? 'courses'
    : VALID_MODES.includes(rawTab)
      ? rawTab
      : 'courses'
  const rawStatus = queryValue(route.query.status)
  status.value = VALID_STATUSES.includes(rawStatus) ? rawStatus : 'pending'
  search.value = queryValue(route.query.q).slice(0, 160)
  const parsedPage = Number(queryValue(route.query.page))
  currentPage.value =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
}

function buildQuery(overrides = {}) {
  const nextTab = overrides.tab ?? reviewMode.value
  const nextStatus = overrides.status ?? status.value
  const nextSearch = (overrides.q ?? search.value).trim().slice(0, 160)
  const nextPage = overrides.page ?? currentPage.value
  const nextCourseId =
    overrides.courseId !== undefined
      ? overrides.courseId
      : queryValue(route.query.courseId)

  const query = {}
  if (nextTab === 'teachers') query.tab = 'teachers'
  if (nextStatus && nextStatus !== 'pending') query.status = nextStatus
  if (nextSearch) query.q = nextSearch
  if (nextPage > 1) query.page = String(nextPage)
  if (nextCourseId) query.courseId = nextCourseId

  for (const key of ['vStatus', 'vQ', 'vPage']) {
    const val = queryValue(route.query[key])
    if (val && nextTab === 'teachers') query[key] = val
  }
  return query
}

async function updateQuery(overrides = {}, { replace = false } = {}) {
  const query = buildQuery(overrides)
  await (replace ? router.replace : router.push)({ query })
}

const openDetail = (item) => {
  selectedItem.value = item
  detailVisible.value = true
}
const openReview = (item, action) => {
  selectedItem.value = item
  reviewAction.value = action
  reviewNote.value = ''
  reviewDialogVisible.value = true
}
const submitReview = async () => {
  if (reviewAction.value === 'reject' && !reviewNote.value.trim()) {
    ElMessage.warning(t('administratorOperations.audit.rejectNoteRequired'))
    return
  }
  reviewing.value = true
  try {
    await reviewCourse(selectedItem.value.course.id, {
      action: reviewAction.value,
      note: reviewNote.value.trim()
    })
    ElMessage.success(
      t(
        reviewAction.value === 'approve'
          ? 'administratorOperations.audit.approveSuccess'
          : 'administratorOperations.audit.rejectSuccess'
      )
    )
    reviewDialogVisible.value = false
    detailVisible.value = false
    await loadQueue()
  } catch (error) {
    ElMessage.error(
      localizedError(error, 'administratorOperations.audit.submitError')
    )
  } finally {
    reviewing.value = false
  }
}

watch(
  () => route.fullPath,
  () => {
    hydrateFromRoute()
    if (reviewMode.value === 'courses' || notificationCourseId.value) {
      void loadQueue()
    }
  },
  { immediate: true }
)
</script>

<template>
  <section class="audit-page">
    <header class="audit-header">
      <div>
        <p>{{ t('administratorOperations.audit.eyebrow') }}</p>
        <h1>{{ t('administratorOperations.audit.title') }}</h1>
        <span>{{ t('administratorOperations.audit.description') }}</span>
      </div>
      <div class="audit-mark" aria-hidden="true">
        <DocumentChecked />
      </div>
    </header>

    <nav
      class="domain-tabs"
      :aria-label="t('administratorOperations.audit.domainLabel')"
    >
      <button
        type="button"
        :class="{ active: reviewMode === 'courses' }"
        @click="selectReviewMode('courses')"
      >
        {{ t('administratorOperations.audit.courseTab') }}
      </button>
      <button
        type="button"
        :class="{ active: reviewMode === 'teachers' }"
        @click="selectReviewMode('teachers')"
      >
        {{ t('administratorOperations.audit.teacherTab') }}
      </button>
    </nav>

    <template v-if="reviewMode === 'courses'">
      <div class="audit-toolbar">
        <div
          class="status-tabs"
          role="tablist"
          :aria-label="t('administratorOperations.audit.title')"
        >
          <button
            v-for="tab in statusTabs"
            :key="tab.value"
            type="button"
            role="tab"
            :aria-selected="status === tab.value"
            :class="{ active: status === tab.value }"
            @click="selectStatus(tab.value)"
          >
            {{ tab.label }}
          </button>
        </div>
        <form role="search" class="search-form" @submit.prevent="submitSearch">
          <el-input
            v-model="search"
            clearable
            maxlength="160"
            :placeholder="t('administratorOperations.audit.searchPlaceholder')"
            :aria-label="t('administratorOperations.common.search')"
            :prefix-icon="Search"
            @clear="clearSearch"
          />
          <el-button native-type="submit" type="primary">
            {{ t('administratorOperations.common.search') }}
          </el-button>
        </form>
      </div>

      <el-alert
        v-if="loadError"
        type="error"
        show-icon
        :closable="false"
        :title="loadError"
        class="error-alert"
      >
        <template #default>
          <el-button link type="primary" :icon="Refresh" @click="loadQueue()">
            {{ t('administratorOperations.common.retry') }}
          </el-button>
        </template>
      </el-alert>

      <div class="desktop-table">
        <el-table v-loading="loading" :data="queue" row-key="course.id">
          <el-table-column
            :label="t('administratorOperations.audit.course')"
            min-width="230"
          >
            <template #default="{ row }">
              <button
                type="button"
                class="course-cell"
                @click="openDetail(row)"
              >
                <span class="course-rule" aria-hidden="true"></span>
                <span>
                  <strong>{{ row.course.title }}</strong>
                  <small
                    >{{ row.course.category }} ·
                    {{ levelLabel(row.course.level) }}</small
                  >
                </span>
              </button>
            </template>
          </el-table-column>
          <el-table-column
            :label="t('administratorOperations.audit.teacher')"
            min-width="155"
          >
            <template #default="{ row }">
              <strong>{{ row.course.teacher.displayName }}</strong>
              <small class="muted">
                {{
                  row.course.teacher.school ||
                  t('administratorOperations.audit.institutionMissing')
                }}
              </small>
            </template>
          </el-table-column>
          <el-table-column
            :label="t('administratorOperations.audit.submittedAt')"
            min-width="155"
          >
            <template #default="{ row }">
              <span class="tabular-nums">{{
                formatTime(row.submittedAt)
              }}</span>
            </template>
          </el-table-column>
          <el-table-column
            :label="t('administratorOperations.audit.status')"
            width="130"
          >
            <template #default="{ row }">
              <el-tag :type="statusType[row.course.status] || 'info'">
                {{ statusLabel(row.course.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            :label="t('administratorOperations.audit.actions')"
            width="380"
            fixed="right"
          >
            <template #default="{ row }">
              <div class="table-actions">
                <el-button @click="openDetail(row)">
                  {{ t('administratorOperations.common.viewDetails') }}
                </el-button>
                <template v-if="row.course.status === 'pending'">
                  <el-button
                    type="success"
                    plain
                    @click="openReview(row, 'approve')"
                  >
                    {{ t('administratorOperations.audit.approve') }}
                  </el-button>
                  <el-button
                    type="danger"
                    plain
                    @click="openReview(row, 'reject')"
                  >
                    {{ t('administratorOperations.audit.reject') }}
                  </el-button>
                </template>
              </div>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty :description="t('administratorOperations.audit.empty')" />
          </template>
        </el-table>
      </div>

      <div v-loading="loading" class="mobile-cards">
        <article v-for="item in queue" :key="item.course.id">
          <header>
            <div>
              <small
                >{{ item.course.category }} ·
                {{ levelLabel(item.course.level) }}</small
              >
              <h2>{{ item.course.title }}</h2>
            </div>
            <el-tag :type="statusType[item.course.status] || 'info'">
              {{ statusLabel(item.course.status) }}
            </el-tag>
          </header>
          <dl>
            <div>
              <dt>{{ t('administratorOperations.audit.teacher') }}</dt>
              <dd>{{ item.course.teacher.displayName }}</dd>
            </div>
            <div>
              <dt>{{ t('administratorOperations.audit.submittedAt') }}</dt>
              <dd class="tabular-nums">{{ formatTime(item.submittedAt) }}</dd>
            </div>
          </dl>
          <div class="card-actions">
            <el-button @click="openDetail(item)">
              {{ t('administratorOperations.common.viewDetails') }}
            </el-button>
            <template v-if="item.course.status === 'pending'">
              <el-button
                type="success"
                plain
                @click="openReview(item, 'approve')"
              >
                {{ t('administratorOperations.audit.approve') }}
              </el-button>
              <el-button
                type="danger"
                plain
                @click="openReview(item, 'reject')"
              >
                {{ t('administratorOperations.audit.reject') }}
              </el-button>
            </template>
          </div>
        </article>
        <el-empty
          v-if="!loading && !queue.length"
          :description="t('administratorOperations.audit.empty')"
        />
      </div>

      <el-pagination
        v-if="totalPages > 1"
        class="pagination"
        background
        layout="prev, pager, next"
        :page-size="pageSize"
        :total="total"
        :current-page="currentPage"
        @current-change="changePage"
      />

      <el-drawer v-model="detailVisible" size="min(620px, 94vw)">
        <template #header>
          <div>
            <p class="drawer-eyebrow">
              {{ t('administratorOperations.audit.reviewDetailsEyebrow') }}
            </p>
            <h2>{{ selectedItem?.course.title }}</h2>
          </div>
        </template>
        <article v-if="selectedItem" class="review-detail">
          <div class="detail-hero">
            <span>{{ selectedItem.course.category }}</span>
            <el-tag
              :type="statusType[selectedItem.course.status] || 'info'"
              effect="dark"
            >
              {{ statusLabel(selectedItem.course.status) }}
            </el-tag>
          </div>
          <section>
            <h3>{{ t('administratorOperations.audit.summary') }}</h3>
            <p>
              {{
                selectedItem.course.summary ||
                t('administratorOperations.audit.noSummary')
              }}
            </p>
          </section>
          <section>
            <h3>{{ t('administratorOperations.audit.descriptionLabel') }}</h3>
            <p class="pre-line">
              {{
                selectedItem.course.description ||
                t('administratorOperations.audit.noDescription')
              }}
            </p>
          </section>
          <div class="facts">
            <span>{{ selectedItem.course.teacher.displayName }}</span>
            <span class="tabular-nums">{{
              t('administratorOperations.audit.duration', {
                count: selectedItem.course.durationMinutes
              })
            }}</span>
            <span class="tabular-nums">{{
              t('administratorOperations.audit.capacity', {
                count: selectedItem.course.capacity
              })
            }}</span>
            <span class="tabular-nums">{{
              t('administratorOperations.audit.referencePrice', {
                price: formatPrice(selectedItem.course.priceCents)
              })
            }}</span>
          </div>
          <el-alert
            v-if="selectedItem.latestReview"
            :type="
              selectedItem.latestReview.decision === 'approved'
                ? 'success'
                : 'warning'
            "
            :title="
              t('administratorOperations.audit.latestReview', {
                note:
                  selectedItem.latestReview.note ||
                  t('administratorOperations.audit.noReviewNote')
              })
            "
            :closable="false"
            show-icon
          />
          <div
            v-if="selectedItem.course.status === 'pending'"
            class="drawer-actions"
          >
            <el-button
              type="danger"
              plain
              @click="openReview(selectedItem, 'reject')"
            >
              {{ t('administratorOperations.audit.reject') }}
            </el-button>
            <el-button
              type="success"
              :icon="Check"
              @click="openReview(selectedItem, 'approve')"
            >
              {{ t('administratorOperations.audit.approve') }}
            </el-button>
          </div>
        </article>
      </el-drawer>

      <el-dialog
        v-model="reviewDialogVisible"
        :title="
          t(
            reviewAction === 'approve'
              ? 'administratorOperations.audit.approveTitle'
              : 'administratorOperations.audit.rejectTitle'
          )
        "
        width="min(500px, calc(100vw - 24px))"
      >
        <p class="dialog-course">{{ selectedItem?.course.title }}</p>
        <el-input
          v-model="reviewNote"
          type="textarea"
          :rows="4"
          :aria-label="
            t(
              reviewAction === 'approve'
                ? 'administratorOperations.audit.approveTitle'
                : 'administratorOperations.audit.rejectTitle'
            )
          "
          maxlength="2000"
          show-word-limit
          :placeholder="
            t(
              reviewAction === 'approve'
                ? 'administratorOperations.audit.approvePlaceholder'
                : 'administratorOperations.audit.rejectPlaceholder'
            )
          "
        />
        <template #footer>
          <el-button @click="reviewDialogVisible = false">{{
            t('administratorOperations.common.cancel')
          }}</el-button>
          <el-button
            :type="reviewAction === 'approve' ? 'success' : 'danger'"
            :loading="reviewing"
            @click="submitReview"
          >
            {{ t('administratorOperations.common.confirm') }}
          </el-button>
        </template>
      </el-dialog>
    </template>

    <TeacherVerificationPanel v-else />
  </section>
</template>

<style scoped>
.audit-page {
  min-width: 0;
  color: var(--color-ink);
}
.audit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  overflow: hidden;
  padding: clamp(26px, 4vw, 44px);
  border-radius: var(--radius-xl);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 90% 18%,
      rgba(184, 137, 54, 0.24),
      transparent 32%
    ),
    linear-gradient(128deg, var(--color-ink), var(--color-ink-soft));
  box-shadow: var(--shadow-md);
}
.audit-header > div:first-child {
  min-width: 0;
}
.audit-header p,
.drawer-eyebrow {
  margin: 0 0 6px;
  color: var(--color-gold);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.drawer-eyebrow {
  color: var(--color-cinnabar);
}
.audit-header h1,
.drawer-eyebrow + h2 {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 700;
}
.audit-header h1 {
  font-size: clamp(1.9rem, 3.8vw, 2.85rem);
  line-height: 1.15;
}
.audit-header > div > span {
  display: block;
  max-width: 760px;
  margin-top: 10px;
  color: rgba(255, 253, 248, 0.84);
  line-height: 1.65;
}
.audit-mark {
  display: grid;
  width: 76px;
  height: 76px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(255, 253, 248, 0.24);
  border-radius: var(--radius-md);
  color: var(--color-gold);
  background: rgba(255, 253, 248, 0.08);
}
.audit-mark svg {
  width: 34px;
}
.domain-tabs {
  display: inline-flex;
  max-width: 100%;
  gap: 6px;
  overflow-x: auto;
  margin-top: 20px;
  padding: 5px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}
.domain-tabs button,
.status-tabs button {
  min-height: 44px;
  padding: 9px 18px;
  border: 0;
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  background: transparent;
  font-weight: 600;
  white-space: nowrap;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}
.domain-tabs button:hover,
.status-tabs button:hover {
  color: var(--color-ink);
  background: var(--color-paper-tint);
}
.domain-tabs button:active,
.status-tabs button:active {
  transform: scale(0.985);
}
.domain-tabs button:focus-visible,
.status-tabs button:focus-visible,
.course-cell:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}
.domain-tabs button.active {
  color: var(--color-surface);
  background: var(--color-ink);
  box-shadow: var(--shadow-xs);
  font-weight: 700;
}
.audit-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin: 20px 0;
}
.status-tabs {
  display: flex;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-warm);
}
.status-tabs button.active {
  color: var(--color-jade-hover);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
  font-weight: 700;
}
.search-form {
  display: grid;
  width: min(470px, 100%);
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}
.search-form :deep(.el-input__wrapper),
.search-form :deep(.el-button),
.error-alert :deep(.el-button) {
  min-height: 44px;
}
.error-alert {
  margin-bottom: 16px;
}
.desktop-table {
  max-width: 100%;
  overflow-x: auto;
  padding: 10px 14px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}
.desktop-table :deep(.el-table) {
  border: 0;
  border-radius: var(--radius-md);
  box-shadow: none;
}
.table-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.table-actions :deep(.el-button) {
  min-height: 44px;
  margin-left: 0;
  padding-inline: 12px;
}
.course-cell {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 12px;
  padding: 4px 6px;
  border: 0;
  border-radius: var(--radius-sm);
  color: inherit;
  text-align: left;
  background: transparent;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}
.course-cell:hover {
  color: var(--color-jade-hover);
  background: var(--color-paper-tint);
}
.course-rule {
  width: 4px;
  height: 40px;
  flex: 0 0 auto;
  border-radius: var(--radius-pill);
  background: var(--color-cinnabar);
}
.course-cell strong,
.course-cell small,
.muted {
  display: block;
}
.course-cell small,
.muted {
  margin-top: 4px;
  color: var(--color-muted);
  font-size: 0.75rem;
}
.mobile-cards {
  display: none;
}
.pagination {
  justify-content: center;
  margin-top: 24px;
}
.review-detail section {
  margin: 22px 0;
}
.review-detail h3 {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-weight: 700;
}
.review-detail p {
  color: var(--color-muted);
  line-height: 1.75;
}
.detail-hero {
  display: flex;
  min-height: 120px;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  padding: 22px;
  border-radius: var(--radius-md);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 88% 20%,
      rgba(184, 137, 54, 0.24),
      transparent 40%
    ),
    linear-gradient(128deg, var(--color-ink), var(--color-ink-soft));
}
.pre-line {
  white-space: pre-line;
}
.facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 20px;
}
.facts span {
  padding: 12px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-sm);
  color: var(--color-ink-soft);
  background: var(--color-jade-soft);
  font-weight: 500;
}
.drawer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
}
.drawer-actions :deep(.el-button) {
  min-height: 44px;
  margin-left: 0;
}
.dialog-course {
  margin-top: 0;
  font-weight: 700;
}
@media (prefers-reduced-motion: reduce) {
  .domain-tabs button,
  .status-tabs button,
  .course-cell {
    transition: none;
  }
}
@media (max-width: 760px) {
  .audit-header {
    padding: 24px 20px;
    border-radius: var(--radius-lg);
  }
  .audit-header,
  .audit-toolbar {
    align-items: stretch;
    flex-direction: column;
  }
  .audit-mark {
    display: none;
  }
  .domain-tabs {
    display: flex;
  }
  .domain-tabs button {
    flex: 1 0 auto;
  }
  .status-tabs {
    max-width: 100%;
    overflow-x: auto;
  }
  .search-form {
    width: 100%;
  }
  .desktop-table {
    display: none;
  }
  .mobile-cards {
    display: grid;
    gap: 12px;
  }
  .mobile-cards article {
    min-width: 0;
    padding: 18px;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    box-shadow: var(--shadow-sm);
  }
  .mobile-cards header {
    display: flex;
    min-width: 0;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }
  .mobile-cards h2 {
    margin: 4px 0 0;
    overflow-wrap: anywhere;
    font-family: var(--font-display);
    font-size: 1.2rem;
    font-weight: 700;
  }
  .mobile-cards small,
  .mobile-cards dt {
    color: var(--color-muted);
    font-size: 0.75rem;
  }
  .mobile-cards dl {
    display: grid;
    gap: 8px;
    margin: 16px 0;
  }
  .mobile-cards dl > div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .mobile-cards dd {
    margin: 0;
    text-align: right;
  }
  .card-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .card-actions :deep(.el-button) {
    min-height: 44px;
    margin: 0;
  }
  .facts {
    grid-template-columns: 1fr;
  }
}
</style>
