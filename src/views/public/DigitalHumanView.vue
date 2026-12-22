<script setup>
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import DigitalHumanStudio from '@/components/digitalHuman/DigitalHumanStudio.vue'

const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()

const initialScenarioId = computed(() =>
  typeof route.query.scenario === 'string' && route.query.scenario.trim()
    ? route.query.scenario.trim()
    : 'daily-cafe'
)

const initialTeacherId = computed(() =>
  typeof route.query.teacher === 'string' ? route.query.teacher.trim() : ''
)

const initialCourseId = computed(() =>
  typeof route.query.course === 'string' ? route.query.course.trim() : ''
)

watchEffect(() => {
  if (typeof document === 'undefined') return
  const title =
    locale.value === 'zh'
      ? '数字人中文沉浸演练 · ' + t('public.brand.name')
      : 'Digital Human Studio · ' + t('public.brand.name')
  document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : 'en'
  document.title = title
})

function handleSelectTeacher(teacher) {
  if (!teacher?.id) return
  router.push(`/teachers/${teacher.id}`)
}

function handleSelectCourse(course) {
  if (!course?.id) return
  router.push(`/courses/${course.id}`)
}
</script>

<template>
  <div class="digital-human-view">
    <DigitalHumanStudio
      :initial-scenario-id="initialScenarioId"
      :initial-teacher-id="initialTeacherId"
      :initial-course-id="initialCourseId"
      @select-teacher="handleSelectTeacher"
      @select-course="handleSelectCourse"
    />
  </div>
</template>

<style scoped>
.digital-human-view {
  min-width: 0;
  padding-bottom: 2rem;
}
</style>
