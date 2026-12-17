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
  border: 1px solid var(--color-line, rgba(16, 42, 47, 0.14));
  border-radius: var(--radius-pill, 999px);
  padding: 2px;
  background: rgba(245, 241, 232, 0.72);
}

.language-toggle button {
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: var(--radius-pill, 999px);
  padding: 7px 9px;
  color: var(--color-muted, #53696b);
  background: transparent;
  font-size: 0.75rem;
  font-weight: 750;
  line-height: 1;
  transition:
    color var(--transition-fast, 160ms ease),
    background var(--transition-fast, 160ms ease),
    box-shadow var(--transition-fast, 160ms ease);
}

.language-toggle button:focus-visible {
  outline: 3px solid var(--color-focus, #1769d2);
  outline-offset: 2px;
}

.language-toggle button:hover {
  color: var(--color-ink, #102a2f);
}

.language-toggle button.is-active {
  color: var(--color-surface, #fffdf7);
  background: var(--color-ink-soft, #173a40);
  box-shadow: 0 3px 9px rgba(16, 42, 47, 0.14);
}

@media (max-width: 400px) {
  .language-toggle button {
    min-width: 44px;
    padding-inline: 6px;
  }
}
</style>
