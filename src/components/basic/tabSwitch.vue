<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import CustomModal from '@/components/basic/CustomModal.vue'
import { useStudentStore, useUserStore } from '@/stores'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const studentStore = useStudentStore()
const userStore = useUserStore()

const props = defineProps({
  tabList: {
    type: Array,
    default: () => []
  },
  activeTabIndex: {
    type: Number,
    default: 0
  }
})

const isTabActive = ref(props.activeTabIndex)
const bgRef = ref(null)
const tabRef = ref([])
const showModal = ref(false)

const placeHighlight = (height, width, top, left) => {
  if (!bgRef.value) return
  bgRef.value.style.height = `${height}px`
  bgRef.value.style.width = `${width}px`
  bgRef.value.style.top = `${top}px`
  bgRef.value.style.left = `${left}px`
}

const resolveElement = (index) => {
  const entry = tabRef.value?.[index]
  if (!entry) return null
  return entry.$el instanceof HTMLElement ? entry.$el : entry
}

const syncIndicatorToActive = () => {
  const activeElement = resolveElement(isTabActive.value)
  if (!activeElement || !bgRef.value) return
  const { height, width } = activeElement.getBoundingClientRect()
  placeHighlight(
    height,
    width,
    activeElement.offsetTop,
    activeElement.offsetLeft
  )
}

const handleMouseEnter = (event) => {
  const element = event.currentTarget
  if (!(element instanceof HTMLElement)) return
  const { height, width } = element.getBoundingClientRect()
  placeHighlight(height, width, element.offsetTop, element.offsetLeft)
}

const handleMouseLeave = () => {
  syncIndicatorToActive()
}

const syncActiveFromRoute = () => {
  if (!Array.isArray(props.tabList) || props.tabList.length === 0) {
    isTabActive.value = 0
    return
  }

  const matchedIndex = props.tabList.findIndex(
    (item) => route.path === item.path || route.path.startsWith(`${item.path}/`)
  )
  const resolvedIndex =
    matchedIndex >= 0
      ? matchedIndex
      : Math.min(
          Math.max(Number(props.activeTabIndex || 0), 0),
          props.tabList.length - 1
        )

  isTabActive.value = resolvedIndex
  studentStore.isTabActive = resolvedIndex
  nextTick(syncIndicatorToActive)
}

watch(() => route.path, syncActiveFromRoute, { immediate: true })
watch(
  () => props.activeTabIndex,
  () => {
    syncActiveFromRoute()
  }
)
watch(
  () => props.tabList,
  () => {
    nextTick(syncIndicatorToActive)
  },
  { deep: true }
)

const handleExit = async () => {
  try {
    await userStore.logout()
  } catch {
    // 即使服务端暂时不可达，也必须清除本地资料并回到登录页。
  } finally {
    studentStore.clearUserInfo()
    showModal.value = false
    await router.replace('/login')
  }
}

onMounted(() => {
  nextTick(syncIndicatorToActive)
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', syncIndicatorToActive)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', syncIndicatorToActive)
  }
})
</script>

<template>
  <nav class="center-nav" :aria-label="t('studentCenter.navigationLabel')">
    <div ref="bgRef" class="center-nav__indicator" aria-hidden="true"></div>
    <RouterLink
      v-for="(item, index) in props.tabList"
      :key="item.id"
      ref="tabRef"
      :to="item.path"
      class="center-nav__item"
      :class="{ 'is-active': isTabActive === index }"
      :aria-current="isTabActive === index ? 'page' : undefined"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
      @click="isTabActive = index"
    >
      <span>{{ item.name }}</span>
    </RouterLink>
    <button
      type="button"
      class="center-nav__item center-nav__logout"
      @click="showModal = true"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
    >
      <span>{{ t('studentCenter.logout') }}</span>
    </button>
  </nav>

  <CustomModal
    :is-visible="showModal"
    :cancel-text="t('modal.cancel')"
    :confirm-text="t('studentCenter.logoutConfirmButton')"
    @close="showModal = false"
    @confirm="handleExit"
  >
    <template #title>{{ t('studentCenter.logoutTitle') }}</template>
    <template #content>{{ t('studentCenter.logoutConfirm') }}</template>
  </CustomModal>
</template>

<style scoped>
.center-nav {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  padding: 6px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.center-nav__indicator {
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 0;
  border-left: 3px solid var(--color-jade);
  border-radius: var(--radius-sm);
  background: var(--color-jade-soft);
  pointer-events: none;
  transition:
    top var(--transition-base),
    left var(--transition-base),
    width var(--transition-base),
    height var(--transition-base);
}

.center-nav__item {
  position: relative;
  z-index: 1;
  display: flex;
  min-height: 44px;
  align-items: center;
  justify-content: flex-start;
  border: 0;
  border-radius: var(--radius-sm);
  padding: 10px 14px;
  color: var(--color-ink-muted);
  background: transparent;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition:
    color var(--transition-fast),
    transform var(--transition-fast);
}

.center-nav__item:hover {
  color: var(--color-ink);
}

.center-nav__item:active {
  transform: scale(0.985);
}

.center-nav__item.is-active {
  color: var(--color-jade-hover);
  font-weight: 700;
}

.center-nav__logout {
  margin-top: 4px;
  border-top: 1px solid var(--color-line);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  padding-top: 12px;
  color: var(--color-cinnabar);
}

.center-nav__logout:hover {
  color: var(--color-cinnabar-hover);
}

.center-nav__item:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: -2px;
}

@media (max-width: 760px) {
  .center-nav {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .center-nav__item {
    flex: 1 1 auto;
    min-width: 110px;
    justify-content: center;
  }

  .center-nav__logout {
    margin-top: 0;
    border-top: 0;
    border-radius: var(--radius-sm);
    padding-top: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .center-nav__indicator {
    transition: none;
  }
}
</style>
