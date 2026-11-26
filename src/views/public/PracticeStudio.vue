<script setup>
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePublicMeta } from '@/components/public/usePublicMeta'
import { scenarios } from './practice/scenarios'

const { t, locale } = useI18n()
usePublicMeta('practice.title', 'practice.intro')

const storageKey = 'icp-practice-completed-v1'
function readCompleted() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    return scenarios
      .map((item) => item.id)
      .filter((id) => Array.isArray(saved) && saved.includes(id))
  } catch {
    return []
  }
}

const completed = ref(readCompleted())
const active = ref(scenarios[0])
const index = ref(0)
const choice = ref(null)
const finished = ref(false)
const heading = ref(null)
const question = computed(() => active.value.questions[index.value])
const correct = computed(() => choice.value === question.value.answer)

async function focusHeading() {
  await nextTick()
  heading.value?.focus()
}

function start(scenario) {
  active.value = scenario
  index.value = 0
  choice.value = null
  finished.value = false
  focusHeading()
}

function advance() {
  if (!correct.value || finished.value) return
  if (index.value < active.value.questions.length - 1) {
    index.value++
    choice.value = null
  } else {
    finished.value = true
    completed.value = [
      ...new Set([...readCompleted(), ...completed.value, active.value.id])
    ]
    try {
      localStorage.setItem(storageKey, JSON.stringify(completed.value))
    } catch {
      // In private browsing the current page still tracks completed scenarios.
    }
  }
  focusHeading()
}
</script>

