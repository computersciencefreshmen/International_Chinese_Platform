<script setup>
import { useI18n } from 'vue-i18n'

import { getCourses } from '@/api/platform'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import PublicCourseCard from '@/components/public/PublicCourseCard.vue'
import { usePublicDirectory } from '@/components/public/usePublicDirectory'
import { usePublicMeta } from '@/components/public/usePublicMeta'

const { t } = useI18n()
const {
  form,
  items: courses,
  total,
  topics,
  filters,
  filtered,
  status,
  page,
  totalPages,
  reload,
  applyFilters,
  clearFilters,
  changePage,
  toggleTopic
} = usePublicDirectory({
  fields: ['q', 'category'],
  fetchPage: (params) => getCourses({ ...params, status: 'published' }),
  topicsOf: (course) => [course.category],
  topicField: 'category'
})

usePublicMeta('public.courses.metaTitle', 'public.courses.metaDescription')
</script>

<template>
  <div class="course-directory">
    <header class="directory-hero">
      <div>
        <p class="directory-eyebrow">{{ t('public.courses.eyebrow') }}</p>
        <h1>{{ t('public.courses.title') }}</h1>
        <p>{{ t('public.courses.lead') }}</p>
      </div>
      <div v-if="status === 'ready'" class="directory-count" aria-live="polite">
        <strong class="tabular-nums">{{ total }}</strong>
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
            maxlength="100"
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
          maxlength="80"
          type="text"
          name="category"
          list="public-course-categories"
          :placeholder="t('public.courses.categoryPlaceholder')"
          autocomplete="off"
        />
        <datalist id="public-course-categories">
          <option
            v-for="category in topics"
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
      <div
        v-if="topics.length"
        class="directory-topics"
        role="group"
        :aria-label="t('public.courses.categoryLabel')"
      >
        <span>{{ t('public.courses.categoryLabel') }}</span>
        <button
          v-for="item in topics"
          :key="item"
          type="button"
          :aria-pressed="filters.category === item"
          @click="toggleTopic(item)"
        >
          {{ item }}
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
            : filtered
              ? t('public.courses.emptyTitle')
              : t('public.home.noCoursesTitle')
      "
      :description="
        status === 'error'
          ? t('public.common.loadErrorBody')
          : status === 'empty'
            ? filtered
              ? t('public.courses.emptyBody')
              : t('public.home.noCoursesBody')
            : ''
      "
      :action-label="
        status === 'error'
          ? t('public.common.retry')
          : status === 'empty' && filtered
            ? t('public.common.clearFilters')
            : ''
      "
      @action="status === 'error' ? reload() : clearFilters()"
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

<style scoped src="./directory.css"></style>
