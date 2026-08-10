<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { getTeachers } from '@/api/platform'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import PublicTeacherCard from '@/components/public/PublicTeacherCard.vue'
import { usePublicMeta } from '@/components/public/usePublicMeta'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const form = reactive({
  q: '',
  specialty: '',
  minRating: ''
})

const teachers = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 9
const status = ref('loading')

const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / pageSize))
)
const directoryPath = computed(() =>
  route.name === 'orderTeacher' ? '/student/order' : '/teachers'
)

usePublicMeta('public.teachers.metaTitle', 'public.teachers.metaDescription')

const positiveInteger = (value, fallback = 1) => {
  const parsed = Number.parseInt(String(value || ''), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const readQuery = () => {
  form.q = typeof route.query.q === 'string' ? route.query.q : ''
  form.specialty =
    typeof route.query.specialty === 'string' ? route.query.specialty : ''
  form.minRating =
    typeof route.query.minRating === 'string' ? route.query.minRating : ''
  page.value = positiveInteger(route.query.page)
}

const loadTeachers = async () => {
  status.value = 'loading'
  try {
    const result = await getTeachers({
      page: page.value,
      pageSize,
      search: form.q.trim() || undefined,
      specialty: form.specialty.trim() || undefined,
      minRating: form.minRating || undefined
    })
    teachers.value = result?.items ?? []
    total.value = Number(result?.pagination?.total) || 0
    status.value = teachers.value.length ? 'ready' : 'empty'
  } catch {
    teachers.value = []
    total.value = 0
    status.value = 'error'
  }
}

const normalizedQuery = (nextPage = 1) => {
  const query = {}
  const q = form.q.trim()
  const specialty = form.specialty.trim()
  if (q) query.q = q
  if (specialty) query.specialty = specialty
  if (form.minRating) query.minRating = form.minRating
  if (nextPage > 1) query.page = String(nextPage)
  return query
}

const sameQuery = (left, right) =>
  JSON.stringify(left) === JSON.stringify(right)

const applyFilters = async () => {
  const query = normalizedQuery(1)
  if (sameQuery(query, route.query)) {
    page.value = 1
    await loadTeachers()
    return
  }
  await router.replace({ path: directoryPath.value, query })
}

const clearFilters = async () => {
  form.q = ''
  form.specialty = ''
  form.minRating = ''
  if (Object.keys(route.query).length === 0) {
    page.value = 1
    await loadTeachers()
    return
  }
  await router.replace({ path: directoryPath.value })
}

const changePage = async (nextPage) => {
  if (nextPage < 1 || nextPage > totalPages.value || nextPage === page.value) {
    return
  }
  await router.replace({
    path: directoryPath.value,
    query: normalizedQuery(nextPage)
  })
  const reducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)'
  ).matches
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
}

watch(
  () => ({ ...route.query }),
  async () => {
    readQuery()
    await loadTeachers()
  },
  { immediate: true }
)
</script>

<template>
  <div class="teacher-directory">
    <header class="directory-hero">
      <div>
        <p class="directory-eyebrow">{{ t('public.teachers.eyebrow') }}</p>
        <h1>{{ t('public.teachers.title') }}</h1>
        <p>{{ t('public.teachers.lead') }}</p>
      </div>
      <div v-if="total > 0" class="directory-count" aria-live="polite">
        <strong>{{ total }}</strong>
        <span>{{ t('public.teachers.availableCount') }}</span>
      </div>
    </header>

    <form class="directory-filter" role="search" @submit.prevent="applyFilters">
      <label>
        <span>{{ t('public.teachers.searchLabel') }}</span>
        <span class="directory-input">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input
            v-model="form.q"
            type="search"
            name="teacher-search"
            :placeholder="t('public.teachers.searchPlaceholder')"
            autocomplete="off"
          />
        </span>
      </label>
      <label>
        <span>{{ t('public.teachers.specialtyLabel') }}</span>
        <input
          v-model="form.specialty"
          type="text"
          name="specialty"
          :placeholder="t('public.teachers.specialtyPlaceholder')"
          autocomplete="off"
        />
      </label>
      <label>
        <span>{{ t('public.teachers.ratingLabel') }}</span>
        <select v-model="form.minRating" name="min-rating">
          <option value="">{{ t('public.teachers.anyRating') }}</option>
          <option value="4">{{ t('public.teachers.ratingFour') }}</option>
          <option value="4.5">{{ t('public.teachers.ratingFourFive') }}</option>
          <option value="4.8">
            {{ t('public.teachers.ratingFourEight') }}
          </option>
        </select>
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
          ? t('public.common.loadingTeachers')
          : status === 'error'
            ? t('public.common.teacherLoadErrorTitle')
            : t('public.teachers.emptyTitle')
      "
      :description="
        status === 'error'
          ? t('public.common.loadErrorBody')
          : status === 'empty'
            ? t('public.teachers.emptyBody')
            : ''
      "
      :action-label="
        status === 'error'
          ? t('public.common.retry')
          : status === 'empty'
            ? t('public.common.clearFilters')
            : ''
      "
      @action="status === 'error' ? loadTeachers() : clearFilters()"
    />

    <template v-else>
      <div class="directory-results" aria-live="polite">
        <p>
          {{ t('public.teachers.results', { count: total }) }}
        </p>
        <span>{{ t('public.teachers.verifiedOnly') }}</span>
      </div>
      <div class="teacher-directory__grid">
        <PublicTeacherCard
          v-for="teacher in teachers"
          :key="teacher.id"
          :teacher="teacher"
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
.teacher-directory {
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
  grid-template-columns:
    minmax(14rem, 1.4fr) minmax(12rem, 1fr) minmax(9rem, 0.7fr)
    auto;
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

.directory-filter input,
.directory-filter select {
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

.teacher-directory__grid {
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

@media (max-width: 68rem) {
  .directory-filter {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .teacher-directory__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 44rem) {
  .teacher-directory {
    width: min(100% - 1.25rem, 80rem);
    padding-top: 3rem;
  }

  .directory-hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .directory-filter,
  .teacher-directory__grid {
    grid-template-columns: 1fr;
  }

  .directory-filter__actions button {
    flex: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .directory-pagination button {
    scroll-behavior: auto;
  }
}
</style>
