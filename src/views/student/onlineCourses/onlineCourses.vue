<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Clock, Reading, Refresh, Search, User } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { getCourse, getCourses } from '@/api/platform'

const router = useRouter()
const { locale, t } = useI18n()
const { t: lt } = useI18n({
  useScope: 'local',
  inheritLocale: true,
  messages: {
    zh: {
      tuitionHint: '参考学费 · 公开测试阶段不在线收款',
      bookWithTeacher: '预约教师课程'
    },
    en: {
      tuitionHint: 'Reference tuition · no payment taken in Beta',
      bookWithTeacher: 'Book with teacher'
    }
  }
})
const courses = ref([])
const loading = ref(false)
const loadError = ref('')
const search = ref('')
const selectedCategory = ref('')
const currentPage = ref(1)
const pageSize = 10
const total = ref(0)
const detailVisible = ref(false)
const detailLoading = ref(false)
const selectedCourse = ref(null)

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
    : value || t('courseCreate.categories.general')

const categories = computed(() => [
  { label: t('onlineCourses.allCategories'), value: '' },
  { label: t('courseCreate.categories.general'), value: '综合汉语' },
  { label: t('courseCreate.categories.daily'), value: '生活口语' },
  { label: t('courseCreate.categories.hsk'), value: 'HSK 备考' },
  { label: t('courseCreate.categories.business'), value: '商务汉语' },
  { label: t('courseCreate.categories.culture'), value: '文化口语' },
  { label: t('courseCreate.categories.pronunciation'), value: '语音声调' },
  { label: t('courseCreate.categories.youth'), value: '青少与考试' },
  { label: t('courseCreate.categories.grammar'), value: '语法精讲' }
])

const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / pageSize))
)

const levelLabel = (level) =>
  ['beginner', 'elementary', 'intermediate', 'advanced', 'all'].includes(level)
    ? t(`courseCreate.levels.${level}`)
    : level

const formatPrice = (priceCents) => {
  if (!priceCents) return t('onlineCourses.freeTrial')
  return new Intl.NumberFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(Number(priceCents) / 100)
}

const errorMessage = (error, fallbackKey) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : t(fallbackKey)

const loadCourses = async ({ resetPage = false } = {}) => {
  if (resetPage) currentPage.value = 1
  loading.value = true
  loadError.value = ''

  try {
    const result = await getCourses({
      page: currentPage.value,
      pageSize,
      search: search.value.trim() || undefined,
      category: selectedCategory.value || undefined
    })
    courses.value = result?.items ?? []
    total.value = result?.pagination?.total ?? 0
  } catch (error) {
    courses.value = []
    total.value = 0
    loadError.value = errorMessage(error, 'onlineCourses.loadErrorFallback')
  } finally {
    loading.value = false
  }
}

const chooseCategory = (value) => {
  selectedCategory.value = value
  loadCourses({ resetPage: true })
}

const resetFilters = () => {
  search.value = ''
  chooseCategory('')
}

const openCourse = async (courseId) => {
  detailVisible.value = true
  detailLoading.value = true
  selectedCourse.value = null

  try {
    selectedCourse.value = await getCourse(courseId)
  } catch (error) {
    detailVisible.value = false
    ElMessage.error(errorMessage(error, 'onlineCourses.detailLoadError'))
  } finally {
    detailLoading.value = false
  }
}

const changePage = (page) => {
  currentPage.value = page
  loadCourses()
}

const startHomework = (courseId) => {
  detailVisible.value = false
  router.push({ name: 'homeWork', query: { courseId } })
}

const viewTeacher = (teacherId) => {
  detailVisible.value = false
  router.push({ name: 'publicTeacherDetail', params: { teacherId } })
}

const openPublicCourse = (courseId) => {
  detailVisible.value = false
  router.push({ name: 'publicCourseDetail', params: { courseId } })
}

onMounted(() => loadCourses())
</script>