<template>
  <div class="studio">
    <header class="studio-head">
      <div>
        <h1>{{ t('practice.title') }}</h1>
        <p>{{ t('practice.intro') }}</p>
      </div>
      <p class="tally">
        {{
          t('practice.tally', {
            count: completed.length,
            total: scenarios.length
          })
        }}
      </p>
    </header>
    <div class="studio-grid">
      <nav class="index" :aria-label="t('practice.scenarios')">
        <h2>{{ t('practice.scenarios') }}</h2>
        <button
          v-for="item in scenarios"
          :key="item.id"
          type="button"
          :aria-current="active.id === item.id ? 'true' : undefined"
          @click="start(item)"
        >
          <span class="index-glyph" aria-hidden="true">{{ item.mark }}</span>
          <span
            >{{ item.title[locale] }}
            <small v-if="completed.includes(item.id)">{{
              t('practice.completed')
            }}</small></span
          >
          <span class="index-arrow" aria-hidden="true">→</span>
        </button>
      </nav>
      <section class="sheet">
        <div class="sheet-head">
          <div>
            <p>{{ active.title[locale] }}</p>
            <p>{{ active.goal[locale] }}</p>
          </div>
          <ruby lang="zh-CN"
            >{{ active.mark }}<rt>{{ active.pinyin }}</rt></ruby
          >
        </div>
        <div v-if="!finished" class="exercise">
          <div class="progress">
            <span>{{
              t('practice.step', {
                count: index + 1,
                total: active.questions.length
              })
            }}</span>
            <div aria-hidden="true">
              <i
                v-for="(_, n) in active.questions"
                :key="n"
                :class="{ on: n <= index }"
              />
            </div>
          </div>
          <h2 ref="heading" tabindex="-1">{{ question.prompt[locale] }}</h2>
          <div class="answers">
            <button
              v-for="(label, n) in question.choices"
              :key="label"
              type="button"
              :class="{
                selected: choice === n,
                correct: correct && choice === n
              }"
              :disabled="correct"
              @click="choice = n"
            >
              <span aria-hidden="true">{{ String.fromCharCode(65 + n) }}</span>
              <b lang="zh-CN">{{ label }}</b>
            </button>
          </div>
          <div role="status" aria-live="polite" aria-atomic="true">
            <div v-if="choice !== null" class="feedback">
              <strong>{{
                t(correct ? 'practice.right' : 'practice.retry')
              }}</strong>
              <template v-if="correct"
                ><p lang="zh-Latn">{{ question.pinyin }}</p>
                <p>{{ question.note[locale] }}</p></template
              >
            </div>
          </div>
          <button v-if="correct" type="button" class="primary" @click="advance">
            {{
              t(
                index + 1 === active.questions.length
                  ? 'practice.finish'
                  : 'practice.next'
              )
            }}
            →
          </button>
        </div>
        <div v-else class="review">
          <h2 ref="heading" tabindex="-1">{{ t('practice.review') }}</h2>
          <ol>
            <li v-for="q in active.questions" :key="q.pinyin">
              <strong lang="zh-CN">{{ q.choices[q.answer] }}</strong>
              <span lang="zh-Latn">{{ q.pinyin }}</span>
            </li>
          </ol>
          <button type="button" class="primary" @click="start(active)">
            {{ t('practice.replay') }} ↺
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.studio {
  max-width: 76rem;
  margin: auto;
  padding: clamp(2rem, 5vw, 5rem) clamp(1rem, 4vw, 3.75rem);
}
.studio-head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  flex-wrap: wrap;
  gap: 1rem;
  border-bottom: 2px solid var(--public-ink);
  padding-bottom: 1.5rem;
}
h1,
h2 {
  font-family: var(--public-display-font);
}
h1 {
  margin: 0;
  font-size: clamp(2.6rem, 6vw, 5rem);
  line-height: 1.12;
  letter-spacing: -0.045em;
}
.studio-head p {
  margin-top: 0.8rem;
  max-width: 62ch;
}
.tally,
.progress,
.index small {
  color: var(--public-jade);
  font-weight: 700;
  font-size: 0.86rem;
}
.studio-grid {
  display: grid;
  grid-template-columns: minmax(13rem, 0.65fr) minmax(0, 1.6fr);
  gap: clamp(1rem, 4vw, 4rem);
  margin-top: 2rem;
  align-items: start;
}
.index h2 {
  font-size: 1.45rem;
  margin-bottom: 0.9rem;
}
.index button {
  display: flex;
  gap: 0.7rem;
  align-items: center;
  width: 100%;
  text-align: left;
  min-height: 4.25rem;
  border-block-end: 1px solid var(--public-line);
  padding: 0.7rem;
}
.index button:hover,
.index button[aria-current] {
  background: var(--public-surface);
}
.index button[aria-current] {
  box-shadow: inset 3px 0 var(--public-vermilion);
}
.index-glyph {
  font: 1.45rem var(--public-display-font);
  color: var(--public-vermilion);
}
.index-arrow {
  margin-left: auto;
}
.index small,
.review li span {
  display: block;
}
.sheet {
  background: var(--public-surface);
  border: 1px solid var(--public-line);
}
.sheet-head {
  background: #173d39;
  color: #fffdf7;
  padding: clamp(1.25rem, 4vw, 2.5rem);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.sheet-head p:first-child {
  font: 1.7rem var(--public-display-font);
  margin-bottom: 0.55rem;
}
.sheet-head p + p {
  color: #dde8df;
}
.sheet-head ruby {
  font: 2.7rem var(--public-display-font);
}
.sheet-head rt {
  font: 0.8rem var(--public-body-font);
  letter-spacing: 0.08em;
}
.exercise,
.review {
  padding: clamp(1.25rem, 4vw, 2.5rem);
}
.progress {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.progress div {
  display: flex;
  gap: 0.25rem;
}
.progress i {
  width: 1.75rem;
  height: 3px;
  background: var(--public-line);
}
.progress i.on {
  background: var(--public-vermilion);
}
.exercise h2,
.review h2 {
  font-size: clamp(1.45rem, 2.8vw, 2.05rem);
  line-height: 1.32;
  margin: 0.8rem 0 1.4rem;
}
.answers {
  display: grid;
  gap: 0.6rem;
}
.answers button {
  min-height: 3.3rem;
  text-align: left;
  border: 1px solid var(--public-line);
  padding: 0.7rem 1rem;
  border-radius: 4px;
}
.answers button span {
  color: var(--public-muted);
  font-size: 0.8rem;
  padding-right: 0.9rem;
}
.answers button:hover:enabled,
.answers .selected {
  border-color: var(--public-vermilion);
}
.answers .correct {
  background: #e3ede3;
  border-color: var(--public-jade);
}
.feedback {
  margin: 1rem 0;
  padding-left: 1rem;
  border-left: 2px solid var(--public-vermilion);
}
.feedback p {
  margin: 0.3rem 0;
}
.primary {
  margin-top: 0.5rem;
  min-height: 2.85rem;
  color: white;
  background: var(--public-ink);
  padding: 0.7rem 1.2rem;
  border-radius: 4px;
}
.review li {
  padding: 0.8rem 0;
  border-bottom: 1px solid var(--public-line);
}
.review ol {
  margin: 0 0 1.5rem;
}
@media (max-width: 46rem) {
  .studio-grid {
    grid-template-columns: 1fr;
    margin-top: 1rem;
  }
  .index {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .index h2 {
    width: 100%;
    margin: 0.5rem 0;
  }
  .index button {
    flex: 1 1 6rem;
    flex-direction: column;
    justify-content: start;
    align-items: start;
    gap: 0.3rem;
    line-height: 1.3;
  }
  .index-arrow {
    display: none;
  }
}
</style>
