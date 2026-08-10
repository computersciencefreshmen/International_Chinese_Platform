<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import AppShell from '@/components/app/AppShell.vue'
import PageContainer from '@/components/app/PageContainer.vue'

import HeaderNav from '../components/HeaderNav.vue'

const route = useRoute()
const isFluidPage = computed(() => route.path === '/teacher/liveClass')
</script>

<template>
  <AppShell role="teacher">
    <template #header>
      <HeaderNav />
    </template>

    <PageContainer :fluid="isFluidPage" :padded="!isFluidPage">
      <RouterView />
    </PageContainer>
  </AppShell>
</template>

<style scoped>
.LayoutContainer {
  min-width: 0;
}
</style>
