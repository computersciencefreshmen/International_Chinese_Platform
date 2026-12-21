<script setup>
import { Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { getCourses } from '@/api/platform'
import request from '@/utils/request'

const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()

const allowedStatuses = [
  'draft',
  'pending',
  'published',
  'rejected',
  'archived'
]
const courses = ref([])
const activeStatus = ref('')
const searchInput = ref('')
const appliedSearch = ref('')
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(8)
const isLoading = ref(false)
const errorMessage = ref('')
const mutatingCourseId = ref('')
let requestSequence = 0

const statusTabs = computed(() =>
  ['', ...allowedStatuses].map((value) => ({
    value,
    label: t(`teacherOperations.courses.statuses.${value || 'all'}`)
  }))
)

const levelLabel = (level) =>
  t(`teacherOperations.common.levels.${level || 'all'}`)

const statusInfo = (status) => ({
  label: t(
    `teacherOperations.common.status.${
      allowedStatuses.includes(status) ? status : 'archived'
    }`
  ),
  className: `status-${allowedStatuses.includes(status) ? status : 'archived'}`
})

const queryValue = (value) =>
  Array.isArray(value) ? String(value[0] || '') : String(value || '')

const normalizePage = (value) => {
  const parsed = Number.parseInt(queryValue(value), 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

const formatDate = (value) => {
  if (!value) return t('teacherOperations.courses.dateUnavailable')

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const loadCourses = async () => {
  const sequence = ++requestSequence
  isLoading.value = true
  errorMessage.value = ''

  try {
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value
    }
    if (activeStatus.value) params.status = activeStatus.value
    if (appliedSearch.value) params.search = appliedSearch.value

    const data = await getCourses(params)
    if (sequence !== requestSequence) return

    courses.value = Array.isArray(data?.items) ? data.items : []
    total.value = Number(data?.pagination?.total || 0)
  } catch {
    if (sequence !== requestSequence) return
    courses.value = []
    total.value = 0
    errorMessage.value = t('teacherOperations.courses.errorFallback')
  } finally {
    if (sequence === requestSequence) isLoading.value = false
  }
}

const syncFromRoute = () => {
  const nextStatus = queryValue(route.query.status)
  const targetCourseId = queryValue(route.query.courseId)
  if (targetCourseId) {
    void router.replace({
      name: 'courseDetails',
      query: { id: targetCourseId }
    })
    return
  }

  activeStatus.value = allowedStatuses.includes(nextStatus) ? nextStatus : ''
  appliedSearch.value = queryValue(route.query.q).trim()
  searchInput.value = appliedSearch.value
  currentPage.value = normalizePage(route.query.page)
  loadCourses()
}

const updateRoute = (changes) => {
  const query = { ...route.query, ...changes }

  for (const key of ['status', 'q', 'page']) {
    if (
      query[key] === '' ||
      query[key] === null ||
      query[key] === undefined ||
      (key === 'page' && Number(query[key]) === 1)
    ) {
      delete query[key]
    } else {
      query[key] = String(query[key])
    }
  }

  const unchanged =
    queryValue(query.status) === queryValue(route.query.status) &&
    queryValue(query.q) === queryValue(route.query.q) &&
    normalizePage(query.page) === normalizePage(route.query.page)

  if (unchanged) {
    loadCourses()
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

const handleCurrentChange = (page) => {
  updateRoute({ page })
}

const openCourse = (course) => {
  router.push({ name: 'courseDetails', query: { id: course.id } })
}

const goToCreate = () => {
  router.push({ name: 'uploadCourses' })
}

const copyCourseId = async (courseId) => {
  try {
    await navigator.clipboard.writeText(courseId)
    ElMessage.success(t('teacherOperations.courses.copySuccess'))
  } catch {
    ElMessage.warning(t('teacherOperations.courses.copyFailed'))
  }
}

const handleArchiveCourse = async (course) => {
  if (mutatingCourseId.value) return
  try {
    await ElMessageBox.confirm(
      t('teacherOperations.courses.actions.archiveBody', {
        title: course.title
      }),
      t('teacherOperations.courses.actions.archiveTitle'),
      {
        type: 'warning',
        confirmButtonText: t(
          'teacherOperations.courses.actions.archiveConfirm'
        ),
        cancelButtonText: t('teacherOperations.courses.actions.cancel')
      }
    )
  } catch {
    return
  }

  mutatingCourseId.value = course.id
  try {
    await request({ method: 'POST', url: `/courses/${course.id}/archive` })
    ElMessage.success(t('teacherOperations.courses.actions.archivedSuccess'))
    await loadCourses()
  } catch (error) {
    if (!error?.messageShown) {
      ElMessage.error(
        locale.value === 'zh' && error?.response?.data?.msg
          ? error.response.data.msg
          : t('teacherOperations.courses.actions.archiveFailed')
      )
    }
  } finally {
    mutatingCourseId.value = ''
  }
}

const handleDeleteCourse = async (course) => {
  if (mutatingCourseId.value) return
  try {
    await ElMessageBox.confirm(
      t('teacherOperations.courses.actions.deleteBody', {
        title: course.title
      }),
      t('teacherOperations.courses.actions.deleteTitle'),
      {
        type: 'warning',
        confirmButtonText: t('teacherOperations.courses.actions.deleteConfirm'),
        cancelButtonText: t('teacherOperations.courses.actions.cancel')
      }
    )
  } catch {
    return
  }

  mutatingCourseId.value = course.id
  try {
    await request({ method: 'DELETE', url: `/courses/${course.id}` })
    ElMessage.success(t('teacherOperations.courses.actions.deletedSuccess'))
    await loadCourses()
  } catch (error) {
    if (!error?.messageShown) {
      ElMessage.error(
        error?.response?.status === 409
          ? t('teacherOperations.courses.actions.deleteBlocked')
          : locale.value === 'zh' && error?.response?.data?.msg
            ? error.response.data.msg
            : t('teacherOperations.courses.actions.deleteFailed')
      )
    }
  } finally {
    mutatingCourseId.value = ''
  }
}

watch(
  () => [
    route.query.status,
    route.query.q,
    route.query.page,
    route.query.courseId
  ],
  syncFromRoute,
  { immediate: true }
)
</script>

<template>
  <section class="course-library">
    <section class="hero-panel">
      <div class="hero-copy">
        <p class="eyebrow">{{ t('teacherOperations.courses.eyebrow') }}</p>
        <h1>{{ t('teacherOperations.courses.title') }}</h1>
        <p class="hero-description">
          {{ t('teacherOperations.courses.lead') }}
        </p>
      </div>
      <button type="button" class="create-button" @click="goToCreate">
        <span aria-hidden="true">＋</span>
        {{ t('teacherOperations.courses.create') }}
      </button>
    </section>

    <section class="workspace-panel">
      <div class="toolbar">
        <div
          class="status-tabs"
          role="group"
          :aria-label="t('teacherOperations.courses.filterLabel')"
        >
          <button
            v-for="tab in statusTabs"
            :key="tab.value"
            type="button"
            class="status-tab"
            :class="{ active: activeStatus === tab.value }"
            :aria-pressed="activeStatus === tab.value"
            :data-testid="`course-status-${tab.value || 'all'}`"
            @click="changeStatus(tab.value)"
          >
            {{ tab.label }}
          </button>
        </div>

        <form class="search-group" role="search" @submit.prevent="applySearch">
          <div class="search-input" data-testid="course-search">
            <el-input
              v-model="searchInput"
              clearable
              size="large"
              :placeholder="t('teacherOperations.courses.searchPlaceholder')"
              :prefix-icon="Search"
              :aria-label="t('teacherOperations.courses.searchLabel')"
              @clear="clearSearch"
            />
          </div>
          <el-button type="primary" size="large" native-type="submit">
            {{ t('teacherOperations.courses.search') }}
          </el-button>
        </form>
      </div>

      <div class="result-heading">
        <div>
          <p class="result-kicker">
            {{ t('teacherOperations.courses.archiveEyebrow') }}
          </p>
          <h2 class="tabular-nums">
            {{ t('teacherOperations.courses.results', { count: total }) }}
          </h2>
        </div>
        <p v-if="appliedSearch" class="search-caption">
          {{
            t('teacherOperations.courses.searchCaption', {
              query: appliedSearch
            })
          }}
        </p>
      </div>

      <div
        v-if="isLoading"
        class="course-grid"
        role="status"
        :aria-label="t('teacherOperations.courses.loading')"
      >
        <article
          v-for="index in pageSize"
          :key="index"
          class="course-card skeleton-card"
        >
          <el-skeleton animated>
            <template #template>
              <el-skeleton-item variant="image" class="skeleton-cover" />
              <div class="skeleton-body">
                <el-skeleton-item variant="h3" style="width: 72%" />
                <el-skeleton-item variant="text" style="margin-top: 16px" />
                <el-skeleton-item variant="text" style="width: 45%" />
              </div>
            </template>
          </el-skeleton>
        </article>
      </div>

      <div
        v-else-if="errorMessage"
        class="state-panel error-state"
        role="alert"
      >
        <span class="state-symbol" aria-hidden="true">!</span>
        <h2>{{ t('teacherOperations.courses.errorTitle') }}</h2>
        <p>{{ errorMessage }}</p>
        <el-button type="primary" @click="loadCourses">
          {{ t('teacherOperations.common.retry') }}
        </el-button>
      </div>

      <div v-else-if="courses.length === 0" class="state-panel empty-state">
        <span class="state-symbol" aria-hidden="true">○</span>
        <h2>
          {{
            appliedSearch
              ? t('teacherOperations.courses.emptySearchTitle')
              : t('teacherOperations.courses.emptyStatusTitle')
          }}
        </h2>
        <p>
          {{
            appliedSearch
              ? t('teacherOperations.courses.emptySearchBody')
              : t('teacherOperations.courses.emptyStatusBody')
          }}
        </p>
        <el-button v-if="appliedSearch" @click="clearSearch">
          {{ t('teacherOperations.courses.clearSearch') }}
        </el-button>
        <el-button v-else type="primary" @click="goToCreate">
          {{ t('teacherOperations.courses.create') }}
        </el-button>
      </div>

      <div v-else class="course-grid">
        <article v-for="course in courses" :key="course.id" class="course-card">
          <div class="cover-stage">
            <img
              v-if="course.coverUrl"
              class="course-cover"
              :src="course.coverUrl"
              :alt="
                t('teacherOperations.courses.coverAlt', {
                  title: course.title
                })
              "
              loading="lazy"
              decoding="async"
            />
            <div v-else class="cover-placeholder" aria-hidden="true">
              <span>{{
                course.category?.slice(0, 16) ||
                t('teacherOperations.courses.coverFallback')
              }}</span>
              <small>{{ t('teacherOperations.courses.coverMark') }}</small>
            </div>
            <span
              class="status-pill"
              :class="statusInfo(course.status).className"
            >
              {{ statusInfo(course.status).label }}
            </span>
          </div>

          <div class="course-body">
            <div class="course-meta">
              <span>{{
                course.category ||
                t('teacherOperations.courses.categoryFallback')
              }}</span>
              <span>{{ levelLabel(course.level) }}</span>
              <span class="tabular-nums">{{
                t('teacherOperations.common.minutes', {
                  count: course.durationMinutes
                })
              }}</span>
            </div>
            <h3>{{ course.title }}</h3>
            <p class="course-summary">
              {{
                course.summary || t('teacherOperations.courses.summaryFallback')
              }}
            </p>

            <div v-if="course.status === 'rejected'" class="rejection-hint">
              <span aria-hidden="true">↺</span>
              {{ t('teacherOperations.courses.rejectedHint') }}
            </div>

            <div class="course-footer">
              <button
                type="button"
                class="course-id tabular-nums"
                :title="t('teacherOperations.courses.copyId')"
                @click.stop="copyCourseId(course.id)"
              >
                ID · {{ course.id.slice(0, 8) }}
              </button>
              <span class="course-footer-actions">
                <button
                  type="button"
                  class="course-open"
                  @click="openCourse(course)"
                >
                  {{ t('teacherOperations.courses.open') }}
                </button>
                <button
                  v-if="course.status === 'published'"
                  type="button"
                  class="course-lifecycle"
                  :disabled="mutatingCourseId === course.id"
                  @click.stop="handleArchiveCourse(course)"
                >
                  {{ t('teacherOperations.courses.actions.archive') }}
                </button>
                <button
                  v-if="['draft', 'rejected'].includes(course.status)"
                  type="button"
                  class="course-lifecycle danger"
                  :disabled="mutatingCourseId === course.id"
                  @click.stop="handleDeleteCourse(course)"
                >
                  {{ t('teacherOperations.courses.actions.delete') }}
                </button>
                <span class="course-updated tabular-nums">
                  {{
                    t('teacherOperations.common.updatedAt', {
                      date: formatDate(course.updatedAt)
                    })
                  }}
                </span>
              </span>
            </div>
          </div>
        </article>
      </div>

      <div
        v-if="!isLoading && !errorMessage && total > pageSize"
        class="pagination-wrap"
        :aria-label="t('teacherOperations.courses.paginationLabel')"
      >
        <el-pagination
          :current-page="currentPage"
          :page-size="pageSize"
          :pager-count="5"
          background
          layout="prev, pager, next"
          :total="total"
          @current-change="handleCurrentChange"
        />
      </div>
    </section>
  </section>
</template>

<style lang="scss" scoped>
.course-library {
  width: 100%;
  max-width: var(--content-max);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-xl);
  color: var(--color-ink);
  background:
    linear-gradient(90deg, var(--color-line) 1px, transparent 1px) 0 0 / 36px
      36px,
    var(--color-paper);
  box-shadow: var(--shadow-md);
}

.hero-panel {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 40px;
  padding: 52px 56px 42px;
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 88% 8%,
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
.result-kicker {
  margin: 0 0 12px;
  color: color-mix(in srgb, var(--color-gold) 55%, var(--color-surface));
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.hero-copy h1 {
  max-width: 820px;
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(34px, 4vw, 52px);
  font-weight: 700;
  line-height: 1.18;
}

.hero-description {
  max-width: 720px;
  margin: 18px 0 0;
  color: color-mix(in srgb, var(--color-surface) 76%, transparent);
  font-size: 16px;
  line-height: 1.75;
}

.create-button {
  display: inline-flex;
  min-height: 48px;
  flex: 0 0 auto;
  align-items: center;
  gap: 10px;
  border: 1px solid color-mix(in srgb, var(--color-gold) 45%, transparent);
  border-radius: var(--radius-pill);
  padding: 0 22px;
  color: var(--color-ink);
  background: var(--color-gold-soft);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.create-button:hover {
  background: var(--color-surface);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.create-button:active {
  transform: translateY(0) scale(0.985);
}

.create-button:focus-visible {
  outline: 3px solid var(--color-focus-dark);
  outline-offset: 3px;
}

.status-tab:focus-visible,
.course-id:focus-visible,
.course-open:focus-visible,
.course-lifecycle:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.workspace-panel {
  padding: 28px 34px 42px;
}

.toolbar,
.result-heading,
.course-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.toolbar {
  align-items: flex-start;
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
  padding: 10px 16px;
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

.search-group {
  display: flex;
  width: min(430px, 100%);
  gap: 8px;
}

.search-group .search-input {
  min-width: 0;
  flex: 1;
}

.search-group :deep(.el-button) {
  min-height: 44px;
}

.result-heading {
  margin: 32px 0 20px;
  border-top: 1px solid var(--color-line);
  padding-top: 24px;
}

.result-kicker {
  margin-bottom: 4px;
  color: var(--color-cinnabar);
}

.result-heading h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 700;
}

.search-caption {
  color: var(--color-ink-muted);
}

.course-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 22px;
}

.course-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition:
    transform var(--transition-fast),
    box-shadow var(--transition-fast),
    border-color var(--transition-fast);
}

.course-card:hover,
.course-card:focus-visible {
  border-color: var(--color-line-jade);
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

.cover-stage {
  position: relative;
  height: 190px;
  overflow: hidden;
  background: var(--color-jade-soft);
}

.course-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-base);
}

.course-card:hover .course-cover {
  transform: scale(1.035);
}

.cover-placeholder {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 22px;
  text-align: center;
  color: var(--color-ink);
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--color-surface) 74%, transparent),
      transparent 52%
    ),
    repeating-linear-gradient(
      45deg,
      transparent 0 18px,
      color-mix(in srgb, var(--color-jade) 7%, transparent) 18px 19px
    ),
    var(--color-jade-soft);
}

.cover-placeholder span {
  font-family: var(--font-display);
  font-size: clamp(24px, 3vw, 34px);
  font-weight: 700;
}

.cover-placeholder small {
  margin-top: 7px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.status-pill {
  position: absolute;
  top: 14px;
  right: 14px;
  border: 1px solid color-mix(in srgb, var(--color-surface) 60%, transparent);
  border-radius: var(--radius-pill);
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 700;
  backdrop-filter: blur(10px);
}

.status-draft,
.status-archived {
  color: var(--color-ink-muted);
  background: color-mix(in srgb, var(--color-paper-warm) 94%, transparent);
}

.status-pending {
  color: var(--color-gold-ink);
  background: color-mix(in srgb, var(--color-gold-soft) 95%, transparent);
}

.status-published {
  color: var(--color-jade-hover);
  background: color-mix(in srgb, var(--color-jade-soft) 95%, transparent);
}

.status-rejected {
  color: var(--color-cinnabar-hover);
  background: color-mix(in srgb, var(--color-danger-soft) 95%, transparent);
}

.course-body {
  padding: 20px;
}

.course-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  color: var(--color-jade);
  font-size: 12px;
  font-weight: 700;
}

.course-meta span:not(:last-child)::after {
  margin-left: 7px;
  color: var(--color-line-strong);
  content: '·';
}

.course-body h3 {
  min-height: 58px;
  margin: 12px 0 7px;
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 700;
  line-height: 1.35;
}

.course-summary {
  display: -webkit-box;
  min-height: 44px;
  margin: 0;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 14px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.rejection-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  border-radius: var(--radius-sm);
  padding: 9px 10px;
  color: var(--color-cinnabar-hover);
  background: var(--color-danger-soft);
  font-size: 12px;
  font-weight: 700;
}

.course-footer {
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-top: 18px;
  border-top: 1px solid var(--color-line);
  padding-top: 12px;
  color: var(--color-ink-muted);
  font-size: 12px;
}

.course-footer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px 8px;
  margin-left: auto;
  text-align: right;
}

.course-id {
  display: inline-flex;
  align-items: center;
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: var(--radius-xs);
  padding: 10px 10px;
  color: var(--color-jade);
  background: transparent;
  font: inherit;
  font-weight: 700;
  cursor: copy;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.course-id:hover {
  background: var(--color-jade-soft);
}

.course-open,
.course-lifecycle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: var(--radius-xs);
  padding: 10px 14px;
  color: var(--color-jade);
  background: transparent;
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.course-open:hover,
.course-lifecycle:hover:not(:disabled) {
  background: var(--color-jade-soft);
}

.course-open:active,
.course-lifecycle:active:not(:disabled) {
  transform: scale(0.985);
}

.course-lifecycle.danger {
  color: var(--color-cinnabar);
}

.course-lifecycle.danger:hover:not(:disabled) {
  background: var(--color-danger-soft);
}

.course-lifecycle:disabled {
  opacity: 0.5;
  cursor: wait;
}

.course-updated {
  color: var(--color-ink-subtle);
  white-space: nowrap;
}

.state-panel {
  display: flex;
  min-height: 330px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--color-line-strong);
  border-radius: var(--radius-lg);
  padding: 40px;
  text-align: center;
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
}

.state-symbol {
  display: grid;
  width: 58px;
  height: 58px;
  margin-bottom: 18px;
  place-items: center;
  border-radius: var(--radius-md);
  color: var(--color-jade);
  background: var(--color-jade-soft);
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 700;
}

.state-panel h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 700;
}

