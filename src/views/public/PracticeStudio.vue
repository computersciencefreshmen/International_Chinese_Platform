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
      },
      digitalBanner: {
        eyebrow: 'AI 数字人实时对练',
        title: '想自由开口聊几句？试试小雅数字人工作室',
        description:
          '无需登录即可直接进行多轮语音与文字对话，实时查看拼音变调、语法解析与课程推荐。',
        cta: '打开数字人工作室'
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
      },
      digitalBanner: {
        eyebrow: 'LIVE DIGITAL HUMAN STUDIO',
        title:
          'Ready for open-ended Mandarin conversation? Meet Teacher Xiaoya',
        description:
          'Practise multi-turn speaking & listening right in your browser with instant pinyin, tone sandhi tips, and course matches.',
        cta: 'Open Digital Human Studio'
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
        <p class="tally tabular-nums">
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

    <aside class="digital-human-banner" :aria-label="lt('digitalBanner.title')">
      <div class="digital-human-banner__copy">
        <span>{{ lt('digitalBanner.eyebrow') }}</span>
        <h2>{{ lt('digitalBanner.title') }}</h2>
        <p>{{ lt('digitalBanner.description') }}</p>
      </div>
      <RouterLink to="/digital-human" class="digital-human-banner__cta">
        {{ lt('digitalBanner.cta') }} <span aria-hidden="true">→</span>
      </RouterLink>
    </aside>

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
  border-bottom: 2px solid var(--color-ink);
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
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.toggle-chip:hover:not(:disabled) {
  background: var(--color-paper-tint);
  border-color: var(--color-jade);
}

.toggle-chip:active:not(:disabled) {
  transform: scale(0.985);
}

.toggle-chip[aria-pressed='true'] {
  border-color: var(--color-jade);
  background: var(--color-jade-soft);
  color: var(--color-jade);
}

.toggle-chip[aria-pressed='true']:hover:not(:disabled) {
  border-color: var(--color-jade-hover);
  color: var(--color-jade-hover);
}

.toggle-chip--subtle {
  color: var(--color-ink-muted);
}

h1,
h2,
h3 {
  font-family: var(--font-display);
}

h1 {
  margin: 0;
  font-size: clamp(2.2rem, 5.5vw, 4.6rem);
  font-weight: 600;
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
  color: var(--color-jade);
  font-weight: 700;
  font-size: 0.86rem;
}

.tally {
  margin: 0;
}

.digital-human-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  margin-top: 1.5rem;
  padding: 1.25rem 1.5rem;
  border: 1px solid rgba(255, 253, 248, 0.14);
  border-radius: var(--radius-lg);
  color: #fffdf8;
  background: linear-gradient(
    135deg,
    var(--color-ink) 0%,
    var(--color-ink-soft) 58%,
    var(--color-jade-hover) 100%
  );
  box-shadow: var(--shadow-sm);
}

.digital-human-banner__copy {
  min-width: 0;
}

