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

const mouthShape = computed(() => {
  switch (effectiveViseme.value) {
    case 'a':
      return {
        mode: 'open',
        cx: 160,
        cy: 160,
        rx: 9.5,
        ry: 8.5,
        teeth: true,
        tongue: true
      }
    case 'o':
      return {
        mode: 'open',
        cx: 160,
        cy: 160.5,
        rx: 6.8,
        ry: 7.4,
        teeth: false,
        tongue: true
      }
    case 'e':
      return {
        mode: 'open',
        cx: 160,
        cy: 159.5,
        rx: 9.2,
        ry: 4.8,
        teeth: true,
        tongue: false
      }
    case 'i':
      return {
        mode: 'open',
        cx: 160,
        cy: 159,
        rx: 11.2,
        ry: 3.8,
        teeth: true,
        tongue: false
      }
    case 'u':
      return {
        mode: 'open',
        cx: 160,
        cy: 160.5,
        rx: 4.4,
        ry: 4.8,
        teeth: false,
        tongue: false
      }
    case 'closed':
      return {
        mode: 'closed',
        d: 'M 148 159.5 Q 160 161.2 172 159.5'
      }
    case 'rest':
    default:
      return activeState.value === 'encouraging'
        ? {
            mode: 'smile',
            d: 'M 146 157 Q 160 167 174 157'
          }
        : {
            mode: 'smile',
            d: 'M 148 158.5 Q 160 164.5 172 158.5'
          }
  }
})

const browTransform = computed(() => {
  switch (activeState.value) {
    case 'listening':
      return 'translate(0, -2.5)'
    case 'thinking':
      return 'translate(0, -1.5) rotate(-2 160 118)'
    case 'encouraging':
      return 'translate(0, -2)'
    default:
      return 'translate(0, 0)'
  }
})

