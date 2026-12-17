<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getAppointments } from '@/api/platform'
import ScheduleWindow from '@/views/workspace/ScheduleWindow.vue'
import { scheduleBounds } from '@/views/workspace/scheduleWindow'

const open = defineModel({ type: Boolean, default: false })
const props = defineProps({
  revision: { type: Number, default: 0 },
  cancellingId: { type: String, default: null }
})
const emit = defineEmits(['cancel', 'enter'])
const { locale, t } = useI18n()
const { t: lt } = useI18n({
  useScope: 'local',
  inheritLocale: true,
  messages: {
    zh: {
      title: '我的预约',
      empty: '所选时间内没有预约',
      previous: '上一页',
      next: '下一页',
      page: '页'
    },
    en: {
      title: 'My bookings',
      empty: 'No bookings in this date range',
      previous: 'Previous',
      next: 'Next',
      page: 'Page'
    }
  }
})
const period = ref('upcoming')
const page = ref(1)
const total = ref(0)
const pageSize = 6
const items = ref([])
const loading = ref(false)
const failed = ref(false)
const now = ref(Date.now())
let sequence = 0

const pages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const formatter = computed(
  () =>
    new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
)

async function load() {
  const request = ++sequence
  if (!open.value) return
  loading.value = true
  failed.value = false
  try {
    const data = await getAppointments({
      page: page.value,
      pageSize,
      ...scheduleBounds(period.value)
    })
    if (request !== sequence) return
    total.value = data.pagination.total
    if (page.value > pages.value) {
      page.value = pages.value
      return
    }
    items.value = data.items
    now.value = Date.now()
  } catch {
    if (request !== sequence) return
    failed.value = true
    total.value = 0
    items.value = []
  } finally {
    if (request === sequence) loading.value = false
  }
}

function changePeriod(value) {
  period.value = value
  page.value = 1
}

watch([open, period, page, () => props.revision], load)
</script>

<template>
  <el-dialog
    v-model="open"
    append-to-body
    align-center
    width="min(620px, calc(100% - 24px))"
    :title="lt('title')"
  >
    <ScheduleWindow :model-value="period" @update:model-value="changePeriod" />
    <div class="ledger" :aria-busy="loading">
      <el-skeleton v-if="loading" :rows="3" animated />
      <div v-else-if="failed" role="alert">
        <p>{{ t('studentHome.errors.schedule') }}</p>
        <el-button @click="load">{{
          t('studentHome.actions.retry')
        }}</el-button>
      </div>
      <p v-else-if="!items.length" role="status">{{ lt('empty') }}</p>
      <article
        v-for="item in loading || failed ? [] : items"
        :key="item.id"
        class="appointment-card"
      >
        <div>
          <small>{{
            t('studentHome.appointments.status.' + item.status)
          }}</small>
          <h3>
            {{ item.topic || t('studentHome.appointments.defaultTopic') }}
          </h3>
          <p>
            <time :datetime="item.scheduledStart">{{
              formatter.format(new Date(item.scheduledStart))
            }}</time>
            ·
            {{
              item.teacher?.displayName ||
              t('studentHome.common.teacherFallback')
            }}
          </p>
        </div>
        <div
          v-if="
            ['accepted', 'pending'].includes(item.status) &&
            Date.parse(item.scheduledEnd) > now
          "
          class="row-actions"
        >
          <button
            v-if="item.status === 'accepted' && item.classroom?.id"
            type="button"
            class="join"
            @click="emit('enter', item)"
          >
            {{ t('studentHome.actions.enterClassroom') }}
          </button>
          <button
            type="button"
            :disabled="Boolean(cancellingId)"
            @click="emit('cancel', item)"
          >
            {{ t('studentHome.actions.cancelBooking') }}
          </button>
        </div>
      </article>
    </div>
    <footer v-if="!failed && pages > 1" class="ledger-pages">
      <button type="button" :disabled="loading || page <= 1" @click="page--">
        {{ lt('previous') }}
      </button>
      <span aria-live="polite">{{ lt('page') }} {{ page }} / {{ pages }}</span>
      <button
        type="button"
        :disabled="loading || page >= pages"
        @click="page++"
      >
        {{ lt('next') }}
      </button>
    </footer>
  </el-dialog>
</template>

<style scoped>
.ledger {
  max-height: 52vh;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.ledger article {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-between;
  padding: 16px 0;
  border-top: 1px solid var(--color-line);
  overflow-wrap: anywhere;
}
.ledger h3 {
  margin: 4px 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.15rem;
}
.ledger p {
  margin: 4px 0;
}
.ledger small {
  color: var(--color-jade);
  font-size: 0.75rem;
  font-weight: 700;
}
.ledger button,
.ledger-pages button {
  min-height: 44px;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  padding: 0 12px;
  color: var(--color-ink);
  background: var(--color-paper);
}
.ledger .join {
  background: var(--color-jade);
  color: white;
}
.ledger button:disabled,
.ledger-pages button:disabled {
  opacity: 0.5;
}
.row-actions,
.ledger-pages {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ledger-pages {
  justify-content: space-between;
  border-top: 1px solid var(--color-line);
  padding-top: 12px;
}
</style>