.digital-human-banner__copy span {
  display: inline-block;
  color: color-mix(in srgb, var(--color-gold) 74%, #fffdf8);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.1em;
}

.digital-human-banner__copy h2 {
  margin: 0.35rem 0 0.25rem;
  font-family: var(--font-display);
  font-size: clamp(1.15rem, 2.2vw, 1.45rem);
  font-weight: 600;
}

.digital-human-banner__copy p {
  margin: 0;
  color: rgba(255, 253, 248, 0.84);
  font-size: 0.88rem;
  line-height: 1.55;
}

.digital-human-banner__cta {
  display: inline-flex;
  flex: 0 0 auto;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.45rem;
  padding: 0.65rem 1.25rem;
  border-radius: var(--radius-pill);
  background: #fffdf8;
  color: var(--color-ink);
  font-size: 0.86rem;
  font-weight: 700;
  text-decoration: none;
  box-shadow: var(--shadow-xs);
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.digital-human-banner__cta:hover {
  background: var(--color-paper);
  transform: translateY(-1px);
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
  border-block-end: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  padding: 0.8rem;
  background: transparent;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.index button:hover {
  background: var(--color-paper-tint);
}

.index button[aria-current] {
  background: var(--color-surface);
  box-shadow:
    inset 3px 0 var(--color-cinnabar),
    var(--shadow-xs);
}

.index button:active:not(:disabled) {
  transform: scale(0.985);
}

.index-glyph {
  font: 1.55rem var(--font-display);
  color: var(--color-cinnabar);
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
  color: var(--color-ink);
}

.index-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
  font-size: 0.78rem;
  color: var(--color-ink-muted);
}

.index-level {
  font-weight: 700;
  color: var(--color-jade);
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
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}

.sheet-head {
  background: linear-gradient(
    135deg,
    var(--color-ink) 0%,
    var(--color-ink-soft) 55%,
    var(--color-jade-hover) 100%
  );
  color: var(--color-surface);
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
  padding: 0.2rem 0.65rem;
  border: 1px solid color-mix(in srgb, var(--color-surface) 32%, transparent);
  border-radius: var(--radius-pill);
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-jade-soft);
}

.sheet-title {
  margin: 0 0 0.45rem;
  font: 1.7rem var(--font-display);
}

.sheet-goal {
  margin: 0;
  color: var(--color-paper-tint);
}

.sheet-head ruby {
  font: 2.7rem var(--font-display);
  flex: none;
}

.sheet-head rt {
  font: 0.8rem var(--font-body);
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

.progress span {
  font-variant-numeric: tabular-nums;
}

.progress div {
  display: flex;
  gap: 0.3rem;
}

.progress i {
  width: 1.5rem;
  height: 4px;
  border-radius: var(--radius-pill);
  background: var(--color-line-strong);
  transition:
    width var(--transition-base),
    background-color var(--transition-base);
}

.progress i.on {
  width: 2.15rem;
  background: var(--color-cinnabar);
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
  border: 1px solid var(--color-line-strong);
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  background: var(--color-surface);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.answers button span {
  color: var(--color-ink-muted);
  font-size: 0.82rem;
  font-weight: 700;
  padding-right: 0.9rem;
}

.answers button:hover:enabled {
  border-color: var(--color-cinnabar);
  background: var(--color-paper-tint);
}

.answers button:active:not(:disabled) {
  transform: scale(0.985);
}

.answers button.selected:not(.correct) {
  border-color: var(--color-cinnabar);
  background: var(--color-danger-soft);
}

.answers button.correct {
  background: var(--color-jade-soft);
  border-color: var(--color-jade);
}

.feedback {
  margin: 1.15rem 0;
  padding: 0.85rem 1rem;
  border-left: 3px solid var(--color-cinnabar);
  background: var(--color-paper-tint);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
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
  color: var(--color-jade);
}

.tone-guide {
  font-size: 0.86rem;
  color: var(--color-ink-muted);
}

.tone-guide span {
  font-weight: 700;
  color: var(--color-ink);
}

.grammar-box,
.culture-box {
  margin-top: 0.8rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font-size: 0.92rem;
}

.grammar-box strong,
.culture-box strong {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.82rem;
  color: var(--color-jade);
}

.culture-box strong {
  color: var(--color-cinnabar);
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
  border: 1px solid var(--color-jade);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-jade);
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  flex: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.audio-btn:hover:not(:disabled) {
  background: var(--color-jade-soft);
  border-color: var(--color-jade-hover);
  color: var(--color-jade-hover);
}

.audio-btn:active:not(:disabled) {
  transform: scale(0.985);
}

.audio-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  border-color: var(--color-line-strong);
  color: var(--color-ink-muted);
}

.audio-fallback-note {
  margin: 0.35rem 0 0.75rem;
  font-size: 0.82rem;
  color: var(--color-ink-muted);
}

.primary,
.secondary {
  min-height: 2.85rem;
  padding: 0.7rem 1.35rem;
  border-radius: var(--radius-pill);
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.primary:active:not(:disabled),
.secondary:active:not(:disabled) {
  transform: scale(0.985);
}

.primary {
  margin-top: 0.5rem;
  border: 1px solid var(--color-ink);
  color: var(--color-surface);
  background: var(--color-ink);
}

.primary:hover:not(:disabled) {
  background: var(--color-ink-soft);
  border-color: var(--color-ink-soft);
  box-shadow: var(--shadow-xs);
}

.secondary {
  margin-top: 0.5rem;
  border: 1px solid var(--color-line-strong);
  color: var(--color-ink);
  background: var(--color-paper-tint);
}

.secondary:hover:not(:disabled) {
  background: var(--color-paper-warm);
  border-color: var(--color-ink-muted);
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
  border-radius: var(--radius-pill);
  background: var(--color-jade-soft);
  color: var(--color-jade);
  font-size: 0.82rem;
  font-weight: 700;
}

.review ol {
  margin: 0 0 1.5rem;
  padding-left: 1.35rem;
}

.review li {
  padding: 0.9rem 0;
  border-bottom: 1px solid var(--color-line);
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
  color: var(--color-jade);
  font-weight: 700;
}

.phrase-note {
  margin: 0.35rem 0 0;
  font-size: 0.9rem;
  color: var(--color-ink-muted);
}

.review-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.conversion-cta {
  margin-top: 2rem;
  padding: 1.35rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-warm);
  display: grid;
  gap: 1rem;
}

.conversion-cta__copy span {
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--color-cinnabar);
}

.conversion-cta__copy h3 {
  margin: 0.35rem 0;
  font-size: 1.35rem;
}

.conversion-cta__copy p {
  margin: 0;
  color: var(--color-ink-muted);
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
  padding: 0.65rem 1.25rem;
  border-radius: var(--radius-pill);
  font-weight: 700;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.cta-btn:active:not(:disabled) {
  transform: scale(0.985);
}

.cta-btn--primary {
  background: var(--color-jade);
  color: var(--color-surface);
}

.cta-btn--primary:hover {
  background: var(--color-jade-hover);
  box-shadow: var(--shadow-xs);
}

.cta-btn--secondary {
  border: 1px solid var(--color-ink);
  color: var(--color-ink);
  background: var(--color-surface);
}

.cta-btn--secondary:hover {
  background: var(--color-paper-tint);
  border-color: var(--color-jade);
  color: var(--color-jade-hover);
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
  .digital-human-banner {
    flex-direction: column;
    align-items: flex-start;
  }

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
