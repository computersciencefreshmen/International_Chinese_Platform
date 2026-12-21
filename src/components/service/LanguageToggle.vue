<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { useLocaleStore } from '@/stores'

const localeStore = useLocaleStore()
const { locale } = useI18n()

const currentLocale = computed({
  get: () => locale.value,
  set: (value) => {
    localeStore.setLocale(value)
  }
})

const changeLanguage = (value) => {
  if (currentLocale.value !== value) currentLocale.value = value
  if (typeof document !== 'undefined') {
    document.documentElement.lang = value === 'zh' ? 'zh-CN' : 'en'
  }
}
</script>

<template>
  <div class="language-toggle" role="group" aria-label="Language / 语言">
    <button
      type="button"
      :class="{ 'is-active': currentLocale === 'zh' }"
      :aria-pressed="currentLocale === 'zh'"
      lang="zh-CN"
      @click="changeLanguage('zh')"
    >
      中文
    </button>
    <button
      type="button"
      :class="{ 'is-active': currentLocale === 'en' }"
      :aria-pressed="currentLocale === 'en'"
      lang="en"
      @click="changeLanguage('en')"
    >
      EN
    </button>
  </div>
</template>

<style scoped>
.language-toggle {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 2px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-pill);
  padding: 2px;
  background: var(--color-paper-warm);
  box-shadow: inset 0 1px 2px rgba(15, 38, 43, 0.05);
}

.language-toggle button {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: var(--radius-pill);
  padding: 7px 10px;
  color: var(--color-ink-muted);
  background: transparent;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.language-toggle button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.language-toggle button:hover:not(.is-active) {
  color: var(--color-ink);
  background: rgba(255, 253, 248, 0.55);
}

.language-toggle button:active {
  transform: scale(0.97);
}

.language-toggle button.is-active {
  color: var(--color-surface);
  background: var(--color-ink-soft);
  box-shadow: var(--shadow-xs);
}

@media (max-width: 400px) {
  .language-toggle button {
    min-width: 44px;
    padding-inline: 6px;
  }
}
</style>
