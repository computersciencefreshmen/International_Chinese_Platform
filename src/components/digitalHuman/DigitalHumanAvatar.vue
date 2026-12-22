<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  state: {
    type: String,
    default: 'ready',
    validator: (value) =>
      ['ready', 'listening', 'thinking', 'speaking', 'encouraging'].includes(
        value
      )
  },
  viseme: {
    type: String,
    default: 'rest',
    validator: (value) =>
      ['rest', 'a', 'o', 'e', 'i', 'u', 'closed'].includes(value)
  },
  persona: {
    type: Object,
    default: () => ({})
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md', 'lg'].includes(value)
  },
  speaking: {
    type: Boolean,
    default: false
  }
})

const { locale } = useI18n()

const activeState = computed(() =>
  props.speaking && props.state === 'ready' ? 'speaking' : props.state
)

const isSpeakingState = computed(
  () => props.speaking || activeState.value === 'speaking'
)

const effectiveViseme = computed(() => {
  if (!isSpeakingState.value && props.viseme === 'rest') return 'rest'
  return props.viseme || 'rest'
})

const personaAvatarSrc = computed(
  () => props.persona?.avatarUrl || '/catalog/digital-human/xiaoya-studio.webp'
)

const personaName = computed(() => {
  if (locale.value === 'zh') {
    return props.persona?.nameZh || props.persona?.name || '小雅老师'
  }
  return props.persona?.nameEn || props.persona?.name || 'Teacher Xiaoya'
})

const personaSubtitle = computed(() => {
  if (locale.value === 'zh') {
    return props.persona?.titleZh || props.persona?.roleZh || '国际中文数字导师'
  }
  return (
    props.persona?.titleEn || props.persona?.roleEn || 'AI Chinese Studio Tutor'
  )
})

const stateLabel = computed(() => {
  const labels = {
    zh: {
      ready: '准备就绪',
      listening: '正在聆听',
      thinking: '思考反馈中',
      speaking: '正在讲解',
      encouraging: '为你点赞'
    },
    en: {
      ready: 'Ready',
      listening: 'Listening',
      thinking: 'Thinking',
      speaking: 'Speaking',
      encouraging: 'Encouraging'
    }
  }
  const dict = locale.value === 'zh' ? labels.zh : labels.en
  return dict[activeState.value] || dict.ready
})

const visemeLabel = computed(() => {
  const v = effectiveViseme.value
  if (['a', 'o', 'e', 'i', 'u'].includes(v)) return v.toUpperCase()
  return ''
})

const mouthShape = computed(() => {
  switch (effectiveViseme.value) {
    case 'a':
      return {
        mode: 'open',
        cx: 24,
        cy: 18,
        rx: 7.2,
        ry: 6.4,
        teeth: true,
        tongue: true
      }
    case 'o':
      return {
        mode: 'open',
        cx: 24,
        cy: 18,
        rx: 5.2,
        ry: 5.8,
        teeth: false,
        tongue: true
      }
    case 'e':
      return {
        mode: 'open',
        cx: 24,
        cy: 18,
        rx: 7,
        ry: 3.8,
        teeth: true,
        tongue: false
      }
    case 'i':
      return {
        mode: 'open',
        cx: 24,
        cy: 18,
        rx: 8.4,
        ry: 3.1,
        teeth: true,
        tongue: false
      }
    case 'u':
      return {
        mode: 'open',
        cx: 24,
        cy: 18,
        rx: 3.4,
        ry: 3.9,
        teeth: false,
        tongue: false
      }
    case 'closed':
      return {
        mode: 'closed',
        d: 'M 14 18 Q 24 19.8 34 18'
      }
    case 'rest':
    default:
      return activeState.value === 'encouraging'
        ? {
            mode: 'smile',
            d: 'M 13 15.5 Q 24 23.5 35 15.5'
          }
        : {
            mode: 'smile',
            d: 'M 14 16.5 Q 24 22 34 16.5'
          }
  }
})
</script>

