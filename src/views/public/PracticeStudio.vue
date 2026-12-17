<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePublicMeta } from '@/components/public/usePublicMeta'
import { useUserStore } from '@/stores'
import { scenarios } from './practice/scenarios'

const { t, locale } = useI18n()
const { t: lt } = useI18n({
  inheritLocale: true,
  useScope: 'local',
  messages: {
    zh: {
      controls: {
        pinyinOn: '拼音与声调：开',
        pinyinOff: '拼音与声调：关',
        resetProgress: '重置进度',
        resetDone: '练习进度已重置。'
      },
      audio: {
        listen: '朗读',
        stop: '停止',
        unsupported: '当前浏览器不支持语音朗读',
        listenPhrase: '朗读中文：{text}'
      },
      notes: {
        toneLabel: '声调拆解',
        grammarLabel: '语法与用法',
        cultureLabel: '文化小贴士'
      },
      review: {
        nextScene: '下一场景：{title}',
        allDoneBadge: '已掌握本页全部 3 个入门场景'
      },
      cta: {
        eyebrow: '继续深入学习',
        title: '把短句变成真实对话',
        description:
          '在学生对话实验室进行多轮情境练习，或预约平台认证中文教师进行一对一实时指导。',
        studentPractice: '进入学生 AI 对话练习',
        exploreTutors: '浏览平台认证教师'
      }
    },
    en: {
      controls: {
        pinyinOn: 'Pinyin & tones: On',
        pinyinOff: 'Pinyin & tones: Off',
        resetProgress: 'Reset progress',
        resetDone: 'Practice progress reset.'
      },
      audio: {
        listen: 'Listen',
        stop: 'Stop',
        unsupported: 'Audio playback is unavailable in this browser',
        listenPhrase: 'Listen in Mandarin: {text}'
      },
      notes: {
        toneLabel: 'Tone breakdown',
        grammarLabel: 'Grammar & usage',
        cultureLabel: 'Cultural note'
      },
      review: {
        nextScene: 'Next scene: {title}',
        allDoneBadge: 'All 3 starter scenes completed'
      },
      cta: {
        eyebrow: 'KEEP PRACTISING',
        title: 'Turn single phrases into real conversations',
        description:
          'Continue with multi-turn coached dialogues in the Student Workspace or meet a certified Chinese tutor.',
        studentPractice: 'Continue in Student AI Practice',
        exploreTutors: 'Explore Certified Tutors'
      }
    }
  }
})

usePublicMeta('practice.title', 'practice.intro')
const userStore = useUserStore()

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
const showPinyin = ref(true)
const speakingText = ref('')
const progressNotice = ref('')

const canSpeak =
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.SpeechSynthesisUtterance !== 'undefined'

const question = computed(() => active.value.questions[index.value])
const correct = computed(() => choice.value === question.value.answer)

const nextIncompleteScenario = computed(() =>
  scenarios.find(
    (item) => item.id !== active.value.id && !completed.value.includes(item.id)
  )
)

const practiceWorkspaceTarget = computed(() =>
  userStore.isAuthenticated && userStore.role === 'student'
    ? '/student/chatTurn'
    : { path: '/login', query: { redirect: '/student/chatTurn' } }
)

function stopSpeaking() {
  if (canSpeak) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore synthesis cancellation issues in restricted browsers.
    }
  }
  speakingText.value = ''
}

function speakPhrase(text) {
  if (!canSpeak || !text) return
  if (speakingText.value === text) {
    stopSpeaking()
    return
  }
  try {
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = 0.88
    utterance.onstart = () => {
      speakingText.value = text
    }
    utterance.onend = () => {
      if (speakingText.value === text) speakingText.value = ''
    }
    utterance.onerror = () => {
      if (speakingText.value === text) speakingText.value = ''
    }
    speakingText.value = text
    window.speechSynthesis.speak(utterance)
  } catch {
    speakingText.value = ''
  }
}

async function focusHeading() {
  await nextTick()
  heading.value?.focus()
}

function start(scenario) {
  stopSpeaking()
  progressNotice.value = ''
  active.value = scenario
  index.value = 0
  choice.value = null
  finished.value = false
  focusHeading()
}

