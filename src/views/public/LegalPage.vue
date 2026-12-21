<script setup>
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

const route = useRoute()
const { t } = useI18n()

const isPrivacy = computed(() => route.path.endsWith('/privacy'))
const documentKey = computed(() => (isPrivacy.value ? 'privacy' : 'terms'))

const sections = computed(() => {
  const keys = isPrivacy.value
    ? ['data', 'use', 'sessions', 'files', 'retention', 'rights']
    : [
        'service',
        'accounts',
        'publicContent',
        'bookings',
        'conduct',
        'availability'
      ]

  return keys.map((key) => ({
    key,
    title: t(`public.legal.${documentKey.value}.sections.${key}.title`),
    body: t(`public.legal.${documentKey.value}.sections.${key}.body`)
  }))
})

watchEffect(() => {
  if (typeof document === 'undefined') return
  const title = t(`public.legal.${documentKey.value}.title`)
  document.title = `${title} · ${t('public.brand.name')}`
})
</script>

<template>
  <article class="legal-page">
    <header class="legal-page__header">
      <p>{{ t('public.legal.eyebrow') }}</p>
      <h1>{{ t(`public.legal.${documentKey}.title`) }}</h1>
      <p>{{ t(`public.legal.${documentKey}.lead`) }}</p>
      <dl>
        <div>
          <dt>{{ t('public.legal.versionLabel') }}</dt>
          <dd>{{ t('public.legal.version') }}</dd>
        </div>
        <div>
          <dt>{{ t('public.legal.updatedLabel') }}</dt>
          <dd>{{ t('public.legal.updatedDate') }}</dd>
        </div>
      </dl>
    </header>

    <div class="legal-page__layout">
      <aside>
        <strong>{{ t('public.legal.onThisPage') }}</strong>
        <a
          v-for="(section, index) in sections"
          :key="section.key"
          :href="`#legal-${section.key}`"
        >
          <span>{{ String(index + 1).padStart(2, '0') }}</span>
          {{ section.title }}
        </a>
      </aside>

      <div class="legal-page__content">
        <div class="legal-page__notice">
          <strong>{{ t('public.legal.betaNoticeTitle') }}</strong>
          <p>{{ t('public.legal.betaNoticeBody') }}</p>
        </div>

        <section
          v-for="(section, index) in sections"
          :id="`legal-${section.key}`"
          :key="section.key"
        >
          <span>{{ String(index + 1).padStart(2, '0') }}</span>
          <div>
            <h2>{{ section.title }}</h2>
            <p>{{ section.body }}</p>
          </div>
        </section>

        <div class="legal-page__contact">
          <div>
            <h2>{{ t('public.legal.contactTitle') }}</h2>
            <p>{{ t('public.legal.contactBody') }}</p>
          </div>
          <RouterLink to="/account-recovery">
            {{ t('public.legal.contactAction') }}
            <span aria-hidden="true">→</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.legal-page {
  width: min(100% - 2rem, 76rem);
  margin-inline: auto;
  padding: clamp(2.5rem, 6vw, 5rem) 0;
}

.legal-page__header {
  padding: clamp(2rem, 5vw, 4.25rem);
  border-radius: var(--radius-lg);
  color: var(--color-surface);
  background:
    radial-gradient(
      circle at 88% 18%,
      rgba(179, 66, 52, 0.45),
      transparent 16rem
    ),
    linear-gradient(
      135deg,
      var(--color-ink) 0%,
      var(--color-ink-soft) 65%,
      var(--color-jade-hover) 100%
    );
  box-shadow: var(--shadow-md);
}

