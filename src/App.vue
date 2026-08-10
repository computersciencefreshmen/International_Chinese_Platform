<script setup>
import { onErrorCaptured, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocaleStore } from '@/stores'

const localeStore = useLocaleStore()
const { t } = useI18n()
const hasRenderError = ref(false)

localeStore.initialize()

onErrorCaptured((error, instance, info) => {
  console.error('Application render error', { error, instance, info })
  hasRenderError.value = true
  return false
})

function reloadApplication() {
  window.location.reload()
}
</script>

<template>
  <a v-if="hasRenderError" class="skip-link" href="#main-content">
    {{ t('a11y.skipToContent') }}
  </a>

  <main v-if="hasRenderError" id="main-content" class="fatal-state">
    <p class="fatal-state__mark" aria-hidden="true">文</p>
    <p class="fatal-state__eyebrow">{{ t('system.errorBoundary.eyebrow') }}</p>
    <h1>{{ t('system.errorBoundary.title') }}</h1>
    <p>{{ t('system.errorBoundary.description') }}</p>
    <button type="button" @click="reloadApplication">
      {{ t('system.errorBoundary.reload') }}
    </button>
  </main>

  <router-view v-else />
</template>

<style scoped>
.skip-link {
  position: fixed;
  z-index: 10000;
  top: 8px;
  left: 8px;
  padding: 10px 14px;
  color: #fffdf7;
  background: #102a2f;
  transform: translateY(-160%);
}

.skip-link:focus {
  transform: translateY(0);
}

.fatal-state {
  display: grid;
  min-height: 100dvh;
  padding: 32px;
  place-content: center;
  text-align: center;
  color: #102a2f;
  background: #f5f1e8;
}

.fatal-state__mark {
  display: grid;
  width: 64px;
  height: 64px;
  margin: 0 auto 24px;
  border: 1px solid #b64738;
  place-items: center;
  color: #b64738;
  font-family: serif;
  font-size: 30px;
}

.fatal-state__eyebrow {
  color: #b64738;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.18em;
}

.fatal-state h1 {
  margin: 6px 0 12px;
  font-family: serif;
  font-size: clamp(30px, 6vw, 48px);
}

.fatal-state > p:not([class]) {
  max-width: 560px;
  color: #62757a;
  line-height: 1.75;
}

.fatal-state button {
  min-height: 44px;
  margin: 20px auto 0;
  border: 0;
  border-radius: 10px;
  padding: 0 22px;
  color: #fffdf7;
  background: #102a2f;
}
</style>