function advance() {
  if (!correct.value || finished.value) return
  stopSpeaking()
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

function resetProgress() {
  stopSpeaking()
  completed.value = []
  try {
    localStorage.removeItem(storageKey)
  } catch {
    // Ignore storage removal failure in private browsing.
  }
  progressNotice.value = lt('controls.resetDone')
  start(scenarios[0])
}

onBeforeUnmount(stopSpeaking)
</script>

<template>
  <div class="studio">
    <header class="studio-head">
      <div class="studio-head__copy">
        <h1>{{ t('practice.title') }}</h1>
        <p>{{ t('practice.intro') }}</p>
      </div>
      <div class="studio-head__meta">
        <p class="tally">
          {{
            t('practice.tally', {
              count: completed.length,
              total: scenarios.length
            })
          }}
        </p>
        <div class="studio-controls">
          <button
            type="button"
            class="toggle-chip"
            :aria-pressed="showPinyin"
            @click="showPinyin = !showPinyin"
          >
            {{
              showPinyin ? lt('controls.pinyinOn') : lt('controls.pinyinOff')
            }}
          </button>
          <button
            v-if="completed.length > 0"
            type="button"
            class="toggle-chip toggle-chip--subtle"
            @click="resetProgress"
          >
            {{ lt('controls.resetProgress') }}
          </button>
        </div>
        <p v-if="progressNotice" class="sr-only" role="status">
          {{ progressNotice }}
        </p>
      </div>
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
          <span class="index-copy">
            <span class="index-title">{{ item.title[locale] }}</span>
            <span class="index-tags">
              <span class="index-level">{{ item.level }}</span>
              <span class="index-topic">{{ item.topic[locale] }}</span>
            </span>
            <small v-if="completed.includes(item.id)">{{
              t('practice.completed')
            }}</small>
          </span>
          <span class="index-arrow" aria-hidden="true">→</span>
        </button>
      </nav>

      <section class="sheet">
        <div class="sheet-head">
          <div class="sheet-head__copy">
            <span class="sheet-badge">
              {{ active.level }} · {{ active.topic[locale] }}
            </span>
            <p class="sheet-title">{{ active.title[locale] }}</p>
            <p class="sheet-goal">{{ active.goal[locale] }}</p>
          </div>
          <ruby lang="zh-CN">
            {{ active.mark }}<rt v-if="showPinyin">{{ active.pinyin }}</rt>
          </ruby>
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
              <div class="feedback-top">
                <strong>{{
                  t(correct ? 'practice.right' : 'practice.retry')
                }}</strong>
                <button
                  v-if="correct"
                  type="button"
                  class="audio-btn"
                  :disabled="!canSpeak"
                  :aria-label="
                    canSpeak
                      ? lt('audio.listenPhrase', {
                          text: question.choices[question.answer]
                        })
                      : lt('audio.unsupported')
                  "
                  :title="canSpeak ? undefined : lt('audio.unsupported')"
                  @click="speakPhrase(question.choices[question.answer])"
                >
                  <span aria-hidden="true">{{
                    speakingText === question.choices[question.answer]
                      ? '■'
                      : '▶'
                  }}</span>
                  {{
                    speakingText === question.choices[question.answer]
                      ? lt('audio.stop')
                      : lt('audio.listen')
                  }}
                </button>
              </div>
              <template v-if="correct">
                <p v-if="showPinyin" lang="zh-Latn" class="feedback-pinyin">
                  {{ question.pinyin }}
                </p>
                <p v-if="showPinyin && question.toneGuide" class="tone-guide">
                  <span>{{ lt('notes.toneLabel') }}:</span>
                  {{ question.toneGuide }}
                </p>
                <p>{{ question.note[locale] }}</p>
                <div v-if="question.grammar" class="grammar-box">
                  <strong>{{ lt('notes.grammarLabel') }}</strong>
                  <p>{{ question.grammar[locale] }}</p>
                </div>
                <div
                  v-if="index + 1 === active.questions.length"
                  class="culture-box"
                >
                  <strong>{{ lt('notes.cultureLabel') }}</strong>
                  <p>{{ active.cultureTip[locale] }}</p>
                </div>
              </template>
            </div>
          </div>

          <p v-if="correct && !canSpeak" class="audio-fallback-note">
            {{ lt('audio.unsupported') }}
          </p>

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
          <div class="review-head">
            <h2 ref="heading" tabindex="-1">{{ t('practice.review') }}</h2>
            <span
              v-if="completed.length === scenarios.length"
              class="all-done-pill"
            >
              {{ lt('review.allDoneBadge') }}
            </span>
          </div>

          <ol>
            <li v-for="q in active.questions" :key="q.pinyin">
              <div class="phrase-row">
                <div class="phrase-copy">
                  <strong lang="zh-CN">{{ q.choices[q.answer] }}</strong>
                  <span v-if="showPinyin" lang="zh-Latn" class="phrase-pinyin">
                    {{ q.pinyin }}
                  </span>
                  <p class="phrase-note">{{ q.note[locale] }}</p>
                </div>
                <button
                  type="button"
                  class="audio-btn"
                  :disabled="!canSpeak"
                  :aria-label="
                    canSpeak
                      ? lt('audio.listenPhrase', {
                          text: q.choices[q.answer]
                        })
                      : lt('audio.unsupported')
                  "
                  :title="canSpeak ? undefined : lt('audio.unsupported')"
                  @click="speakPhrase(q.choices[q.answer])"
                >
                  <span aria-hidden="true">{{
                    speakingText === q.choices[q.answer] ? '■' : '▶'
                  }}</span>
                  {{
                    speakingText === q.choices[q.answer]
                      ? lt('audio.stop')
                      : lt('audio.listen')
                  }}
                </button>
              </div>
            </li>
          </ol>

          <div class="culture-box culture-box--review">
            <strong>{{ lt('notes.cultureLabel') }}</strong>
            <p>{{ active.cultureTip[locale] }}</p>
          </div>

          <div class="review-actions">
            <button type="button" class="primary" @click="start(active)">
              {{ t('practice.replay') }} ↺
            </button>
            <button
              v-if="nextIncompleteScenario"
              type="button"
              class="secondary"
              @click="start(nextIncompleteScenario)"
            >
              {{
                lt('review.nextScene', {
                  title: nextIncompleteScenario.title[locale]
                })
              }}
              →
            </button>
          </div>

          <aside class="conversion-cta" :aria-label="lt('cta.title')">
            <div class="conversion-cta__copy">
              <span>{{ lt('cta.eyebrow') }}</span>
              <h3>{{ lt('cta.title') }}</h3>
              <p>{{ lt('cta.description') }}</p>
            </div>
            <div class="conversion-cta__actions">
              <RouterLink
                :to="practiceWorkspaceTarget"
                class="cta-btn cta-btn--primary"
              >
                {{ lt('cta.studentPractice') }} →
              </RouterLink>
              <RouterLink to="/teachers" class="cta-btn cta-btn--secondary">
                {{ lt('cta.exploreTutors') }}
              </RouterLink>
            </div>
          </aside>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.studio {
  max-width: 76rem;
  margin: auto;
  padding: clamp(2rem, 5vw, 4.5rem) clamp(1rem, 4vw, 3.75rem);
  min-width: 0;
}

.studio-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1.25rem;
  border-bottom: 2px solid var(--public-ink);
  padding-bottom: 1.5rem;
}

