<script setup>
import { useRoute } from 'vue-router'

const props = defineProps({
  items: {
    type: Array,
    required: true
  },
  label: {
    type: String,
    required: true
  },
  orientation: {
    type: String,
    default: 'horizontal',
    validator: (value) => ['horizontal', 'vertical'].includes(value)
  }
})

const emit = defineEmits(['navigate'])
const route = useRoute()

const matchesPath = (item) => {
  const matches = item.matches || item.match || item.path
  const candidates = Array.isArray(matches) ? matches : [matches]

  return candidates.some((candidate) => {
    if (!candidate) return false
    if (item.exact) return route.path === candidate
    return route.path === candidate || route.path.startsWith(`${candidate}/`)
  })
}
</script>

<template>
  <nav
    class="role-navigation"
    :class="`role-navigation--${orientation}`"
    :aria-label="label"
  >
    <RouterLink
      v-for="(item, index) in props.items"
      :key="item.path"
      class="role-navigation__link"
      :class="{ 'is-active': matchesPath(item) }"
      :to="item.path"
      :aria-current="matchesPath(item) ? 'page' : undefined"
      @click="emit('navigate', item)"
    >
      <span class="role-navigation__index tabular-nums" aria-hidden="true">
        {{ String(index + 1).padStart(2, '0') }}
      </span>
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.role-navigation {
  display: flex;
  min-width: 0;
  gap: 4px;
}

.role-navigation--horizontal {
  justify-content: safe center;
  overflow-x: auto;
  scrollbar-width: none;
}

.role-navigation--horizontal::-webkit-scrollbar {
  display: none;
}

.role-navigation__link {
  position: relative;
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 7px;
  border-radius: var(--radius-sm);
  padding: 8px 12px;
  color: var(--color-ink-muted);
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  white-space: nowrap;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.role-navigation__link::after {
  position: absolute;
  right: 12px;
  bottom: 4px;
  left: 12px;
  height: 2px;
  border-radius: var(--radius-pill);
  background: var(--color-cinnabar);
  content: '';
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--transition-base);
}

.role-navigation__link:hover {
  color: var(--color-ink);
  background: rgba(36, 94, 83, 0.08);
}

.role-navigation__link:active {
  transform: translateY(0) scale(0.985);
}

.role-navigation__link:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}

.role-navigation__link.is-active {
  color: var(--color-ink);
  background: rgba(36, 94, 83, 0.09);
  font-weight: 700;
}

.role-navigation__link.is-active::after {
  transform: scaleX(1);
}

.role-navigation__index {
  color: var(--color-ink-subtle);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  transition: color var(--transition-fast);
}

.role-navigation__link.is-active .role-navigation__index {
  color: var(--color-jade);
}

.role-navigation--vertical {
  width: 100%;
  flex-direction: column;
  gap: var(--space-2);
}

.role-navigation--vertical .role-navigation__link {
  width: 100%;
  min-height: 52px;
  justify-content: flex-start;
  border: 1px solid transparent;
  padding-inline: var(--space-4);
}

.role-navigation--vertical .role-navigation__link::after {
  top: 10px;
  right: auto;
  bottom: 10px;
  left: 0;
  width: 3px;
  height: auto;
  transform: scaleY(0);
  transform-origin: top;
}

.role-navigation--vertical .role-navigation__link.is-active {
  border-color: var(--color-line-jade);
  background: var(--color-jade-soft);
}

.role-navigation--vertical .role-navigation__link.is-active::after {
  transform: scaleY(1);
}
</style>
