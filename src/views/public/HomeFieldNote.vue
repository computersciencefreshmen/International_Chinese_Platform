<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, ArrowRight, Location } from '@element-plus/icons-vue'

import tongli from '@/assets/tongli-canal.webp'

const fieldNoteMessages = {
  zh: {
    captionTitle: '中文实景词卡',
    cropLabel: '裁切',
    previousLabel: '上一张词卡',
    nextLabel: '下一张词卡',
    scenes: {
      tongli: {
        place: '江苏 · 同里',
        alt: '同里沿河民居旁停泊着一排木船。'
      },
      wuzhen: {
        place: '浙江 · 乌镇',
        alt: '乌镇河边店铺的灯光倒映在夜色中的水面上。'
      }
    }
  },
  en: {
    captionTitle: 'Chinese field notes',
    cropLabel: 'crop',
    previousLabel: 'Previous field note',
    nextLabel: 'Next field note',
    scenes: {
      tongli: {
        place: 'Tongli, Jiangsu',
        alt: 'Wooden boats moored beside canal-side houses in Tongli.'
      },
      wuzhen: {
        place: 'Wuzhen, Zhejiang',
        alt: 'Lights from the riverside shops reflect in the water at night in Wuzhen.'
      }
    }
  }
}

const { t: localT } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: fieldNoteMessages
})

const wuzhenImage = ref('')
let wuzhenPromise = null

const ensureWuzhenLoaded = async () => {
  if (wuzhenImage.value) return wuzhenImage.value
  if (!wuzhenPromise) {
    wuzhenPromise = import('@/assets/wuzhen-night.webp')
      .then((mod) => {
        wuzhenImage.value = mod.default
        return wuzhenImage.value
      })
      .catch(() => '')
  }
  return wuzhenPromise
}

const scenes = [
  {
    id: 'tongli',
    image: () => tongli,
    word: '水乡',
    pinyin: 'shuǐxiāng',
    phrase: '我们去水乡走走吧。',
    meaning: 'Let’s take a walk through the water town.',
    author: 'David Stanley',
    source:
      'https://commons.wikimedia.org/wiki/File:Tongli_Canal_Boats_(38958363040).jpg',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/'
  },
  {
    id: 'wuzhen',
    image: () => wuzhenImage.value,
    word: '夜景',
    pinyin: 'yèjǐng',
    phrase: '这里的夜景真美。',
    meaning: 'The view here at night is beautiful.',
    author: 'Nico le terrible',
    source: 'https://commons.wikimedia.org/wiki/File:Wuzhen_by_night_1.jpg',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/'
  }
]
const current = ref(0)
const scene = computed(() => scenes[current.value])
const activeImage = computed(() => scene.value.image())

watch(current, (index) => {
  if (index === 1) {
    ensureWuzhenLoaded()
  }
})

function changeScene(offset) {
  current.value = (current.value + offset + scenes.length) % scenes.length
}
</script>

<template>
  <figure class="field-note">
    <div class="field-note__visual">
      <img
        v-if="activeImage"
        :key="scene.id"
        :src="activeImage"
        :alt="localT(`scenes.${scene.id}.alt`)"
        width="1024"
        height="768"
        :loading="current === 0 ? 'eager' : 'lazy'"
        decoding="async"
        :fetchpriority="current === 0 ? 'high' : undefined"
      />
      <span class="field-note__location"
        ><Location aria-hidden="true" />{{
          localT(`scenes.${scene.id}.place`)
        }}</span
      >
      <div class="field-note__sample" aria-live="polite" aria-atomic="true">
        <span class="field-note__pinyin" lang="zh-Latn">{{
          scene.pinyin
        }}</span>
        <strong lang="zh-CN">{{ scene.word }}</strong>
        <p lang="zh-CN">{{ scene.phrase }}</p>
        <p lang="en">{{ scene.meaning }}</p>
      </div>
    </div>
    <figcaption>
      <div class="field-note__caption">
        <strong>{{ localT('captionTitle') }}</strong>
        <small>
          <a :href="scene.source" target="_blank" rel="noopener noreferrer">{{
            scene.author
          }}</a>
          ·
          <a
            :href="scene.licenseUrl"
            target="_blank"
            rel="noopener noreferrer"
            >{{ scene.license }}</a
          >
          ·
          {{ localT('cropLabel') }}
        </small>
      </div>
      <div class="field-note__controls">
        <button
          type="button"
          :aria-label="localT('previousLabel')"
          @click="changeScene(-1)"
        >
          <ArrowLeft aria-hidden="true" />
        </button>
        <span aria-hidden="true">{{ current + 1 }} / {{ scenes.length }}</span>
        <button
          type="button"
          :aria-label="localT('nextLabel')"
          @click="changeScene(1)"
        >
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </figcaption>
  </figure>