<template>
  <section class="course-page" aria-labelledby="online-courses-title">
    <header class="hero-panel">
      <div>
        <p class="eyebrow">{{ t('onlineCourses.eyebrow') }}</p>
        <h1 id="online-courses-title">{{ t('onlineCourses.title') }}</h1>
        <p class="hero-copy">
          {{ t('onlineCourses.lead') }}
        </p>
      </div>
      <div class="hero-stat" aria-live="polite">
        <strong class="tabular-nums">{{ total }}</strong>
        <span>{{ t('onlineCourses.publishedCountLabel') }}</span>
      </div>
    </header>

    <div class="toolbar">
      <div
        class="category-tabs"
        role="group"
        :aria-label="t('onlineCourses.categoryFilterLabel')"
      >
        <button
          v-for="category in categories"
          :key="category.value"
          type="button"
          :class="{ active: selectedCategory === category.value }"
          :aria-pressed="selectedCategory === category.value"
          @click="chooseCategory(category.value)"
        >
          {{ category.label }}
        </button>
      </div>
      <form
        role="search"
        class="course-search-form"
        @submit.prevent="loadCourses({ resetPage: true })"
      >
        <el-input
          v-model="search"
          class="course-search"
          clearable
          :aria-label="t('onlineCourses.searchLabel')"
          :placeholder="t('onlineCourses.searchPlaceholder')"
          :prefix-icon="Search"
          @clear="loadCourses({ resetPage: true })"
        >
          <template #append>
            <el-button :icon="Search" native-type="submit">
              {{ t('onlineCourses.searchButton') }}
            </el-button>
          </template>
        </el-input>
      </form>
    </div>

    <div v-if="loading" class="course-grid" aria-busy="true" aria-live="polite">
      <el-skeleton v-for="item in 6" :key="item" animated class="skeleton-card">
        <template #template>
          <el-skeleton-item variant="image" class="skeleton-cover" />
          <div class="skeleton-body">
            <el-skeleton-item variant="h3" style="width: 68%" />
            <el-skeleton-item variant="text" />
            <el-skeleton-item variant="text" style="width: 82%" />
          </div>
        </template>
      </el-skeleton>
    </div>

    <div v-else-if="loadError" class="state-panel" role="alert">
      <el-result
        icon="error"
        :title="t('onlineCourses.loadErrorTitle')"
        :sub-title="loadError"
      >
        <template #extra>
          <el-button type="primary" :icon="Refresh" @click="loadCourses()">
            {{ t('onlineCourses.reload') }}
          </el-button>
        </template>
      </el-result>
    </div>

    <el-empty
      v-else-if="courses.length === 0"
      :description="t('onlineCourses.emptyDescription')"
    >
      <el-button type="primary" @click="resetFilters">
        {{ t('onlineCourses.viewAllCourses') }}
      </el-button>
    </el-empty>

    <div v-else class="course-grid">
      <article v-for="course in courses" :key="course.id" class="course-card">
        <button
          type="button"
          class="course-card-trigger"
          @click="openCourse(course.id)"
        >
          <div class="course-cover">
            <img
              v-if="course.coverUrl"
              :src="course.coverUrl"
              :alt="course.title"
              loading="lazy"
              decoding="async"
            />
            <div v-else class="cover-fallback" aria-hidden="true">
              <span>{{ categoryLabel(course.category) }}</span>
              <strong>{{ course.title.slice(0, 2) }}</strong>
            </div>
            <span v-if="course.hskLevel" class="hsk-chip">{{
              course.hskLevel
            }}</span>
            <span class="level-chip">{{ levelLabel(course.level) }}</span>
          </div>
          <div class="course-body">
            <div class="course-heading">
              <h2>{{ course.title }}</h2>
              <strong class="tabular-nums">{{
                formatPrice(course.priceCents)
              }}</strong>
            </div>
            <p>{{ course.summary || t('onlineCourses.summaryFallback') }}</p>
            <div class="course-meta">
              <span
                ><el-icon aria-hidden="true"><User /></el-icon
                >{{ course.teacher.displayName }}
                <small
                  v-if="Number(course.teacher?.rating) > 0"
                  class="tabular-nums"
                >
                  ★ {{ Number(course.teacher.rating).toFixed(2) }}
                </small></span
              >
              <span class="tabular-nums"
                ><el-icon aria-hidden="true"><Clock /></el-icon
                >{{
                  t('onlineCourses.minutes', { count: course.durationMinutes })
                }}</span
              >
            </div>
          </div>
        </button>
      </article>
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

    <el-drawer v-model="detailVisible" size="min(560px, 92vw)" destroy-on-close>
      <template #header>
        <div>
          <p class="drawer-eyebrow">{{ t('onlineCourses.drawerEyebrow') }}</p>
          <h2 class="drawer-title">
            {{
              selectedCourse?.title || t('onlineCourses.drawerTitleFallback')
            }}
          </h2>
        </div>
      </template>

      <div v-loading="detailLoading" class="course-detail">
        <template v-if="selectedCourse">
          <div class="detail-banner">
            <span>{{ categoryLabel(selectedCourse.category) }}</span>
            <strong>{{ levelLabel(selectedCourse.level) }}</strong>
          </div>
          <p class="detail-summary">{{ selectedCourse.summary }}</p>
          <p class="detail-description">{{ selectedCourse.description }}</p>

          <div class="detail-facts">
            <div>
              <Clock aria-hidden="true" />
              <span>{{
                t('onlineCourses.minutes', {
                  count: selectedCourse.durationMinutes
                })
              }}</span>
            </div>
            <div>
              <Reading aria-hidden="true" />
              <span>{{
                t('onlineCourses.capacity', { count: selectedCourse.capacity })
              }}</span>
            </div>
            <div>
              <User aria-hidden="true" />
              <span>{{ selectedCourse.teacher.displayName }}</span>
            </div>
          </div>

          <button
            type="button"
            class="teacher-card"
            @click="viewTeacher(selectedCourse.teacher.id)"
          >
            <span class="teacher-avatar" aria-hidden="true">
              {{
                selectedCourse.teacher.displayName?.slice(0, 1) ||
                t('onlineCourses.teacherSeal')
              }}
            </span>
            <span>
              <strong>{{ selectedCourse.teacher.displayName }}</strong>
              <small>
                {{
                  selectedCourse.teacher.school ||
                  t('onlineCourses.teacherTitleFallback')
                }}
              </small>
            </span>
            <span class="teacher-link">{{
              t('onlineCourses.viewTeacher')
            }}</span>
          </button>

          <div class="drawer-actions">
            <div>
              <span class="detail-price tabular-nums">{{
                formatPrice(selectedCourse.priceCents)
              }}</span>
              <small class="detail-price-hint">{{ lt('tuitionHint') }}</small>
            </div>
            <div class="drawer-buttons">
              <el-button
                size="large"
                @click="openPublicCourse(selectedCourse.id)"
              >
                {{ lt('bookWithTeacher') }}
              </el-button>
              <el-button
                type="primary"
                size="large"
                @click="startHomework(selectedCourse.id)"
              >
                {{ t('onlineCourses.startHomework') }}
              </el-button>
            </div>
          </div>
        </template>
      </div>
    </el-drawer>
  </section>
