<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import TabSwitch from '@/components/basic/tabSwitch.vue'
import { useStudentStore } from '@/stores'

const { t } = useI18n()
const studentStore = useStudentStore()

const routerList = computed(() => [
  {
    id: 1,
    name: t('studentCenter.tabs.info'),
    path: '/student/center/info'
  },
  {
    id: 2,
    name: t('studentCenter.tabs.changePassword'),
    path: '/student/center/changePassword'
  },
  {
    id: 3,
    name: t('studentCenter.tabs.message'),
    path: '/student/center/message'
  }
])
</script>

<template>
  <div class="student-center">
    <aside class="student-center__sidebar">
      <TabSwitch
        :tabList="routerList"
        :activeTabIndex="studentStore.isTabActive"
      />
    </aside>
    <section class="student-center__content">
      <Transition name="slide-down" mode="out-in">
        <router-view />
      </Transition>
    </section>
  </div>
</template>

<style scoped>
.student-center {
  display: grid;
  min-width: 0;
  grid-template-columns: 204px minmax(0, 1fr);
  align-items: start;
  gap: 24px;
}

.student-center__sidebar {
  min-width: 0;
  position: sticky;
  top: calc(var(--header-height) + 18px);
}

.student-center__content {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition:
    transform var(--transition-base),
    opacity var(--transition-base);
}

.slide-down-enter-from {
  transform: translateY(-10px);
  opacity: 0;
}

.slide-down-leave-to {
  transform: translateY(10px);
  opacity: 0;
}

@media (max-width: 760px) {
  .student-center {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .student-center__sidebar {
    position: static;
  }

  .student-center__content {
    border-radius: var(--radius-md);
  }
}

@media (prefers-reduced-motion: reduce) {
  .slide-down-enter-active,
  .slide-down-leave-active {
    transition: none;
  }
}
</style>
