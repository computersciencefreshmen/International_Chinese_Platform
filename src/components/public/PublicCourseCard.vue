<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import EditorialCover from './EditorialCover.vue'

const props = defineProps({
  course: {
    type: Object,
    required: true
  }
})

const { t, locale } = useI18n()

const levelLabel = computed(() =>
  t(`public.course.levels.${props.course.level || 'all'}`)
)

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
  CATEGORY_MAP[value] ? t(CATEGORY_MAP[value]) : value || ''

const displaySummary = computed(() => {
  if (locale.value === 'en' && props.course.summaryEn) {
    return props.course.summaryEn
  }
  return props.course.summary || t('public.course.summaryPending')
})

const teacherRating = computed(() => {
  const score = Number(props.course.teacher?.rating)
  return Number.isFinite(score) && score > 0 ? score.toFixed(2) : ''
})

const lessonsCount = computed(() => {
  const count = Number(props.course.lessonsCount)
  return Number.isFinite(count) && count > 0 ? count : 0
})

const money = computed(() => {
  const cents = Number(props.course.priceCents)
  if (!Number.isFinite(cents) || cents <= 0) {
    return t('public.course.free')
  }

  return new Intl.NumberFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(cents / 100)
})
</script>

<template>
  <article class="course-card">
    <RouterLink :to="`/courses/${course.id}`" class="course-card__cover-link">
      <EditorialCover
        :src="course.coverUrl"
        :alt="course.title || t('public.course.untitled')"
        :category="categoryLabel(course.category)"
      />
      <span v-if="course.hskLevel" class="course-card__hsk">{{
        course.hskLevel
      }}</span>
      <span class="course-card__level">{{ levelLabel }}</span>
    </RouterLink>

    <div class="course-card__body">
      <div class="course-card__meta-top">
        <p class="course-card__category">
          {{ categoryLabel(course.category) }}
        </p>
        <span v-if="lessonsCount" class="course-card__lessons tabular-nums">
          {{ t('public.course.lessonsCount', { count: lessonsCount }) }}
        </span>
      </div>
      <h3>
        <RouterLink :to="`/courses/${course.id}`">
          {{ course.title || t('public.course.untitled') }}
        </RouterLink>
      </h3>
      <p class="course-card__summary">
        {{ displaySummary }}
      </p>
      <p v-if="course.textbookAlignment" class="course-card__textbook">
        {{ course.textbookAlignment }}
      </p>

      <dl class="course-card__facts">
        <div>
          <dt>{{ t('public.course.teacher') }}</dt>
          <dd class="course-card__teacher-cell">
            <img
              v-if="course.teacher?.avatarUrl"
              :src="course.teacher.avatarUrl"
              alt=""
              width="20"
              height="20"
              loading="lazy"
              decoding="async"
            />
            <span>{{ course.teacher?.displayName || '—' }}</span>
            <small v-if="teacherRating" class="tabular-nums"
              >★ {{ teacherRating }}</small
            >
          </dd>
        </div>
        <div>
          <dt>{{ t('public.course.duration') }}</dt>
          <dd class="tabular-nums">
            {{
              t('public.course.minutes', {
                count: Number(course.durationMinutes) || 0
              })
            }}
          </dd>
        </div>
      </dl>

      <footer>
        <span>
          <small>{{ t('public.course.referencePrice') }}</small>
          <strong class="tabular-nums">{{ money }}</strong>
        </span>
        <RouterLink :to="`/courses/${course.id}`">
          {{ t('public.course.viewDetails') }} <span aria-hidden="true">→</span>
        </RouterLink>
      </footer>
    </div>
  </article>
</template>

<style scoped>
.course-card {
  display: flex;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  flex-direction: column;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition:
    transform var(--transition-base),
    border-color var(--transition-fast),
    box-shadow var(--transition-base);
}

