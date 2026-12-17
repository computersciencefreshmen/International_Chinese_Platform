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
        :category="course.category"
      />
      <span class="course-card__level">{{ levelLabel }}</span>
    </RouterLink>

    <div class="course-card__body">
      <p class="course-card__category">{{ course.category }}</p>
      <h3>
        <RouterLink :to="`/courses/${course.id}`">
          {{ course.title || t('public.course.untitled') }}
        </RouterLink>
      </h3>
      <p class="course-card__summary">
        {{ course.summary || t('public.course.summaryPending') }}
      </p>

      <dl class="course-card__facts">
        <div>
          <dt>{{ t('public.course.teacher') }}</dt>
          <dd>{{ course.teacher?.displayName || '—' }}</dd>
        </div>
        <div>
          <dt>{{ t('public.course.duration') }}</dt>
          <dd>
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
          <strong>{{ money }}</strong>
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
  border: 1px solid var(--public-line, #d8d3c7);
  border-radius: var(--public-radius-md, 1rem);
  background: var(--public-surface, #fffdf7);
  box-shadow: var(--public-shadow-sm, 0 8px 24px rgba(16, 42, 47, 0.06));
  transition:
    transform var(--transition-base, 240ms cubic-bezier(0.2, 0.8, 0.2, 1)),
    border-color var(--transition-fast, 160ms ease),
    box-shadow var(--transition-base, 240ms cubic-bezier(0.2, 0.8, 0.2, 1));
}

.course-card:hover,
.course-card:focus-within {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--public-jade) 38%, var(--public-line));
  box-shadow: var(--public-shadow-md, 0 18px 45px rgba(16, 42, 47, 0.11));
}

.course-card__cover-link {
  position: relative;
  display: block;
}

.course-card__cover-link :deep(.editorial-cover img) {
  transition: transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.course-card:hover .course-card__cover-link :deep(.editorial-cover img) {
  transform: scale(1.03);
}

.course-card__level {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  padding: 0.36rem 0.68rem;
  border: 1px solid rgba(255, 253, 247, 0.7);
  border-radius: 999px;
  color: var(--public-ink, #102a2f);
  font-size: 0.75rem;
  font-weight: 760;
  background: rgba(255, 253, 247, 0.92);
  backdrop-filter: blur(8px);
}

.course-card__body {
  display: flex;
  height: 100%;
  padding: 1.25rem;
  flex-direction: column;
}

.course-card__category {
  margin: 0;
  color: var(--public-vermilion, #b64738);
  font-size: 0.75rem;
  font-weight: 780;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.course-card h3 {
  margin: 0.45rem 0 0;
  font-family: var(--public-display-font);
  font-size: 1.23rem;
  line-height: 1.35;
}

.course-card h3 a {
  color: var(--public-ink, #102a2f);
  text-decoration: none;
  transition: color var(--transition-fast, 160ms ease);
}

.course-card h3 a:hover {
  color: var(--public-jade, #2b665a);
}

.course-card__summary {
  display: -webkit-box;
  min-height: 3.25rem;
  margin: 0.65rem 0 0;
  overflow: hidden;
  color: var(--public-muted, #435658);
  font-size: 0.9rem;
  line-height: 1.72;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.course-card__facts {
  display: grid;
  margin: 1rem 0 0;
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
  color: var(--public-muted, #435658);
  font-size: 0.75rem;
}

.course-card__facts dd {
  margin-top: 0.2rem;
  color: var(--public-ink, #102a2f);
  font-size: 0.84rem;
  font-weight: 700;
}

.course-card footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: auto;
  padding-top: 1.15rem;
  border-top: 1px solid var(--public-line, #d8d3c7);
}

.course-card footer > span {
  display: grid;
}

.course-card footer small {
  color: var(--public-muted, #435658);
  font-size: 0.75rem;
}

.course-card footer strong {
  margin-top: 0.18rem;
  color: var(--public-vermilion, #b64738);
  font-size: 1rem;
}

.course-card footer a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.4rem;
  color: var(--public-jade, #2b665a);
  font-size: 0.84rem;
  font-weight: 780;
  text-decoration: none;
  transition:
    color var(--transition-fast, 160ms ease),
    transform var(--transition-fast, 160ms ease);
}

.course-card footer a:hover {
  color: var(--public-ink, #102a2f);
  transform: translateX(2px);
}

@media (prefers-reduced-motion: reduce) {
  .course-card {
    transition: none;
  }
}
</style>