</template>

<style scoped>
.course-page {
  min-width: 0;
  min-height: calc(100vh - 120px);
  padding: clamp(16px, 3vw, 28px);
  color: var(--color-ink);
  font-family: var(--font-body);
  background: var(--color-paper);
}

.hero-panel {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding: clamp(22px, 4vw, 36px);
  border: 1px solid color-mix(in srgb, var(--color-gold) 32%, transparent);
  border-radius: var(--radius-xl);
  color: #fffdf8;
  background:
    radial-gradient(
      circle at 86% 18%,
      color-mix(in srgb, var(--color-gold) 24%, transparent),
      transparent 36%
    ),
    linear-gradient(125deg, var(--color-ink) 0%, var(--color-ink-soft) 100%);
  box-shadow: var(--shadow-md);
}

.eyebrow,
.drawer-eyebrow {
  margin: 0 0 8px;
  color: color-mix(in srgb, var(--color-paper) 72%, var(--color-gold));
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.drawer-eyebrow {
  color: var(--color-cinnabar);
}

.hero-panel h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.65rem, 3vw, 2.5rem);
  font-weight: 700;
  line-height: 1.18;
}

.hero-copy {
  max-width: 680px;
  margin: 12px 0 0;
  color: rgba(255, 253, 248, 0.84);
  line-height: 1.75;
}