.course-card:hover,
.course-card:focus-within {
  transform: translateY(-3px);
  border-color: var(--color-line-jade);
  box-shadow: var(--shadow-md);
}

.course-card__cover-link {
  position: relative;
  display: block;
  overflow: hidden;
}

.course-card__cover-link :deep(.editorial-cover img) {
  transition: transform var(--transition-slow);
}

.course-card:hover .course-card__cover-link :deep(.editorial-cover img) {
  transform: scale(1.04);
}

.course-card__hsk {
  position: absolute;
  top: 0.85rem;
  left: 0.85rem;
  padding: 0.3rem 0.68rem;
  border: 1px solid rgba(255, 253, 248, 0.35);
  border-radius: var(--radius-pill);
  color: #fffdf8;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  background: rgba(15, 38, 43, 0.78);
  backdrop-filter: blur(8px);
}

.course-card__level {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  padding: 0.32rem 0.72rem;
  border: 1px solid rgba(15, 38, 43, 0.08);
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: 0.75rem;
  font-weight: 700;
  background: rgba(255, 253, 248, 0.92);
  box-shadow: var(--shadow-xs);
  backdrop-filter: blur(8px);
}

.course-card__body {
  display: flex;
  height: 100%;
  padding: 1.35rem;
  flex-direction: column;
}

.course-card__meta-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.course-card__category {
  margin: 0;
  color: var(--color-cinnabar);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.course-card__lessons {
  color: var(--color-jade-hover);
  font-size: 0.73rem;
  font-weight: 700;
}

.course-card__textbook {
  margin: 0.55rem 0 0;
  color: var(--color-ink-subtle);
  font-size: 0.76rem;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.course-card__teacher-cell {
  display: flex;
  align-items: center;
  gap: 0.38rem;
}

.course-card__teacher-cell img {
  width: 1.25rem;
  height: 1.25rem;
  flex: 0 0 auto;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--color-line);
}

.course-card__teacher-cell span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.course-card__teacher-cell small {
  flex: 0 0 auto;
  color: var(--color-gold-ink);
  font-size: 0.74rem;
  font-weight: 700;
}

.course-card h3 {
  margin: 0.45rem 0 0;
  font-family: var(--font-display);
  font-size: 1.24rem;
  font-weight: 700;
  line-height: 1.35;
}

.course-card h3 a {
  color: var(--color-ink);
  text-decoration: none;
  transition: color var(--transition-fast);
}

.course-card h3 a:hover {
  color: var(--color-jade);
}

.course-card__summary {
  display: -webkit-box;
  min-height: 3.15rem;
  margin: 0.65rem 0 0;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 0.9rem;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.course-card__facts {
  display: grid;
  margin: 1.1rem 0 0;
  padding-top: 0.9rem;
  border-top: 1px solid var(--color-line);
  grid-template-columns: 1.25fr 0.75fr;
  gap: 0.8rem;
}

.course-card__facts div {
  min-width: 0;
}

.course-card__facts dt,
.course-card__facts dd {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.course-card__facts dt {
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
}

.course-card__facts dd {
  margin-top: 0.2rem;
  color: var(--color-ink);
  font-size: 0.85rem;
  font-weight: 600;
}

.course-card footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: auto;
  padding-top: 1.1rem;
  border-top: 1px solid var(--color-line);
}

.course-card footer > span {
  display: grid;
}

.course-card footer small {
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
}

.course-card footer strong {
  margin-top: 0.15rem;
  color: var(--color-cinnabar);
  font-size: 1.02rem;
  font-weight: 700;
}

.course-card footer a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.35rem;
  padding: 0 0.75rem;
  border-radius: var(--radius-pill);
  color: var(--color-jade);
  font-size: 0.84rem;
  font-weight: 700;
  text-decoration: none;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.course-card footer a:hover {
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
  transform: translateX(2px);
}

@media (prefers-reduced-motion: reduce) {
  .course-card {
    transition: none;
  }
}
</style>