.studio-head__copy {
  min-width: 0;
  flex: 1 1 20rem;
}

.studio-head__meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.75rem;
}

.studio-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.toggle-chip {
  min-height: 2.75rem;
  padding: 0.5rem 0.95rem;
  border: 1px solid var(--public-line);
  border-radius: var(--radius-pill, 999px);
  background: var(--public-surface);
  color: var(--public-ink);
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
}

.toggle-chip[aria-pressed='true'] {
  border-color: var(--public-jade);
  background: var(--color-success-soft, #e4f0ea);
  color: var(--public-jade);
}

.toggle-chip--subtle {
  color: #435658;
}

h1,
h2,
h3 {
  font-family: var(--public-display-font);
}

h1 {
  margin: 0;
  font-size: clamp(2.2rem, 5.5vw, 4.6rem);
  line-height: 1.12;
  letter-spacing: -0.04em;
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

.tally {
  margin: 0;
}

.studio-grid {
  display: grid;
  grid-template-columns: minmax(14rem, 0.7fr) minmax(0, 1.55fr);
  gap: clamp(1.25rem, 4vw, 3.5rem);
  margin-top: 2rem;
  align-items: start;
}

.index {
  min-width: 0;
}

.index h2 {
  font-size: 1.45rem;
  margin-bottom: 0.9rem;
}

.index button {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  width: 100%;
  text-align: left;
  min-height: 4.5rem;
  border: 0;
  border-block-end: 1px solid var(--public-line);
  padding: 0.8rem;
  background: transparent;
  cursor: pointer;
}

.index button:hover,
.index button[aria-current] {
  background: var(--public-surface);
}

.index button[aria-current] {
  box-shadow: inset 3px 0 var(--public-vermilion);
}

.index-glyph {
  font: 1.55rem var(--public-display-font);
  color: #8f2d20;
  flex: none;
}

.index-copy {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.index-title {
  font-weight: 700;
  color: var(--public-ink);
}

.index-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
  font-size: 0.78rem;
  color: #435658;
}

.index-level {
  font-weight: 700;
  color: var(--public-jade);
}

.index-arrow {
  margin-left: auto;
  flex: none;
}

.index small,
.review li span {
  display: block;
}

.sheet {
  min-width: 0;
  background: var(--public-surface);
  border: 1px solid var(--public-line);
  border-radius: var(--radius-sm, 10px);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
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

.sheet-head__copy {
  min-width: 0;
}

.sheet-badge {
  display: inline-block;
  margin-bottom: 0.55rem;
  padding: 0.2rem 0.6rem;
  border: 1px solid rgba(255, 253, 247, 0.35);
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #edf7f1;
}

.sheet-title {
  margin: 0 0 0.45rem;
  font: 1.7rem var(--public-display-font);
}

.sheet-goal {
  margin: 0;
  color: #dde8df;
}

.sheet-head ruby {
  font: 2.7rem var(--public-display-font);
  flex: none;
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
  gap: 0.65rem;
}

.answers button {
  min-height: 3.3rem;
  text-align: left;
  border: 1px solid var(--public-line);
  padding: 0.75rem 1rem;
  border-radius: 6px;
  background: var(--public-surface);
  cursor: pointer;
}

.answers button span {
  color: var(--public-muted);
  font-size: 0.82rem;
  font-weight: 700;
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
  margin: 1.15rem 0;
  padding: 0.85rem 1rem;
  border-left: 3px solid var(--public-vermilion);
  background: rgba(245, 241, 232, 0.55);
  border-radius: 0 6px 6px 0;
}

.feedback-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.feedback p {
  margin: 0.45rem 0 0;
}

.feedback-pinyin {
  font-weight: 700;
  color: var(--public-jade);
}

.tone-guide {
  font-size: 0.86rem;
  color: var(--public-muted);
}

.tone-guide span {
  font-weight: 700;
  color: var(--public-ink);
}

.grammar-box,
.culture-box {
  margin-top: 0.8rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid var(--public-line);
  border-radius: 6px;
  background: var(--public-surface);
  font-size: 0.92rem;
}

.grammar-box strong,
.culture-box strong {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.82rem;
  color: var(--public-jade);
}

.culture-box strong {
  color: #8f2d20;
}

.grammar-box p,
.culture-box p {
  margin: 0;
}

.culture-box--review {
  margin: 0 0 1.4rem;
}

.audio-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2.75rem;
  padding: 0.45rem 0.9rem;
  border: 1px solid var(--public-jade);
  border-radius: var(--radius-pill, 999px);
  background: var(--public-surface);
  color: var(--public-jade);
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  flex: none;
}

.audio-btn:hover:not(:disabled) {
  background: var(--color-success-soft, #e4f0ea);
}

.audio-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  border-color: var(--public-line);
  color: var(--public-muted);
}

.audio-fallback-note {
  margin: 0.35rem 0 0.75rem;
  font-size: 0.82rem;
  color: var(--public-muted);
}

.primary,
.secondary {
  min-height: 2.85rem;
  padding: 0.7rem 1.25rem;
  border-radius: 6px;
  font-weight: 700;
  cursor: pointer;
}

.primary {
  margin-top: 0.5rem;
  border: 1px solid var(--public-ink);
  color: #fffdf7;
  background: var(--public-ink);
}

.secondary {
  margin-top: 0.5rem;
  border: 1px solid var(--public-line);
  color: var(--public-ink);
  background: var(--public-paper);
}

.review-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.all-done-pill {
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-pill, 999px);
  background: var(--color-success-soft, #e4f0ea);
  color: var(--public-jade);
  font-size: 0.82rem;
  font-weight: 700;
}

.review ol {
  margin: 0 0 1.5rem;
  padding-left: 1.35rem;
}

.review li {
  padding: 0.9rem 0;
  border-bottom: 1px solid var(--public-line);
}

.phrase-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.9rem;
}

.phrase-copy {
  min-width: 0;
}

.phrase-pinyin {
  margin-top: 0.2rem;
  color: var(--public-jade);
  font-weight: 700;
}

.phrase-note {
  margin: 0.35rem 0 0;
  font-size: 0.9rem;
  color: var(--public-muted);
}

.review-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.conversion-cta {
  margin-top: 2rem;
  padding: 1.35rem;
  border: 1px solid var(--public-line);
  border-radius: var(--radius-sm, 10px);
  background: var(--public-paper);
  display: grid;
  gap: 1rem;
}

.conversion-cta__copy span {
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #8f2d20;
}

.conversion-cta__copy h3 {
  margin: 0.35rem 0;
  font-size: 1.35rem;
}

.conversion-cta__copy p {
  margin: 0;
  color: #435658;
}

.conversion-cta__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.cta-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.65rem 1.15rem;
  border-radius: 6px;
  font-weight: 700;
  text-decoration: none;
}

.cta-btn--primary {
  background: var(--public-jade);
  color: #fffdf7;
}

.cta-btn--secondary {
  border: 1px solid var(--public-ink);
  color: var(--public-ink);
  background: var(--public-surface);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 46rem) {
  .studio-head__meta {
    align-items: flex-start;
  }

  .studio-grid {
    grid-template-columns: 1fr;
    margin-top: 1rem;
  }

  .index {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .index h2 {
    width: 100%;
    margin: 0.5rem 0;
  }

  .index button {
    flex: 1 1 9.5rem;
    flex-direction: column;
    justify-content: flex-start;
    align-items: flex-start;
    gap: 0.3rem;
    line-height: 1.3;
  }

  .index-arrow {
    display: none;
  }

  .phrase-row {
    flex-direction: column;
  }
}
</style>
