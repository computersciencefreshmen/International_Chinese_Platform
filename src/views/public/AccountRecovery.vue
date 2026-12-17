<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { usePublicMeta } from '@/components/public/usePublicMeta'

const { t } = useI18n()

const supportEmail =
  import.meta.env.VITE_SUPPORT_EMAIL || 'yanghanyu2023@gmail.com'
const mailto = computed(() => {
  const subject = encodeURIComponent(t('public.recovery.emailSubject'))
  return `mailto:${supportEmail}?subject=${subject}`
})

usePublicMeta('public.recovery.metaTitle', 'public.recovery.metaDescription')
</script>

<template>
  <section class="recovery-page" aria-labelledby="recovery-title">
    <div class="recovery-page__art" aria-hidden="true">
      <span class="recovery-page__sun"></span>
      <span class="recovery-page__arch"></span>
      <svg class="recovery-page__keyhole" viewBox="0 0 96 96" focusable="false">
        <circle cx="48" cy="35" r="18" />
        <path d="M40 48h16l7 32H33z" />
      </svg>
    </div>
    <div class="recovery-page__content">
      <p>{{ t('public.recovery.eyebrow') }}</p>
      <h1 id="recovery-title">{{ t('public.recovery.title') }}</h1>
      <p>{{ t('public.recovery.lead') }}</p>

      <ol>
        <li>
          <span>01</span>
          <div>
            <h2>{{ t('public.recovery.stepOneTitle') }}</h2>
            <p>{{ t('public.recovery.stepOneBody') }}</p>
          </div>
        </li>
        <li>
          <span>02</span>
          <div>
            <h2>{{ t('public.recovery.stepTwoTitle') }}</h2>
            <p>{{ t('public.recovery.stepTwoBody') }}</p>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <h2>{{ t('public.recovery.stepThreeTitle') }}</h2>
            <p>{{ t('public.recovery.stepThreeBody') }}</p>
          </div>
        </li>
      </ol>

      <div class="recovery-page__warning" role="note">
        <strong>{{ t('public.recovery.securityTitle') }}</strong>
        <p>{{ t('public.recovery.securityBody') }}</p>
      </div>

      <div class="recovery-page__actions">
        <a :href="mailto">
          {{ t('public.recovery.emailSupport') }}
          <span aria-hidden="true">→</span>
        </a>
        <RouterLink to="/login">{{
          t('public.recovery.backToSignIn')
        }}</RouterLink>
      </div>
      <p class="recovery-page__address">
        {{ t('public.recovery.supportAddress') }}
        <a :href="mailto">{{ supportEmail }}</a>
      </p>
    </div>
  </section>
</template>

<style scoped>
.recovery-page {
  display: grid;
  width: min(100% - 2rem, 68rem);
  min-height: 38rem;
  margin: clamp(2rem, 6vw, 5rem) auto;
  overflow: hidden;
  grid-template-columns: minmax(17rem, 0.72fr) minmax(0, 1.28fr);
  border: 1px solid var(--public-line);
  border-radius: var(--public-radius-lg);
  background: var(--public-surface);
  box-shadow: var(--public-shadow-md);
}

.recovery-page__art {
  position: relative;
  min-height: 100%;
  overflow: hidden;
  color: #fff;
  background: var(--public-ink);
}

.recovery-page__art::after {
  position: absolute;
  inset: 0;
  opacity: 0.14;
  background-image: repeating-linear-gradient(
    90deg,
    transparent 0 35px,
    rgba(255, 255, 255, 0.17) 36px
  );
  content: '';
}

.recovery-page__sun {
  position: absolute;
  top: 12%;
  right: 12%;
  z-index: 1;
  width: 6rem;
  height: 6rem;
  border-radius: 50%;
  background: var(--public-vermilion);
}

.recovery-page__arch {
  position: absolute;
  bottom: -3rem;
  left: 8%;
  z-index: 1;
  width: 75%;
  height: 70%;
  border: 2px solid rgba(255, 255, 255, 0.45);
  border-bottom: 0;
  border-radius: 8rem 8rem 0 0;
}

.recovery-page__keyhole {
  position: absolute;
  bottom: 14%;
  left: 18%;
  z-index: 2;
  width: 6rem;
  height: 6rem;
  overflow: visible;
}

.recovery-page__keyhole circle {
  fill: var(--public-gold);
}

.recovery-page__keyhole path {
  fill: var(--public-surface);
}

.recovery-page__content {
  min-width: 0;
  padding: clamp(2rem, 5vw, 4.5rem);
}

.recovery-page__content > p:first-child {
  margin: 0;
  color: var(--public-vermilion);
  font-size: 0.75rem;
  font-weight: 820;
  letter-spacing: 0.17em;
  text-transform: uppercase;
}

.recovery-page h1 {
  margin: 0.7rem 0 0;
  font-family: var(--public-display-font);
  font-size: clamp(2.3rem, 5vw, 4rem);
  font-weight: 630;
  letter-spacing: -0.04em;
}

.recovery-page__content > p:nth-child(3) {
  margin: 1rem 0 0;
  color: var(--public-muted);
  line-height: 1.8;
}

.recovery-page ol {
  display: grid;
  margin: 2rem 0 0;
  padding: 0;
  gap: 1rem;
  list-style: none;
}

.recovery-page li {
  display: grid;
  grid-template-columns: 2.4rem 1fr;
  gap: 0.8rem;
}

.recovery-page li > span {
  color: var(--public-vermilion);
  font-family: var(--public-display-font);
  font-size: 0.78rem;
}

.recovery-page h2,
.recovery-page li p {
  margin: 0;
}

.recovery-page h2 {
  font-family: var(--public-display-font);
  font-size: 1.05rem;
}

.recovery-page li p {
  margin-top: 0.35rem;
  color: var(--public-muted);
  font-size: 0.83rem;
  line-height: 1.65;
}

.recovery-page__warning {
  margin-top: 1.7rem;
  padding: 1rem;
  border-left: 3px solid var(--public-gold);
  background: color-mix(in srgb, var(--public-gold) 8%, transparent);
}

.recovery-page__warning p {
  margin: 0.35rem 0 0;
  color: var(--public-muted);
  font-size: 0.8rem;
  line-height: 1.65;
}

.recovery-page__actions {
  display: flex;
  margin-top: 1.6rem;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.recovery-page__actions a {
  display: inline-flex;
  min-height: 2.85rem;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.7rem 1rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 760;
  text-decoration: none;
}

.recovery-page__actions a:first-child {
  color: #fff;
  background: var(--public-ink);
}

.recovery-page__actions a:last-child {
  border: 1px solid var(--public-line);
  color: var(--public-ink);
}

.recovery-page__address {
  margin: 1rem 0 0 !important;
  color: var(--public-muted);
  font-size: 0.78rem;
  overflow-wrap: anywhere;
}

.recovery-page__address a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  color: var(--public-jade);
}

@media (max-width: 45rem) {
  .recovery-page {
    width: min(100% - 1.25rem, 68rem);
    grid-template-columns: 1fr;
  }

  .recovery-page__art {
    min-height: 13rem;
  }

  .recovery-page__arch {
    width: 45%;
  }

  .recovery-page__art strong {
    bottom: 8%;
    font-size: 4rem;
  }
}
</style>