<template>
  <figure
    class="dh-avatar"
    :class="[`dh-avatar--${size}`, `dh-avatar--${activeState}`]"
    :data-state="activeState"
    :data-viseme="effectiveViseme"
    :aria-label="`${personaName} · ${stateLabel}`"
  >
    <div class="dh-avatar__stage">
      <div class="dh-avatar__halo" aria-hidden="true"></div>
      <div
        v-if="isSpeakingState || activeState === 'listening'"
        class="dh-avatar__waveform"
        aria-hidden="true"
      >
        <span></span><span></span><span></span>
      </div>

      <div class="dh-avatar__frame">
        <img
          class="dh-avatar__photo"
          :src="personaAvatarSrc"
          :alt="`${personaName} — ${personaSubtitle} (${stateLabel})`"
          width="320"
          height="320"
          decoding="async"
        />
        <span class="dh-avatar__sheen" aria-hidden="true"></span>
      </div>

      <div
        v-if="size !== 'sm'"
        class="dh-avatar__viseme-badge"
        :class="{ 'is-active': isSpeakingState }"
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 36" class="dh-avatar__viseme-svg">
          <g class="dh-avatar__mouth" :data-viseme="effectiveViseme">
            <template v-if="mouthShape.mode === 'open'">
              <ellipse
                :cx="mouthShape.cx"
                :cy="mouthShape.cy"
                :rx="mouthShape.rx"
                :ry="mouthShape.ry"
                fill="#782728"
                stroke="#b34234"
                stroke-width="1.4"
              />
              <ellipse
                v-if="mouthShape.tongue"
                :cx="mouthShape.cx"
                :cy="mouthShape.cy + mouthShape.ry * 0.45"
                :rx="mouthShape.rx * 0.56"
                :ry="mouthShape.ry * 0.34"
                fill="#d46b65"
              />
              <rect
                v-if="mouthShape.teeth"
                :x="mouthShape.cx - mouthShape.rx * 0.55"
                :y="mouthShape.cy - mouthShape.ry * 0.78"
                :width="mouthShape.rx * 1.1"
                height="2.2"
                rx="1"
                fill="#fffdf8"
              />
            </template>
            <path
              v-else
              :d="mouthShape.d"
              fill="none"
              stroke="#a53d35"
              stroke-width="2.4"
              stroke-linecap="round"
            />
          </g>
        </svg>
        <span v-if="visemeLabel" class="dh-avatar__viseme-phoneme">
          {{ visemeLabel }}
        </span>
      </div>
    </div>

    <figcaption v-if="size !== 'sm'" class="dh-avatar__caption">
      <span class="dh-avatar__status-badge" :class="`is-${activeState}`">
        <i aria-hidden="true"></i>
        {{ stateLabel }}
      </span>
      <strong class="dh-avatar__name">{{ personaName }}</strong>
      <small class="dh-avatar__role">{{ personaSubtitle }}</small>
    </figcaption>
  </figure>
</template>

<style scoped>
.dh-avatar {
  margin: 0;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  user-select: none;
}

.dh-avatar__stage {
  position: relative;
  display: grid;
  place-items: center;
  width: 210px;
  height: 210px;
  max-width: 100%;
}

.dh-avatar--sm .dh-avatar__stage {
  width: 116px;
  height: 116px;
}

.dh-avatar--lg .dh-avatar__stage {
  width: 256px;
  height: 256px;
}

.dh-avatar__halo {
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 2px solid
    color-mix(in srgb, var(--color-gold) 45%, var(--color-jade) 20%);
  pointer-events: none;
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.dh-avatar--speaking .dh-avatar__halo {
  border-color: transparent;
  background: conic-gradient(
    from 0deg,
    rgba(184, 137, 54, 0.95),
    rgba(36, 94, 83, 0.35),
    rgba(184, 137, 54, 0.95)
  );
  -webkit-mask: radial-gradient(
    farthest-side,
    transparent calc(100% - 3px),
    #000 calc(100% - 2px)
  );
  mask: radial-gradient(
    farthest-side,
    transparent calc(100% - 3px),
    #000 calc(100% - 2px)
  );
  animation: dh-spin 4s linear infinite;
}

.dh-avatar--listening .dh-avatar__halo {
  border-color: var(--color-cinnabar);
  box-shadow: 0 0 0 8px rgba(179, 66, 52, 0.14);
  animation: dh-pulse 1.5s ease-in-out infinite;
}

.dh-avatar--thinking .dh-avatar__halo {
  border-color: var(--color-gold);
  border-style: dashed;
  animation: dh-spin 7s linear infinite;
}

.dh-avatar--encouraging .dh-avatar__halo {
  border-color: var(--color-gold);
  box-shadow: 0 0 24px rgba(184, 137, 54, 0.3);
}

.dh-avatar__waveform {
  position: absolute;
  inset: -14px;
  border-radius: 50%;
  pointer-events: none;
}

.dh-avatar__waveform span {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1.5px solid rgba(36, 94, 83, 0.25);
  animation: dh-ripple 2.1s ease-out infinite;
}

.dh-avatar__waveform span:nth-child(2) {
  animation-delay: 0.7s;
}

.dh-avatar__waveform span:nth-child(3) {
  animation-delay: 1.4s;
}

.dh-avatar__frame {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 50%;
  border: 3px solid var(--color-surface);
  background: var(--color-paper-warm);
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--color-gold) 45%, transparent),
    var(--shadow-md);
  transition: transform 280ms ease;
}

