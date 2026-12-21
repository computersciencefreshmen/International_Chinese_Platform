<script setup>
import { useI18n } from 'vue-i18n'

import { getTeachers } from '@/api/platform'
import PublicAsyncState from '@/components/public/PublicAsyncState.vue'
import PublicTeacherCard from '@/components/public/PublicTeacherCard.vue'
import { usePublicDirectory } from '@/components/public/usePublicDirectory'
import { usePublicMeta } from '@/components/public/usePublicMeta'

const { t } = useI18n()
const {
  form,
  items: teachers,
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
  fields: ['q', 'specialty', 'minRating'],
  fetchPage: getTeachers,
  topicsOf: (teacher) => teacher.specialties || [],
  topicField: 'specialty'
})

usePublicMeta('public.teachers.metaTitle', 'public.teachers.metaDescription')
</script>

<template>
  <div class="teacher-directory">
    <header class="directory-hero">
      <div>
        <p class="directory-eyebrow">{{ t('public.teachers.eyebrow') }}</p>
        <h1>{{ t('public.teachers.title') }}</h1>
        <p>{{ t('public.teachers.lead') }}</p>
      </div>
      <div v-if="status === 'ready'" class="directory-count" aria-live="polite">
        <strong class="tabular-nums">{{ total }}</strong>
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
            maxlength="100"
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
          maxlength="80"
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
      <div
        v-if="topics.length"
        class="directory-topics"
        role="group"
        :aria-label="t('public.teachers.specialtyLabel')"
      >
        <span>{{ t('public.teachers.specialtyLabel') }}</span>
        <button
          v-for="item in topics"
          :key="item"
          type="button"
          :aria-pressed="filters.specialty === item"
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
          ? t('public.common.loadingTeachers')
          : status === 'error'
            ? t('public.common.teacherLoadErrorTitle')
            : filtered
              ? t('public.teachers.emptyTitle')
              : t('public.home.noTeachersTitle')
      "
      :description="
        status === 'error'
          ? t('public.common.loadErrorBody')
          : status === 'empty'
            ? filtered
              ? t('public.teachers.emptyBody')
              : t('public.home.noTeachersBody')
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

<style scoped src="./directory.css"></style>