const headTransform = computed(() => {
  switch (activeState.value) {
    case 'listening':
      return 'rotate(2.2 160 190)'
    case 'thinking':
      return 'rotate(-2.4 160 190)'
    case 'encouraging':
      return 'translate(0, -1.5)'
    default:
      return 'translate(0, 0)'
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

      <svg
        class="dh-avatar__svg"
        viewBox="0 0 320 320"
        role="img"
        :aria-label="`${personaName} — ${personaSubtitle} (${stateLabel})`"
      >
        <defs>
          <radialGradient id="dh-stage-glow" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stop-color="#fffdf8" stop-opacity="0.96" />
            <stop offset="68%" stop-color="#ede7da" stop-opacity="0.92" />
            <stop offset="100%" stop-color="#dce7e2" stop-opacity="0.96" />
          </radialGradient>
          <linearGradient id="dh-jade-coat" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2c6f63" />
            <stop offset="55%" stop-color="#245e53" />
            <stop offset="100%" stop-color="#174139" />
          </linearGradient>
          <linearGradient id="dh-gold-trim" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#e3be75" />
            <stop offset="50%" stop-color="#b88936" />
            <stop offset="100%" stop-color="#e3be75" />
          </linearGradient>
          <linearGradient id="dh-hair-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#25353a" />
            <stop offset="100%" stop-color="#0f2025" />
          </linearGradient>
          <linearGradient id="dh-skin-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fbe4d3" />
            <stop offset="100%" stop-color="#f2cbb4" />
          </linearGradient>
          <clipPath id="dh-portrait-clip">
            <circle cx="160" cy="160" r="144" />
          </clipPath>
        </defs>

        <!-- Outer editorial frame -->
        <circle
          cx="160"
          cy="160"
          r="150"
          fill="none"
          stroke="url(#dh-gold-trim)"
          stroke-width="2"
          opacity="0.65"
        />

        <g clip-path="url(#dh-portrait-clip)">
          <!-- Studio parchment & lattice backdrop -->
          <circle cx="160" cy="160" r="144" fill="url(#dh-stage-glow)" />

          <!-- Architectural lattice pattern (窗棂) -->
          <g stroke="#245e53" stroke-width="1" opacity="0.11" fill="none">
            <rect x="44" y="34" width="232" height="232" rx="18" />
            <rect x="58" y="48" width="204" height="204" rx="12" />
            <line x1="160" y1="34" x2="160" y2="266" />
            <line x1="44" y1="120" x2="276" y2="120" />
            <circle cx="160" cy="120" r="78" />
          </g>

          <!-- Subtle cinnabar seal stamp in background -->
          <g transform="translate(230 68)" opacity="0.82">
            <rect x="0" y="0" width="22" height="22" rx="4" fill="#b34234" />
            <text
              x="11"
              y="15.5"
              text-anchor="middle"
              fill="#fffdf8"
              font-size="12"
              font-weight="700"
              font-family="serif"
            >
              雅
            </text>
          </g>

          <!-- Breathing body & mandarin collar attire -->
          <g class="dh-avatar__torso">
            <!-- Back hair drape -->
            <path
              d="M 106 118 C 98 164, 102 206, 118 228 L 202 228 C 218 206, 222 164, 214 118 Z"
              fill="url(#dh-hair-grad)"
            />

            <!-- Shoulders & jade scholar jacket -->
            <path
              d="M 58 312 C 64 244, 96 218, 134 212 L 186 212 C 224 218, 256 244, 262 312 Z"
              fill="url(#dh-jade-coat)"
            />

            <!-- Soft ivory inner lapel & mandarin collar -->
            <path
              d="M 134 212 L 160 236 L 186 212 L 180 202 L 140 202 Z"
              fill="#fffdf8"
              opacity="0.92"
            />
            <path
              d="M 134 212 L 160 236 L 186 212"
              fill="none"
              stroke="url(#dh-gold-trim)"
              stroke-width="2.5"
              stroke-linecap="round"
            />
            <!-- Diagonal traditional frog-button line -->
            <path
              d="M 160 236 L 160 308"
              stroke="url(#dh-gold-trim)"
              stroke-width="1.6"
              opacity="0.7"
            />
            <circle cx="160" cy="248" r="2.6" fill="#e3be75" />
            <circle cx="160" cy="268" r="2.6" fill="#e3be75" />

            <!-- Neck -->
            <rect
              x="145"
              y="176"
              width="30"
              height="36"
              rx="13"
              fill="#efc5ac"
            />
            <path
              d="M 145 186 Q 160 197 175 186 L 175 178 L 145 178 Z"
              fill="#dfb096"
              opacity="0.55"
            />
          </g>

          <!-- Head & facial expressions -->
          <g class="dh-avatar__head" :transform="headTransform">
            <!-- Ears -->
            <ellipse cx="111" cy="136" rx="7.5" ry="12" fill="#efc5ac" />
            <ellipse cx="209" cy="136" rx="7.5" ry="12" fill="#efc5ac" />
            <circle cx="111" cy="145" r="2.8" fill="#8fd0be" />
            <circle cx="209" cy="145" r="2.8" fill="#8fd0be" />

            <!-- Hair crown / bun -->
            <circle cx="160" cy="68" r="26" fill="url(#dh-hair-grad)" />
            <!-- Jade hairpin -->
            <line
              x1="126"
              y1="62"
              x2="196"
              y2="52"
              stroke="#52a492"
              stroke-width="3.2"
              stroke-linecap="round"
            />
            <circle cx="196" cy="52" r="4.2" fill="#e3be75" />

            <!-- Face contour -->
            <path
              d="M 114 120 C 114 84, 206 84, 206 120 C 206 158, 186 184, 160 185 C 134 184, 114 158, 114 120 Z"
              fill="url(#dh-skin-grad)"
            />

            <!-- Side-swept bangs -->
            <path
              d="M 112 126 C 110 86, 146 72, 166 76 C 194 78, 210 96, 208 128 C 202 106, 188 97, 170 96 C 154 95, 134 106, 112 126 Z"
              fill="url(#dh-hair-grad)"
            />
            <path
              d="M 114 122 C 122 104, 142 96, 158 96"
              fill="none"
              stroke="#3b535b"
              stroke-width="1.5"
              stroke-linecap="round"
              opacity="0.55"
            />

            <!-- Soft cheek blush -->
            <ellipse
              cx="132"
              cy="145"
              rx="10"
              ry="5.5"
              fill="#e48f7e"
              :opacity="activeState === 'encouraging' ? 0.36 : 0.22"
            />
            <ellipse
              cx="188"
              cy="145"
              rx="10"
              ry="5.5"
              fill="#e48f7e"
              :opacity="activeState === 'encouraging' ? 0.36 : 0.22"
            />

            <!-- Eyebrows -->
            <g :transform="browTransform" class="dh-avatar__brows">
              <path
                d="M 129 116 Q 139 111 149 115"
                fill="none"
                stroke="#1c2a2f"
                stroke-width="2.6"
                stroke-linecap="round"
              />
              <path
                d="M 171 115 Q 181 111 191 116"
                fill="none"
                stroke="#1c2a2f"
                stroke-width="2.6"
                stroke-linecap="round"
              />
            </g>

            <!-- Eyes with natural blink group -->
            <g class="dh-avatar__eyes">
              <template v-if="activeState === 'encouraging'">
                <!-- Happy crescent eyes -->
                <path
                  d="M 130 130 Q 139 122 148 130"
                  fill="none"
                  stroke="#0f262b"
                  stroke-width="3"
                  stroke-linecap="round"
                />
                <path
                  d="M 172 130 Q 181 122 190 130"
                  fill="none"
                  stroke="#0f262b"
                  stroke-width="3"
                  stroke-linecap="round"
                />
              </template>
              <template v-else>
                <!-- Left eye -->
                <ellipse cx="139" cy="129" rx="8.2" ry="6.2" fill="#ffffff" />
                <circle cx="139.5" cy="129.2" r="4.8" fill="#142d33" />
                <circle cx="141.2" cy="127.4" r="1.7" fill="#ffffff" />
                <path
                  d="M 130.5 127.5 Q 139 121.5 147.5 127.5"
                  fill="none"
                  stroke="#142d33"
                  stroke-width="2"
                  stroke-linecap="round"
                />

                <!-- Right eye -->
                <ellipse cx="181" cy="129" rx="8.2" ry="6.2" fill="#ffffff" />
                <circle cx="180.5" cy="129.2" r="4.8" fill="#142d33" />
                <circle cx="182.2" cy="127.4" r="1.7" fill="#ffffff" />
                <path
                  d="M 172.5 127.5 Q 181 121.5 189.5 127.5"
                  fill="none"
                  stroke="#142d33"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </template>
            </g>

            <!-- Delicate nose -->
            <path
              d="M 159 135 Q 156 144 161 146"
              fill="none"
              stroke="#d49e84"
              stroke-width="1.8"
              stroke-linecap="round"
            />

            <!-- Articulated Mouth / Lip-Sync Viseme Engine -->
            <g class="dh-avatar__mouth" :data-viseme="effectiveViseme">
              <template v-if="mouthShape.mode === 'open'">
                <ellipse
                  :cx="mouthShape.cx"
                  :cy="mouthShape.cy"
                  :rx="mouthShape.rx"
                  :ry="mouthShape.ry"
                  fill="#782728"
                  stroke="#b34234"
                  stroke-width="1.5"
                />
                <ellipse
                  v-if="mouthShape.tongue"
                  :cx="mouthShape.cx"
                  :cy="mouthShape.cy + mouthShape.ry * 0.48"
                  :rx="mouthShape.rx * 0.56"
                  :ry="mouthShape.ry * 0.34"
                  fill="#d46b65"
                />
                <rect
                  v-if="mouthShape.teeth"
                  :x="mouthShape.cx - mouthShape.rx * 0.55"
                  :y="mouthShape.cy - mouthShape.ry * 0.78"
                  :width="mouthShape.rx * 1.1"
                  height="2.6"
                  rx="1.2"
                  fill="#fffdf8"
                />
              </template>
              <path
                v-else
                :d="mouthShape.d"
                fill="none"
                stroke="#a53d35"
                stroke-width="2.5"
                stroke-linecap="round"
              />
            </g>
          </g>

          <!-- State posture / gesture indicator -->
          <g
            v-if="isSpeakingState"
            class="dh-avatar__gesture"
            transform="translate(232 238)"
          >
            <circle
              cx="0"
              cy="0"
              r="14"
              fill="#fffdf8"
              stroke="#b88936"
              stroke-width="1.6"
            />
            <path
              d="M -5 -3 L -5 3 M 0 -6 L 0 6 M 5 -4 L 5 4"
              stroke="#245e53"
              stroke-width="2.2"
              stroke-linecap="round"
            />
          </g>

          <g
            v-else-if="activeState === 'listening'"
            class="dh-avatar__gesture"
            transform="translate(232 238)"
          >
            <circle
              cx="0"
              cy="0"
              r="14"
              fill="#fffdf8"
              stroke="#245e53"
              stroke-width="1.6"
            />
            <path
              d="M -3 -5 A 4 4 0 0 1 4 -1 C 4 3, 0 3, 0 6"
              fill="none"
              stroke="#b34234"
              stroke-width="2"
              stroke-linecap="round"
            />
          </g>

          <g
            v-else-if="activeState === 'thinking'"
            class="dh-avatar__gesture"
            transform="translate(232 238)"
          >
            <circle
              cx="0"
              cy="0"
              r="14"
              fill="#fffdf8"
              stroke="#b88936"
              stroke-width="1.6"
            />
            <circle cx="-5" cy="0" r="1.8" fill="#245e53" />
            <circle cx="0" cy="0" r="1.8" fill="#245e53" />
            <circle cx="5" cy="0" r="1.8" fill="#245e53" />
          </g>

          <g
            v-else-if="activeState === 'encouraging'"
            class="dh-avatar__gesture"
            transform="translate(232 238)"
          >
            <circle
              cx="0"
              cy="0"
              r="14"
              fill="#fffdf8"
              stroke="#b88936"
              stroke-width="1.6"
            />
            <path
              d="M 0 -6 L 1.8 -1.8 L 6 0 L 1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z"
              fill="#b88936"
            />
          </g>
        </g>
      </svg>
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
  border: 2px solid color-mix(in srgb, var(--color-jade) 22%, transparent);
  pointer-events: none;
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.dh-avatar--speaking .dh-avatar__halo {
  border-color: transparent;
  background: conic-gradient(
    from 0deg,
    rgba(184, 137, 54, 0.9),
    rgba(36, 94, 83, 0.28),
    rgba(184, 137, 54, 0.9)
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
  box-shadow: 0 0 24px rgba(184, 137, 54, 0.28);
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

.dh-avatar__svg {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  box-shadow: var(--shadow-md);
}

.dh-avatar__torso {
  transform-origin: 160px 260px;
  animation: dh-breath 4.4s ease-in-out infinite;
}

.dh-avatar__eyes {
  transform-origin: 160px 129px;
  animation: dh-blink 4.3s ease-in-out infinite;
}

.dh-avatar__head,
.dh-avatar__brows {
  transition: transform 220ms ease;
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
    transform: translateY(0) scaleY(1);
  }
  50% {
    transform: translateY(-1.2px) scaleY(1.008);
  }
}

@keyframes dh-blink {
  0%,
  44%,
  48%,
  100% {
    transform: scaleY(1);
  }
  46% {
    transform: scaleY(0.08);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dh-avatar__halo,
  .dh-avatar__waveform span,
  .dh-avatar__torso,
  .dh-avatar__eyes {
    animation: none !important;
  }

  .dh-avatar__halo,
  .dh-avatar__head,
  .dh-avatar__brows {
    transition: none !important;
  }
}
</style>