.dh-avatar--listening .dh-avatar__frame {
  transform: scale(1.02) rotate(0.8deg);
}

.dh-avatar--thinking .dh-avatar__frame {
  transform: rotate(-1deg);
}

.dh-avatar--encouraging .dh-avatar__frame {
  transform: translateY(-2px) scale(1.02);
}

.dh-avatar__photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 18%;
  transform-origin: center 75%;
  animation: dh-breath 4.6s ease-in-out infinite;
}

.dh-avatar--speaking .dh-avatar__photo {
  animation: dh-speak-pulse 1.15s ease-in-out infinite;
}

.dh-avatar__sheen {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(
    circle at 30% 18%,
    rgba(255, 253, 248, 0.16),
    transparent 52%
  );
  pointer-events: none;
}

.dh-avatar__viseme-badge {
  position: absolute;
  right: 4px;
  bottom: 6px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-width: 52px;
  height: 36px;
  padding: 0 0.45rem;
  border-radius: var(--radius-pill);
  border: 1.5px solid
    color-mix(in srgb, var(--color-gold) 55%, var(--color-line));
  background: rgba(255, 253, 248, 0.94);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(8px);
  transition:
    transform 180ms ease,
    border-color 180ms ease,
    box-shadow 180ms ease;
}

.dh-avatar--lg .dh-avatar__viseme-badge {
  right: 8px;
  bottom: 10px;
}

.dh-avatar__viseme-badge.is-active {
  border-color: var(--color-jade);
  box-shadow: 0 6px 18px rgba(36, 94, 83, 0.18);
  transform: scale(1.05);
}

.dh-avatar__viseme-svg {
  width: 34px;
  height: 26px;
  flex: 0 0 auto;
}

.dh-avatar__viseme-phoneme {
  color: var(--color-jade-hover);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1;
}

.dh-avatar__caption {
  display: grid;
  justify-items: center;
  gap: 0.2rem;
  text-align: center;
}

.dh-avatar__status-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.22rem 0.7rem;
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-line-jade);
  background: var(--color-jade-soft);
  color: var(--color-jade-hover);
  font-size: 0.75rem;
  font-weight: 700;
}

.dh-avatar__status-badge i {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: var(--color-jade);
}

.dh-avatar__status-badge.is-speaking,
.dh-avatar__status-badge.is-thinking,
.dh-avatar__status-badge.is-encouraging {
  border-color: rgba(184, 137, 54, 0.45);
  background: var(--color-gold-soft);
  color: var(--color-gold-ink);
}

.dh-avatar__status-badge.is-speaking i,
.dh-avatar__status-badge.is-thinking i,
.dh-avatar__status-badge.is-encouraging i {
  background: var(--color-gold);
}

.dh-avatar__status-badge.is-listening {
  border-color: rgba(179, 66, 52, 0.4);
  background: var(--color-danger-soft);
  color: var(--color-cinnabar-hover);
}

.dh-avatar__status-badge.is-listening i {
  background: var(--color-cinnabar);
}

.dh-avatar__name {
  font-family: var(--font-display);
  font-size: 1.05rem;
  color: var(--color-ink);
}

.dh-avatar__role {
  font-size: 0.78rem;
  color: var(--color-ink-muted);
}

@keyframes dh-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes dh-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 5px rgba(179, 66, 52, 0.16);
  }
  50% {
    box-shadow: 0 0 0 12px rgba(179, 66, 52, 0.05);
  }
}

@keyframes dh-ripple {
  0% {
    transform: scale(0.92);
    opacity: 0.65;
  }
  100% {
    transform: scale(1.16);
    opacity: 0;
  }
}

@keyframes dh-breath {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.018);
  }
}

@keyframes dh-speak-pulse {
  0%,
  100% {
    transform: scale(1.01) translateY(0);
  }
  50% {
    transform: scale(1.032) translateY(-1.5px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dh-avatar__halo,
  .dh-avatar__waveform span,
  .dh-avatar__photo {
    animation: none !important;
  }

  .dh-avatar__halo,
  .dh-avatar__frame,
  .dh-avatar__viseme-badge {
    transition: none !important;
  }
}
</style>
