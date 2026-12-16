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
  grid-template-columns: 180px minmax(0, 1fr);
  align-items: start;
  gap: 20px;
}

.student-center__sidebar {
  min-width: 0;
}

.student-center__content {
  min-width: 0;
  overflow: hidden;
  border-radius: var(--radius-lg, 18px);
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition:
    transform 0.3s ease,
    opacity 0.3s ease;
}

.slide-down-enter-from {
  transform: translateY(-12px);
  opacity: 0;
}

.slide-down-leave-to {
  transform: translateY(12px);
  opacity: 0;
}

@media (max-width: 760px) {
  .student-center {
    grid-template-columns: 1fr;
    gap: 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .slide-down-enter-active,
  .slide-down-leave-active {
    transition: none;
  }
}
</style>