.hero-stat {
  min-width: 140px;
  padding: 18px 22px;
  border: 1px solid color-mix(in srgb, var(--color-gold) 45%, transparent);
  border-radius: var(--radius-md);
  color: #fffdf8;
  text-align: center;
  background: rgba(255, 253, 248, 0.1);
  backdrop-filter: blur(8px);
}

.hero-stat strong,
.hero-stat span {
  display: block;
}

.hero-stat strong {
  font-family: var(--font-display);
  font-size: 2.125rem;
  font-weight: 700;
  line-height: 1.1;
  color: #fffdf8;
}

.hero-stat span {
  margin-top: 4px;
  font-size: 0.8125rem;
  color: rgba(255, 253, 248, 0.86);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin: 24px 0;
}

.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 5px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-xs);
}

.category-tabs button {
  min-height: 44px;
  padding: 9px 16px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--color-ink-muted);
  background: transparent;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.category-tabs button:hover {
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.category-tabs button.active {
  border-color: var(--color-line-jade);
  color: var(--color-jade-hover);
  font-weight: 700;
  background: var(--color-jade-soft);
  box-shadow: var(--shadow-xs);
}

.category-tabs button:focus-visible,
.course-card-trigger:focus-visible,
.teacher-card:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.course-search-form {
  width: min(460px, 100%);
  min-width: 0;
}

.course-search {
  width: 100%;
}

.course-search :deep(.el-input-group__append),
.course-search :deep(.el-input-group__append .el-button) {
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.course-search :deep(.el-input__wrapper),
.course-search :deep(.el-input-group__append .el-button) {
  min-height: 44px;
}

.state-panel {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-soft);
}

.course-page :deep(.el-empty__description p) {
  color: var(--color-ink-muted);
}

.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(268px, 1fr));
  gap: 20px;
}

.course-card,
.skeleton-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-soft);
  box-shadow: var(--shadow-sm);
}

.course-card {
  transition:
    transform var(--transition-base),
    box-shadow var(--transition-base),
    border-color var(--transition-base);
}

.course-card:hover {
  border-color: var(--color-line-jade);
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}

.course-card-trigger {
  display: block;
  width: 100%;
  border: 0;
  padding: 0;
  color: inherit;
  text-align: left;
  background: transparent;
  cursor: pointer;
}

.course-cover,
.skeleton-cover {
  position: relative;
  width: 100%;
  height: 172px;
  overflow: hidden;
}

.course-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--transition-slow);
}

.course-card:hover .course-cover img {
  transform: scale(1.04);
}

.cover-fallback {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 22px;
  color: #fffdf8;
  background:
    radial-gradient(
      circle at 82% 20%,
      color-mix(in srgb, var(--color-gold) 30%, transparent),
      transparent 36%
    ),
    linear-gradient(135deg, var(--color-ink), var(--color-jade));
}

