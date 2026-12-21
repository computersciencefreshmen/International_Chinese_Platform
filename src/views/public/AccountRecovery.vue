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
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.recovery-page__art {
  position: relative;
  min-height: 100%;
  overflow: hidden;
  color: var(--color-surface);
  background: linear-gradient(
    155deg,
    var(--color-ink) 0%,
    var(--color-ink-soft) 65%,
    var(--color-jade-hover) 100%
  );
}

.recovery-page__art::after {
  position: absolute;
  inset: 0;
  opacity: 0.14;
  background-image: repeating-linear-gradient(
    90deg,
    transparent 0 35px,
    rgba(255, 255, 255, 0.18) 36px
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
  background: var(--color-cinnabar);
  box-shadow: 0 0 0 1.2rem rgba(179, 66, 52, 0.18);
}

.recovery-page__arch {
  position: absolute;
  bottom: -3rem;
  left: 8%;
  z-index: 1;
  width: 75%;
  height: 70%;
  border: 2px solid rgba(255, 253, 248, 0.4);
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
  fill: var(--color-gold);
}

.recovery-page__keyhole path {
  fill: var(--color-surface);
}

.recovery-page__content {
  min-width: 0;
  padding: clamp(2rem, 5vw, 4.5rem);
}

.recovery-page__content > p:first-child {
  margin: 0;
  color: var(--color-cinnabar);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.recovery-page h1 {
  margin: 0.7rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 4.8vw, 3.8rem);
  font-weight: 600;
  letter-spacing: -0.035em;
  line-height: 1.08;
}

.recovery-page__content > p:nth-child(3) {
  margin: 1rem 0 0;
  color: var(--color-ink-muted);
  line-height: 1.75;
}

.recovery-page ol {
  display: grid;
  margin: 2rem 0 0;
  padding: 0;
  gap: 1.15rem;
  list-style: none;
}

.recovery-page li {
  display: grid;
  grid-template-columns: 2.4rem 1fr;
  gap: 0.85rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-line);
}

.recovery-page li:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.recovery-page li > span {
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
}

.recovery-page h2,
.recovery-page li p {
  margin: 0;
}

.recovery-page h2 {
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
}

.recovery-page li p {
  margin-top: 0.35rem;
  color: var(--color-ink-muted);
  font-size: 0.86rem;
  line-height: 1.65;
}

.recovery-page__warning {
  margin-top: 1.7rem;
  padding: 1rem 1.15rem;
  border: 1px solid rgba(184, 137, 54, 0.3);
  border-left: 3px solid var(--color-gold);
  border-radius: var(--radius-md);
  color: var(--color-ink);
  background: var(--color-gold-soft);
}

.recovery-page__warning strong {
  color: var(--color-gold-ink);
}

.recovery-page__warning p {
  margin: 0.35rem 0 0;
  color: var(--color-ink-soft);
  font-size: 0.84rem;
  line-height: 1.65;
}

.recovery-page__actions {
  display: flex;
  margin-top: 1.75rem;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.recovery-page__actions a {
  display: inline-flex;
  min-height: 2.85rem;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.65rem 1.25rem;
  border-radius: var(--radius-pill);
  font-size: 0.84rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.recovery-page__actions a:hover {
  transform: translateY(-1px);
}

.recovery-page__actions a:active {
  transform: translateY(0) scale(0.985);
}

.recovery-page__actions a:first-child {
  color: var(--color-surface);
  background: var(--color-jade);
  box-shadow: 0 2px 8px rgba(36, 94, 83, 0.22);
}

.recovery-page__actions a:first-child:hover {
  background: var(--color-jade-hover);
}

.recovery-page__actions a:last-child {
  border: 1px solid var(--color-line-strong);
  color: var(--color-ink);
  background: var(--color-surface);
}

.recovery-page__actions a:last-child:hover {
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
  background: var(--color-jade-soft);
}

.recovery-page__address {
  margin: 1rem 0 0 !important;
  color: var(--color-ink-muted);
  font-size: 0.82rem;
  overflow-wrap: anywhere;
}

.recovery-page__address a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  color: var(--color-jade);
  font-weight: 600;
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
}
</style>
