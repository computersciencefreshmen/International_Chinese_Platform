<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { getCourses } from '@/api/platform'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import PublicCourseCard from '@/components/public/PublicCourseCard.vue'
import { usePublicMeta } from '@/components/public/usePublicMeta'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const form = reactive({
  q: '',
  category: ''
})

const courses = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 9
const status = ref('loading')

const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / pageSize))
)
const categorySuggestions = computed(() =>
  [
    ...new Set(courses.value.map((course) => course.category).filter(Boolean))
  ].sort()
)

usePublicMeta('public.courses.metaTitle', 'public.courses.metaDescription')

const positiveInteger = (value, fallback = 1) => {
  const parsed = Number.parseInt(String(value || ''), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const readQuery = () => {
  form.q = typeof route.query.q === 'string' ? route.query.q : ''
  form.category =
    typeof route.query.category === 'string' ? route.query.category : ''
  page.value = positiveInteger(route.query.page)
}

const loadCourses = async () => {
  status.value = 'loading'
  try {
    const result = await getCourses({
      page: page.value,
      pageSize,
      search: form.q.trim() || undefined,
      category: form.category.trim() || undefined
    })
    courses.value = result?.items ?? []
    total.value = Number(result?.pagination?.total) || 0
    status.value = courses.value.length ? 'ready' : 'empty'
  } catch {
    courses.value = []
    total.value = 0
    status.value = 'error'
  }
}

const normalizedQuery = (nextPage = 1) => {
  const query = {}
  const q = form.q.trim()
  const category = form.category.trim()
  if (q) query.q = q
  if (category) query.category = category
  if (nextPage > 1) query.page = String(nextPage)
  return query
}

const sameQuery = (left, right) =>
  JSON.stringify(left) === JSON.stringify(right)

const applyFilters = async () => {
  const query = normalizedQuery(1)
  if (sameQuery(query, route.query)) {
    page.value = 1
    await loadCourses()
    return
  }
  await router.replace({ path: '/courses', query })
}

const clearFilters = async () => {
  form.q = ''
  form.category = ''
  if (Object.keys(route.query).length === 0) {
    page.value = 1
    await loadCourses()
    return
  }
  await router.replace({ path: '/courses' })
}

const changePage = async (nextPage) => {
  if (nextPage < 1 || nextPage > totalPages.value || nextPage === page.value) {
    return
  }
  await router.replace({
    path: '/courses',
    query: normalizedQuery(nextPage)
  })
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
}

watch(
  () => ({ ...route.query }),
  async () => {
    readQuery()
    await loadCourses()
  },
  { immediate: true }
)
</script>

<template>
  <div class="course-directory">
    <header class="directory-hero">
      <div>
        <p class="directory-eyebrow">{{ t('public.courses.eyebrow') }}</p>
        <h1>{{ t('public.courses.title') }}</h1>
        <p>{{ t('public.courses.lead') }}</p>
      </div>
      <div v-if="total > 0" class="directory-count" aria-live="polite">
        <strong>{{ total }}</strong>
        <span>{{ t('public.courses.publishedCount') }}</span>
      </div>
    </header>

    <form class="directory-filter" role="search" @submit.prevent="applyFilters">
      <label>
        <span>{{ t('public.courses.searchLabel') }}</span>
        <span class="directory-input">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input
            v-model="form.q"
            type="search"
            name="course-search"
            :placeholder="t('public.courses.searchPlaceholder')"
            autocomplete="off"
          />
        </span>
      </label>
      <label>
        <span>{{ t('public.courses.categoryLabel') }}</span>
        <input
          v-model="form.category"
          type="text"
          name="category"
          list="public-course-categories"
          :placeholder="t('public.courses.categoryPlaceholder')"
          autocomplete="off"
        />
        <datalist id="public-course-categories">
          <option
            v-for="category in categorySuggestions"
            :key="category"
            :value="category"
          />
        </datalist>
      </label>
      <div class="directory-filter__actions">
        <button type="submit" class="directory-submit">
          {{ t('public.common.applyFilters') }}
        </button>
        <button type="button" class="directory-reset" @click="clearFilters">
          {{ t('public.common.clearFilters') }}
        </button>
      </div>
    </form>

    <PublicAsyncState
      v-if="status !== 'ready'"
      :state="status"
      :title="
        status === 'loading'
          ? t('public.common.loadingCourses')
          : status === 'error'
            ? t('public.common.courseLoadErrorTitle')
            : t('public.courses.emptyTitle')
      "
      :description="
        status === 'error'
          ? t('public.common.loadErrorBody')
          : status === 'empty'
            ? t('public.courses.emptyBody')
            : ''
      "
      :action-label="
        status === 'error'
          ? t('public.common.retry')
          : status === 'empty'
            ? t('public.common.clearFilters')
            : ''
      "
      @action="status === 'error' ? loadCourses() : clearFilters()"
    />

    <template v-else>
      <div class="directory-results" aria-live="polite">
        <p>{{ t('public.courses.results', { count: total }) }}</p>
        <span>{{ t('public.courses.publishedOnly') }}</span>
      </div>
      <div class="course-directory__grid">
        <PublicCourseCard
          v-for="course in courses"
          :key="course.id"
          :course="course"
        />
      </div>

      <nav
        v-if="totalPages > 1"
        class="directory-pagination"
        :aria-label="t('public.common.pagination')"
      >
        <button
          type="button"
          :disabled="page <= 1"
          @click="changePage(page - 1)"
        >
          <span aria-hidden="true">←</span> {{ t('public.common.previous') }}
        </button>
        <span>{{
          t('public.common.pageOf', { page, total: totalPages })
        }}</span>
        <button
          type="button"
          :disabled="page >= totalPages"
          @click="changePage(page + 1)"
        >
          {{ t('public.common.next') }} <span aria-hidden="true">→</span>
        </button>
      </nav>
    </template>
  </div>
</template>

<style scoped>
.course-directory {
  width: min(100% - 2rem, 80rem);
  min-height: 70vh;
  margin-inline: auto;
  padding: clamp(3rem, 7vw, 6rem) 0;
}

.directory-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
}

.directory-eyebrow {
  margin: 0;
  color: var(--public-vermilion);
  font-size: 0.72rem;
  font-weight: 820;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.directory-hero h1 {
  max-width: 16ch;
  margin: 0.7rem 0 0;
  font-family: var(--public-display-font);
  font-size: clamp(2.4rem, 5vw, 4.5rem);
  font-weight: 630;
  letter-spacing: -0.045em;
  line-height: 1.06;
}

.directory-hero > div:first-child > p:last-child {
  max-width: 45rem;
  margin: 1rem 0 0;
  color: var(--public-muted);
  line-height: 1.8;
}

.directory-count {
  display: grid;
  min-width: 8.5rem;
  padding: 1rem 1.2rem;
  border-left: 3px solid var(--public-vermilion);
  background: rgba(255, 253, 247, 0.55);
}

.directory-count strong {
  font-family: var(--public-display-font);
  font-size: 2.3rem;
}

.directory-count span {
  color: var(--public-muted);
  font-size: 0.72rem;
}

.directory-filter {
  display: grid;
  margin: 2.5rem 0 2rem;
  padding: 1rem;
  align-items: end;
  grid-template-columns: minmax(15rem, 1.5fr) minmax(12rem, 1fr) auto;
  gap: 0.75rem;
  border: 1px solid var(--public-line);
  border-radius: var(--public-radius-lg);
  background: var(--public-surface);
  box-shadow: var(--public-shadow-sm);
}

.directory-filter label {
  display: grid;
  min-width: 0;
  gap: 0.42rem;
}

.directory-filter label > span:first-child {
  color: var(--public-muted);
  font-size: 0.72rem;
  font-weight: 720;
}

.directory-filter input {
  width: 100%;
  min-height: 2.85rem;
  padding: 0.65rem 0.8rem;
  border: 1px solid var(--public-line);
  border-radius: var(--public-radius-sm);
  color: var(--public-ink);
  background: #fff;
}

.directory-input {
  position: relative;
  display: block;
}

.directory-input svg {
  position: absolute;
  top: 50%;
  left: 0.8rem;
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: var(--public-muted);
  stroke-width: 1.8;
  transform: translateY(-50%);
}

.directory-input input {
  padding-left: 2.35rem;
}

.directory-filter__actions {
  display: flex;
  gap: 0.45rem;
}

.directory-filter__actions button {
  min-height: 2.85rem;
  padding: 0.65rem 0.9rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 760;
  cursor: pointer;
}

.directory-submit {
  border: 1px solid var(--public-ink);
  color: #fff;
  background: var(--public-ink);
}

.directory-reset {
  border: 1px solid var(--public-line);
  color: var(--public-muted);
  background: transparent;
}

.directory-results {
  display: flex;
  margin-bottom: 1rem;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  color: var(--public-muted);
  font-size: 0.78rem;
}

.directory-results p {
  margin: 0;
  color: var(--public-ink);
  font-weight: 730;
}

.course-directory__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.directory-pagination {
  display: flex;
  margin-top: 2.5rem;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.directory-pagination button {
  min-height: 2.75rem;
  padding: 0.65rem 1rem;
  border: 1px solid var(--public-line);
  border-radius: 999px;
  color: var(--public-ink);
  background: var(--public-surface);
  cursor: pointer;
}

.directory-pagination button:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

.directory-pagination > span {
  color: var(--public-muted);
  font-size: 0.8rem;
}

@media (max-width: 64rem) {
  .course-directory__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 48rem) {
  .directory-filter {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 44rem) {
  .course-directory {
    width: min(100% - 1.25rem, 80rem);
    padding-top: 3rem;
  }

  .directory-hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .course-directory__grid {
    grid-template-columns: 1fr;
  }

  .directory-filter__actions button {
    flex: 1;
  }
}
</style>