.legal-page__header > p:first-child {
  margin: 0;
  color: color-mix(in srgb, var(--color-gold) 72%, #fffdf8);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.legal-page__header h1 {
  margin: 0.8rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 5.5vw, 4.5rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1.06;
}

.legal-page__header > p:nth-of-type(2) {
  max-width: 48rem;
  margin: 1rem 0 0;
  color: rgba(255, 253, 248, 0.86);
  line-height: 1.75;
}

.legal-page__header dl {
  display: flex;
  flex-wrap: wrap;
  margin: 2rem 0 0;
  gap: 2rem;
}

.legal-page__header dt,
.legal-page__header dd {
  margin: 0;
}

.legal-page__header dt {
  color: rgba(255, 253, 248, 0.76);
  font-size: 0.75rem;
}

.legal-page__header dd {
  margin-top: 0.25rem;
  font-size: 0.84rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.legal-page__layout {
  display: grid;
  padding: clamp(2.5rem, 6vw, 5rem) 0;
  align-items: start;
  grid-template-columns: minmax(12rem, 0.28fr) minmax(0, 0.72fr);
  gap: clamp(2rem, 6vw, 4.5rem);
}

.legal-page__layout > aside {
  position: sticky;
  top: 6rem;
  display: grid;
  gap: 0.25rem;
  padding: 1.15rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.legal-page__layout > aside strong {
  margin-bottom: 0.5rem;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-weight: 700;
}

.legal-page__layout > aside a {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.6rem;
  padding: 0.45rem 0.65rem;
  border-radius: var(--radius-sm);
  color: var(--color-ink-muted);
  font-size: 0.82rem;
  font-weight: 500;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.legal-page__layout > aside a:hover {
  color: var(--color-jade-hover);
  background: var(--color-paper-tint);
}

.legal-page__layout > aside a span {
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
}

.legal-page__notice {
  padding: 1.2rem 1.35rem;
  border: 1px solid rgba(184, 137, 54, 0.3);
  border-left: 3px solid var(--color-gold);
  border-radius: var(--radius-md);
  color: var(--color-ink);
  background: var(--color-gold-soft);
}

.legal-page__notice strong {
  color: var(--color-gold-ink);
}

.legal-page__notice p {
  margin: 0.45rem 0 0;
  color: var(--color-ink-soft);
  line-height: 1.7;
}

.legal-page__content > section {
  display: grid;
  padding: 2.25rem 0;
  grid-template-columns: 2.5rem 1fr;
  gap: 1rem;
  border-bottom: 1px solid var(--color-line);
  scroll-margin-top: 6.5rem;
}

.legal-page__content > section > span {
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.85rem;
  font-weight: 700;
  padding-top: 0.35rem;
}

.legal-page__content h2,
.legal-page__content p {
  margin: 0;
}

.legal-page__content h2 {
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 700;
}

.legal-page__content section p {
  margin-top: 0.8rem;
  color: var(--color-ink-muted);
  line-height: 1.85;
  white-space: pre-line;
}

.legal-page__contact {
  display: flex;
  margin-top: 2rem;
  padding: 1.65rem;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  border-radius: var(--radius-lg);
  color: var(--color-surface);
  background: linear-gradient(
    135deg,
    var(--color-jade) 0%,
    var(--color-jade-hover) 100%
  );
  box-shadow: var(--shadow-sm);
}

.legal-page__contact p {
  margin-top: 0.45rem;
  color: rgba(255, 253, 248, 0.88);
  line-height: 1.6;
}

.legal-page__contact a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.45rem;
  flex: 0 0 auto;
  padding: 0.65rem 1.25rem;
  border-radius: var(--radius-pill);
  color: var(--color-ink);
  background: var(--color-surface);
  font-size: 0.84rem;
  font-weight: 600;
  text-decoration: none;
  box-shadow: var(--shadow-xs);
  transition: transform var(--transition-fast);
}

.legal-page__contact a:hover {
  transform: translateY(-1px);
}

.legal-page__contact a:focus-visible {
  outline-color: var(--color-focus-dark);
}

@media (max-width: 48rem) {
  .legal-page {
    width: min(100% - 1.25rem, 76rem);
  }

  .legal-page__layout {
    grid-template-columns: 1fr;
  }

  .legal-page__layout > aside {
    position: static;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .legal-page__layout > aside strong {
    grid-column: 1 / -1;
  }

  .legal-page__contact {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