</template>

<style scoped>
.field-note {
  position: relative;
  min-width: 0;
  margin: 0;
  padding: 0.5rem 0.5rem 0;
  border: 1px solid #dad6c8;
  border-radius: 0.3rem;
  background: #fffdf5;
  box-shadow:
    0 1.1rem 2rem -1.5rem #263c2c55,
    0.45rem 0.45rem 0 -0.1rem #e7e4d7;
}
.field-note__visual {
  position: relative;
  height: clamp(21rem, 32vw, 30rem);
  overflow: hidden;
  background: #293b32;
  isolation: isolate;
}
.field-note__visual img,
.field-note__visual::after {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.field-note__visual img {
  object-fit: cover;
}
.field-note__visual::after {
  z-index: 0;
  background: linear-gradient(
    180deg,
    transparent 25%,
    rgba(11, 26, 22, 0.26) 48%,
    rgba(9, 23, 18, 0.94)
  );
  content: '';
}
.field-note__location {
  position: absolute;
  z-index: 1;
  top: 1.15rem;
  left: 1.15rem;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.32rem 0.65rem;
  background: #faf8ed;
  color: #294435;
  font-size: 0.75rem;
  font-weight: 650;
  border-radius: 0.15rem;
}
.field-note__location svg {
  width: 1rem;
}
.field-note__sample {
  position: absolute;
  bottom: 1.6rem;
  inset-inline: clamp(1.2rem, 3vw, 2.25rem);
  z-index: 1;
  color: white;
}
.field-note__pinyin {
  font-family: Georgia, serif;
  font-size: 1.2rem;
  font-style: italic;
  letter-spacing: 0.05em;
}
.field-note__sample strong {
  display: block;
  font-family: var(--public-display-font);
  font-size: clamp(3.3rem, 5vw, 4.65rem);
  font-weight: 500;
  line-height: 1.12;
  letter-spacing: 0.1em;
  margin-bottom: 0.7rem;
}
.field-note__sample p {
  margin: 0;
  line-height: 1.65;
  font-size: 0.92rem;
}
.field-note__sample p[lang='en'] {
  font-size: 0.85rem;
  color: #fff8e5;
}
figcaption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.58rem 0.7rem;
}
.field-note__caption {
  min-width: 0;
}
.field-note__caption strong {
  display: block;
  font-family: var(--public-display-font);
  font-size: 1.15rem;
}
.field-note__caption small {
  font-size: 0.75rem;
  color: var(--color-ink-muted, #435658);
}
.field-note__caption a {
  color: inherit;
  text-underline-offset: 0.12em;
}
.field-note__controls {
  display: flex;
  align-items: center;
  gap: 0.1rem;
}
.field-note__controls span {
  white-space: nowrap;
  color: var(--color-ink-muted, #435658);
  font:
    0.75rem ui-monospace,
    monospace;
}
.field-note__controls button {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  color: #234539;
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color var(--transition-fast, 160ms ease);
}
.field-note__controls button:hover {
  background: #eeeee2;
}
.field-note__controls svg {
  width: 1.05rem;
  height: 1.05rem;
}
@media (max-width: 48rem) {
  .field-note__visual {
    height: auto;
    aspect-ratio: 1.25;
  }
  .field-note__sample {
    bottom: 1.1rem;
  }
}
@media (max-width: 25rem) {
  figcaption {
    padding-inline: 0.2rem;
  }
  .field-note__caption strong {
    font-size: 1rem;
  }
}
</style>