.state-panel p {
  margin: 10px 0 22px;
  color: var(--color-ink-muted);
}

.error-state .state-symbol {
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
}

.skeleton-card {
  cursor: default;
}

.skeleton-cover {
  width: 100%;
  height: 190px;
}

.skeleton-body {
  padding: 20px;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 34px;
  overflow-x: auto;
  padding: 3px;
}

@media (max-width: 1180px) {
  .course-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .toolbar {
    flex-direction: column;
  }

  .search-group {
    width: 100%;
  }
}

@media (max-width: 820px) {
  .course-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .hero-panel {
    align-items: flex-start;
    flex-direction: column;
    padding: 40px 28px;
  }
}

@media (max-width: 640px) {
  .course-library {
    border-radius: var(--radius-lg);
  }

  .hero-panel {
    gap: 26px;
    padding: 34px 20px;
  }

  .create-button {
    width: 100%;
    justify-content: center;
  }

  .workspace-panel {
    padding: 22px 16px 34px;
  }

  .status-tabs {
    width: 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 4px;
    scrollbar-width: thin;
  }

  .status-tab {
    flex: 0 0 auto;
  }

  .search-group {
    flex-direction: column;
  }

  .search-group :deep(.el-button) {
    width: 100%;
  }

  .result-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .course-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .create-button,
  .status-tab,
  .course-card,
  .course-cover,
  .course-id,
  .course-open,
  .course-lifecycle {
    transition: none;
  }
}
</style>
