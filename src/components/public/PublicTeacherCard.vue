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
        <p>{{ teacher.title || t('public.teacher.profilePending') }}</p>
        <small v-if="teacher.school">{{ teacher.school }}</small>
      </div>
    </header>

    <p class="teacher-card__bio">
      {{ teacher.bio || t('public.teacher.bioPending') }}
    </p>

    <div v-if="specialties.length" class="teacher-card__tags">
      <span v-for="item in specialties" :key="item">{{ item }}</span>
    </div>

    <dl class="teacher-card__facts">
      <div>
        <dt>{{ t('public.teacher.experience') }}</dt>
        <dd>
          {{
            t('public.teacher.years', {
              count: Number(teacher.experienceYears) || 0
            })
          }}
        </dd>
      </div>
      <div>
        <dt>{{ t('public.teacher.courses') }}</dt>
        <dd>{{ Number(teacher.publishedCourseCount) || 0 }}</dd>
      </div>
      <div>
        <dt>{{ t('public.teacher.languages') }}</dt>
        <dd>{{ languages.length ? languages.join(' · ') : '—' }}</dd>
      </div>
    </dl>

    <footer class="teacher-card__footer">
      <span>
        <small>{{ t('public.teacher.referenceRate') }}</small>
        <strong>{{ money }}</strong>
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
  padding: 1.35rem;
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

.teacher-card:hover,
.teacher-card:focus-within {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--public-jade) 38%, var(--public-line));
  box-shadow: var(--public-shadow-md, 0 18px 45px rgba(16, 42, 47, 0.11));
}

.teacher-card__header {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}

.teacher-card__avatar {
  display: grid;
  width: 4.5rem;
  height: 4.5rem;
  flex: 0 0 auto;
  overflow: hidden;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--public-gold) 32%, transparent);
  border-radius: 1.35rem 1.35rem 1.35rem 0.35rem;
  color: var(--public-surface, #fffdf7);
  font-family: var(--public-display-font);
  font-size: 1.55rem;
  background: var(--public-ink, #102a2f);
}

.teacher-card__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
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
  color: var(--public-ink, #102a2f);
  font-family: var(--public-display-font);
  font-size: 1.2rem;
}

.teacher-card__identity p,
.teacher-card__identity small {
  display: block;
  overflow: hidden;
  color: var(--public-muted, #435658);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.teacher-card__identity p {
  margin-top: 0.25rem;
  font-size: 0.9rem;
}

.teacher-card__identity small {
  margin-top: 0.2rem;
  font-size: 0.78rem;
}

.teacher-card__verified {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  color: var(--public-jade, #2b665a);
  font-size: 0.75rem;
  font-weight: 780;
}

.teacher-card__verified svg {
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  fill: var(--public-jade, #2f746b);
  stroke: #fff;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.teacher-card__bio {
  display: -webkit-box;
  min-height: 3.3rem;
  margin-top: 1.1rem !important;
  overflow: hidden;
  color: var(--public-muted, #62757a);
  font-size: 0.91rem;
  line-height: 1.72;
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
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  color: var(--public-jade, #2f746b);
  font-size: 0.75rem;
  font-weight: 680;
  background: color-mix(in srgb, var(--public-jade) 8%, transparent);
}

.teacher-card__facts {
  display: grid;
  margin: 1.15rem 0 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--public-line, #d8d3c7);
  border-bottom: 1px solid var(--public-line, #d8d3c7);
}

.teacher-card__facts div {
  min-width: 0;
  padding: 0.8rem 0.5rem;
}

.teacher-card__facts div + div {
  border-left: 1px solid var(--public-line, #d8d3c7);
}

.teacher-card__facts dt,
.teacher-card__facts dd {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.teacher-card__facts dt {
  color: var(--public-muted, #435658);
  font-size: 0.75rem;
}

.teacher-card__facts dd {
  margin-top: 0.25rem;
  color: var(--public-ink, #102a2f);
  font-size: 0.84rem;
  font-weight: 760;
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
  color: var(--public-muted, #435658);
  font-size: 0.75rem;
}

.teacher-card__footer strong {
  margin-top: 0.18rem;
  color: var(--public-vermilion, #b64738);
  font-size: 1rem;
}

.teacher-card__link {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.65rem 0.9rem;
  border: 1px solid var(--public-ink, #102a2f);
  border-radius: 999px;
  color: var(--public-ink, #102a2f);
  font-size: 0.82rem;
  font-weight: 760;
  text-decoration: none;
  transition:
    color var(--transition-fast, 160ms ease),
    background-color var(--transition-fast, 160ms ease),
    transform var(--transition-fast, 160ms ease);
}

.teacher-card__link:hover {
  color: var(--public-surface, #fffdf7);
  background: var(--public-ink, #102a2f);
}

@media (max-width: 28rem) {
  .teacher-card__facts {
    grid-template-columns: 1fr 1fr;
  }

  .teacher-card__facts div:nth-child(3) {
    grid-column: 1 / -1;
    border-top: 1px solid var(--public-line, #d8d3c7);
    border-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .teacher-card {
    transition: none;
  }
}
</style>
