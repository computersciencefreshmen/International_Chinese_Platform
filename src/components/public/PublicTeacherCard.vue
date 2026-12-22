<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  teacher: {
    type: Object,
    required: true
  }
})

const { t, locale } = useI18n()

const specialties = computed(() =>
  Array.isArray(props.teacher.specialties)
    ? props.teacher.specialties.slice(0, 3)
    : []
)

const languages = computed(() =>
  Array.isArray(props.teacher.languages) ? props.teacher.languages : []
)

const certificates = computed(() =>
  Array.isArray(props.teacher.certificates)
    ? props.teacher.certificates.slice(0, 2)
    : []
)

const localizedTitle = computed(() => {
  if (locale.value === 'zh' && props.teacher.headlineZh) {
    return props.teacher.headlineZh
  }
  if (locale.value === 'en' && props.teacher.headlineEn) {
    return props.teacher.headlineEn
  }
  return props.teacher.title || t('public.teacher.profilePending')
})

const localizedBio = computed(() => {
  if (locale.value === 'zh' && props.teacher.bioZh) {
    return props.teacher.bioZh
  }
  if (locale.value === 'en' && props.teacher.bioEn) {
    return props.teacher.bioEn
  }
  return props.teacher.bio || t('public.teacher.bioPending')
})

const formattedRating = computed(() => {
  const score = Number(props.teacher.rating)
  return Number.isFinite(score) && score > 0 ? score.toFixed(2) : ''
})

const completedLessons = computed(() => {
  const count = Number(props.teacher.completedLessons)
  return Number.isFinite(count) && count > 0 ? count : 0
})

const initials = computed(() =>
  String(props.teacher.displayName || t('public.teacher.unnamed'))
    .trim()
    .slice(0, 1)
    .toUpperCase()
)

const money = computed(() => {
  const cents = Number(props.teacher.hourlyRateCents)
  if (!Number.isFinite(cents) || cents <= 0) {
    return t('public.teacher.priceOnRequest')
  }

  return new Intl.NumberFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(cents / 100)
})
</script>

<template>
  <article class="teacher-card">
    <header class="teacher-card__header">
      <div class="teacher-card__avatar">
        <img
          v-if="teacher.avatarUrl"
          :src="teacher.avatarUrl"
          :alt="teacher.displayName || t('public.teacher.unnamed')"
          width="80"
          height="80"
          loading="lazy"
          decoding="async"
        />
        <span v-else>{{ initials }}</span>
      </div>
      <div class="teacher-card__identity">
        <div class="teacher-card__name-line">
          <h3>{{ teacher.displayName || t('public.teacher.unnamed') }}</h3>
          <span v-if="teacher.verified" class="teacher-card__verified">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="m6.2 10.1 2.3 2.3 5.3-5.4" />
            </svg>
            {{ t('public.teacher.verified') }}
          </span>
        </div>
        <p>{{ localizedTitle }}</p>
        <small v-if="teacher.school">{{ teacher.school }}</small>
      </div>
    </header>

    <div
      v-if="formattedRating || completedLessons || teacher.accent"
      class="teacher-card__signals"
    >
      <span
        v-if="formattedRating"
        class="teacher-card__rating tabular-nums"
        :aria-label="
          t('public.teacher.ratingLabel', { rating: formattedRating })
        "
      >
        <span aria-hidden="true">★</span> {{ formattedRating }}
      </span>
      <span v-if="completedLessons" class="teacher-card__lessons tabular-nums">
        {{ t('public.teacher.lessonsCompleted', { count: completedLessons }) }}
      </span>
      <span v-if="teacher.accent" class="teacher-card__accent">
        {{ teacher.accent }}
      </span>
    </div>

    <p class="teacher-card__bio">
      {{ localizedBio }}
    </p>

    <div v-if="specialties.length" class="teacher-card__tags">
      <span v-for="item in specialties" :key="item">{{ item }}</span>
    </div>

    <div v-if="certificates.length" class="teacher-card__certs">
      <span v-for="cert in certificates" :key="cert">{{ cert }}</span>
    </div>

    <dl class="teacher-card__facts">
      <div>
        <dt>{{ t('public.teacher.experience') }}</dt>
        <dd class="tabular-nums">
          {{
            t('public.teacher.years', {
              count: Number(teacher.experienceYears) || 0
            })
          }}
        </dd>
      </div>
      <div>
        <dt>{{ t('public.teacher.courses') }}</dt>
        <dd class="tabular-nums">
          {{ Number(teacher.publishedCourseCount) || 0 }}
        </dd>
      </div>
      <div>
        <dt>{{ t('public.teacher.languages') }}</dt>
        <dd>{{ languages.length ? languages.join(' · ') : '—' }}</dd>
      </div>
    </dl>

    <footer class="teacher-card__footer">
      <span>
        <small>{{ t('public.teacher.referenceRate') }}</small>
        <strong class="tabular-nums">{{ money }}</strong>
      </span>
      <RouterLink
        :to="`/teachers/${teacher.id}`"
        class="teacher-card__link"
        :aria-label="
          t('public.teacher.viewNamed', {
            name: teacher.displayName || t('public.teacher.unnamed')
          })
        "
      >
        {{ t('public.teacher.viewProfile') }}
        <span aria-hidden="true">→</span>
      </RouterLink>
    </footer>
  </article>