.cover-fallback span {
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.cover-fallback strong {
  align-self: flex-end;
  font-family: var(--font-display);
  font-size: 3.25rem;
  font-weight: 700;
  line-height: 1;
  opacity: 0.28;
}

.hsk-chip {
  position: absolute;
  top: 14px;
  left: 14px;
  padding: 5px 10px;
  border: 1px solid rgba(255, 253, 248, 0.35);
  border-radius: var(--radius-pill);
  color: #fffdf8;
  font-size: 0.72rem;
  font-weight: 700;
  background: rgba(15, 38, 43, 0.78);
  backdrop-filter: blur(8px);
}

.level-chip {
  position: absolute;
  top: 14px;
  right: 14px;
  padding: 5px 11px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: 0.75rem;
  font-weight: 700;
  background: rgba(255, 253, 248, 0.92);
  backdrop-filter: blur(8px);
}

.course-body,
.skeleton-body {
  padding: 18px;
}

.course-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.course-heading h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.course-heading strong {
  flex: none;
  color: var(--color-cinnabar);
  font-size: 0.9rem;
  font-weight: 700;
}

.course-body > p {
  display: -webkit-box;
  min-height: 44px;
  margin: 10px 0 16px;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 0.875rem;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.course-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid var(--color-line);
  color: var(--color-ink-muted);
  font-size: 0.78rem;
}

.course-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.pagination {
  justify-content: center;
  margin-top: 28px;
}

.drawer-title {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 700;
  color: var(--color-ink);
}

.course-detail {
  min-height: 320px;
}

.detail-banner {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  min-height: 150px;
  padding: 24px;
  border-radius: var(--radius-md);
  color: #fffdf8;
  background:
    radial-gradient(
      circle at 82% 20%,
      color-mix(in srgb, var(--color-gold) 28%, transparent),
      transparent 38%
    ),
    linear-gradient(135deg, var(--color-ink), var(--color-jade));
  box-shadow: var(--shadow-sm);
}

.detail-banner strong {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  opacity: 0.65;
}

.detail-summary {
  margin: 22px 0 10px;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.65;
}

.detail-description {
  color: var(--color-ink-muted);
  line-height: 1.75;
  white-space: pre-wrap;
}

.detail-facts {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 22px 0;
}

.detail-facts div {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  color: var(--color-ink-soft);
  background: var(--color-paper-tint);
  font-size: 0.85rem;
  font-weight: 500;
}

.detail-facts svg {
  width: 18px;
  color: var(--color-jade);
}

.teacher-card {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 44px;
  padding: 14px 16px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  color: inherit;
  text-align: left;
  background: var(--color-paper-soft);
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.teacher-card:hover {
  border-color: var(--color-line-jade);
  box-shadow: var(--shadow-xs);
}

.teacher-avatar {
  display: grid;
  width: 44px;
  height: 44px;
  margin-right: 12px;
  border-radius: 50%;
  color: #fffdf8;
  font-family: var(--font-display);
  font-weight: 700;
  place-items: center;
  background: var(--color-jade);
}

.teacher-card strong,
.teacher-card small {
  display: block;
}

.teacher-card small {
  margin-top: 4px;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
}

.teacher-link {
  margin-left: auto;
  color: var(--color-jade);
  font-size: 0.8125rem;
  font-weight: 700;
}

.drawer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--color-line);
}

.drawer-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.drawer-actions :deep(.el-button) {
  min-height: 44px;
}

.detail-price {
  display: block;
  color: var(--color-cinnabar);
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
}

.detail-price-hint {
  display: block;
  margin-top: 2px;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
}

@media (max-width: 760px) {
  .course-page {
    padding: 16px;
  }

  .hero-panel,
  .toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .hero-stat {
    align-self: flex-start;
  }

  .category-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
  }

  .category-tabs button {
    flex: 0 0 auto;
  }

  .course-search-form {
    width: 100%;
  }

  .detail-facts {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .course-card,
  .course-cover img,
  .category-tabs button,
  .teacher-card {
    transition: none;
  }
}
</style>
