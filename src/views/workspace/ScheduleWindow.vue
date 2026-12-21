<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { scheduleWindows } from './scheduleWindow'

defineProps({ modelValue: { type: String, required: true } })
defineEmits(['update:modelValue'])

const { locale } = useI18n()
const labels = computed(() =>
  locale.value === 'zh'
    ? {
        title: '上课时间',
        all: '全部日期',
        today: '今天',
        week: '未来七天',
        upcoming: '进行中及以后'
      }
    : {
        title: 'Lesson dates',
        all: 'All dates',
        today: 'Today',
        week: 'Next 7 days',
        upcoming: 'Now and upcoming'
      }
)
</script>

<template>
  <label class="date-range">
    <span>{{ labels.title }}</span>
    <select
      :value="modelValue"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option v-for="period in scheduleWindows" :key="period" :value="period">
        {{ labels[period] }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.date-range {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 0 0 1.25rem;
  color: var(--color-ink-muted);
  font-size: 0.85rem;
  font-weight: 600;
}

.date-range select {
  min-height: 44px;
  padding: 0 2.25rem 0 0.85rem;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  color: var(--color-ink);
  background: var(--color-surface);
  font: inherit;
  font-weight: 600;
  box-shadow: var(--shadow-xs);
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.date-range select:hover {
  border-color: var(--color-jade);
  background: var(--color-paper-soft);
}

.date-range select:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}
</style>