</template>

<style scoped>
.teacher-card {
  display: flex;
  min-width: 0;
  height: 100%;
  padding: 1.4rem;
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

.teacher-card:hover,
.teacher-card:focus-within {
  transform: translateY(-3px);
  border-color: var(--color-line-jade);
  box-shadow: var(--shadow-md);
}

.teacher-card__header {
  display: flex;
  align-items: center;
  gap: 0.95rem;
}

.teacher-card__avatar {
  display: grid;
  width: 4.5rem;
  height: 4.5rem;
  flex: 0 0 auto;
  overflow: hidden;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--color-gold) 35%, var(--color-line));
  border-radius: var(--radius-md);
  color: var(--color-surface);
  font-family: var(--font-display);
  font-size: 1.55rem;
  font-weight: 700;
  background: linear-gradient(
    145deg,
    var(--color-ink) 0%,
    var(--color-ink-soft) 100%
  );
  box-shadow: var(--shadow-xs);
}

.teacher-card__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
}

.teacher-card__identity {
  min-width: 0;
}

.teacher-card__name-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.teacher-card h3,
.teacher-card p {
  margin: 0;
}

.teacher-card h3 {
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.22rem;
  font-weight: 700;
}

.teacher-card__identity p,
.teacher-card__identity small {
  display: block;
  overflow: hidden;
  color: var(--color-ink-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.teacher-card__identity p {
  margin-top: 0.25rem;
  font-size: 0.9rem;
}

.teacher-card__identity small {
  margin-top: 0.2rem;
  color: var(--color-ink-subtle);
  font-size: 0.78rem;
}

.teacher-card__verified {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.16rem 0.55rem 0.16rem 0.35rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-size: 0.72rem;
  font-weight: 700;
}

.teacher-card__verified svg {
  width: 0.95rem;
  height: 0.95rem;
  border-radius: 50%;
  fill: var(--color-jade);
  stroke: #fffdf8;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.teacher-card__signals {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.85rem;
}

.teacher-card__rating {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.2rem 0.58rem;
  border: 1px solid rgba(184, 137, 54, 0.38);
  border-radius: var(--radius-pill);
  background: var(--color-gold-soft);
  color: var(--color-gold-ink);
  font-size: 0.75rem;
  font-weight: 700;
}

.teacher-card__lessons,
.teacher-card__accent {
  padding: 0.2rem 0.58rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  background: var(--color-paper-tint);
  color: var(--color-ink-muted);
  font-size: 0.74rem;
  font-weight: 600;
}

.teacher-card__bio {
  display: -webkit-box;
  min-height: 3.15rem;
  margin-top: 0.85rem !important;
  overflow: hidden;
  color: var(--color-ink-muted);
  font-size: 0.91rem;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.teacher-card__tags {
  display: flex;
  min-height: 1.9rem;
  margin-top: 0.85rem;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.teacher-card__tags span {
  padding: 0.3rem 0.7rem;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  color: var(--color-jade-hover);
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--color-jade-soft);
}

.teacher-card__certs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.55rem;
}

.teacher-card__certs span {
  padding: 0.22rem 0.6rem;
  border: 1px dashed var(--color-line-strong);
  border-radius: var(--radius-xs);
  color: var(--color-ink-subtle);
  font-size: 0.72rem;
  font-weight: 600;
  background: var(--color-paper);
}

.teacher-card__facts {
  display: grid;
  margin: 1.15rem 0 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
}

.teacher-card__facts div {
  min-width: 0;
  padding: 0.8rem 0.5rem;
}

.teacher-card__facts div + div {
  border-left: 1px solid var(--color-line);
}

.teacher-card__facts dt,
.teacher-card__facts dd {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.teacher-card__facts dt {
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
}

.teacher-card__facts dd {
  margin-top: 0.25rem;
  color: var(--color-ink);
  font-size: 0.84rem;
  font-weight: 700;
}

.teacher-card__footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: auto;
  padding-top: 1.1rem;
}

.teacher-card__footer > span {
  display: grid;
}

.teacher-card__footer small {
  color: var(--color-ink-subtle);
  font-size: 0.75rem;
}

.teacher-card__footer strong {
  margin-top: 0.15rem;
  color: var(--color-cinnabar);
  font-size: 1.02rem;
  font-weight: 700;
}

.teacher-card__link {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.6rem 1rem;
  border: 1px solid var(--color-ink);
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.teacher-card__link:hover {
  border-color: var(--color-jade);
  color: var(--color-surface);
  background: var(--color-jade);
}

.teacher-card__link:active {
  transform: scale(0.985);
}

@media (max-width: 28rem) {
  .teacher-card__facts {
    grid-template-columns: 1fr 1fr;
  }

  .teacher-card__facts div:nth-child(3) {
    grid-column: 1 / -1;
    border-top: 1px solid var(--color-line);
    border-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .teacher-card {
    transition: none;
  }
}
</style>
