<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Check, Refresh, Search, UserFilled } from '@element-plus/icons-vue'

import {
  decideTeacherVerification,
  getTeacherVerificationQueue
} from '@/api/platform'

const VALID_STATUSES = ['pending', 'verified']

const { locale, t } = useI18n()
const route = useRoute()
const router = useRouter()
const queue = ref([])
const loading = ref(false)
const loadError = ref('')
const search = ref('')
const status = ref('pending')
const currentPage = ref(1)
const pageSize = 10
const total = ref(0)
const selectedTeacher = ref(null)
const decisionVisible = ref(false)
const decisionAction = ref('approve')
const decisionNote = ref('')
const deciding = ref(false)
let requestSequence = 0

const dateLocale = computed(() => (locale.value === 'zh' ? 'zh-CN' : 'en-US'))
const statusTabs = computed(() => [
  {
    label: t('administratorOperations.verification.pending'),
    value: 'pending'
  },
  {
    label: t('administratorOperations.verification.verified'),
    value: 'verified'
  }
])
const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / pageSize))
)
const emptyText = computed(() =>
  t(
    status.value === 'pending'
      ? 'administratorOperations.verification.emptyPending'
      : 'administratorOperations.verification.emptyVerified'
  )
)
const formatTime = (value) => {
  const date = new Date(value)
  return !value || Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(dateLocale.value, {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(date)
}
const localizedError = (error, key) =>
  locale.value === 'zh' && error?.response?.data?.msg
    ? error.response.data.msg
    : t(key)
const certificates = (teacher) =>
  Array.isArray(teacher?.certificates) ? teacher.certificates : []
const specialties = (teacher) =>
  Array.isArray(teacher?.specialties) ? teacher.specialties : []
const avatarText = (name) =>
  String(name || t('administratorOperations.verification.teacher'))
    .trim()
    .slice(0, 1)
    .toLocaleUpperCase()

const loadQueue = async ({ resetPage = false } = {}) => {
  if (resetPage) currentPage.value = 1
  const sequence = ++requestSequence
  loading.value = true
  loadError.value = ''
  try {
    const result = await getTeacherVerificationQueue({
      page: currentPage.value,
      pageSize,
      status: status.value,
      search: search.value.trim() || undefined
    })
    if (sequence !== requestSequence) return
    queue.value = Array.isArray(result?.items) ? result.items : []
    total.value = Number(result?.pagination?.total || 0)
  } catch (error) {
    if (sequence !== requestSequence) return
    queue.value = []
    total.value = 0
    loadError.value = localizedError(
      error,
      'administratorOperations.verification.loadError'
    )
  } finally {
    if (sequence === requestSequence) loading.value = false
  }
}

const queryValue = (value) =>
  Array.isArray(value) ? String(value[0] || '') : String(value || '')

const hydrateFromRoute = () => {
  const rawStatus = queryValue(route.query.vStatus)
  status.value = VALID_STATUSES.includes(rawStatus) ? rawStatus : 'pending'
  search.value = queryValue(route.query.vQ).slice(0, 160)
  const parsedPage = Number(queryValue(route.query.vPage))
  currentPage.value =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
}

const updateQuery = async (overrides = {}) => {
  const nextStatus = overrides.status ?? status.value
  const nextSearch = (overrides.search ?? search.value).trim().slice(0, 160)
  const nextPage = overrides.page ?? currentPage.value

  const query = { ...route.query, tab: 'teachers' }
  if (nextStatus && nextStatus !== 'pending') {
    query.vStatus = nextStatus
  } else {
    delete query.vStatus
  }
  if (nextSearch) {
    query.vQ = nextSearch
  } else {
    delete query.vQ
  }
  if (nextPage > 1) {
    query.vPage = String(nextPage)
  } else {
    delete query.vPage
  }

  await router.push({ query })
}

const selectStatus = (value) => updateQuery({ status: value, page: 1 })
const submitSearch = () => updateQuery({ search: search.value.trim(), page: 1 })
const clearSearch = () => {
  search.value = ''
  return updateQuery({ search: '', page: 1 })
}
const changePage = (page) => updateQuery({ page })
const openDecision = (teacher, action) => {
  selectedTeacher.value = teacher
  decisionAction.value = action
  decisionNote.value = ''
  decisionVisible.value = true
}
const submitDecision = async () => {
  if (decisionAction.value === 'revoke' && !decisionNote.value.trim()) {
    ElMessage.warning(
      t('administratorOperations.verification.revokeNoteRequired')
    )
    return
  }
  deciding.value = true
  try {
    await decideTeacherVerification(selectedTeacher.value.id, {
      action: decisionAction.value,
      note: decisionNote.value.trim()
    })
    ElMessage.success(
      t(
        decisionAction.value === 'approve'
          ? 'administratorOperations.verification.approveSuccess'
          : 'administratorOperations.verification.revokeSuccess'
      )
    )
    decisionVisible.value = false
    await loadQueue()
  } catch (error) {
    ElMessage.error(
      localizedError(error, 'administratorOperations.verification.submitError')
    )
  } finally {
    deciding.value = false
  }
}

watch(
  () => [
    route.query.tab,
    route.query.vStatus,
    route.query.vQ,
    route.query.vPage
  ],
  () => {
    hydrateFromRoute()
    void loadQueue()
  },
  { immediate: true }
)
</script>

<template>
  <section class="teacher-verification">
    <div class="verification-summary">
      <div class="summary-icon" aria-hidden="true">
        <el-icon><UserFilled /></el-icon>
      </div>
      <div>
        <strong>{{ t('administratorOperations.verification.title') }}</strong>
        <p>{{ t('administratorOperations.verification.description') }}</p>
      </div>
      <span class="summary-count tabular-nums">
        {{
          t('administratorOperations.verification.resultCount', {
            count: total
          })
        }}
      </span>
    </div>

    <div class="verification-toolbar">
      <div
        class="status-tabs"
        role="tablist"
        :aria-label="t('administratorOperations.verification.title')"
      >
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          role="tab"
          :aria-selected="status === tab.value"
          :class="{ active: status === tab.value }"
          @click="selectStatus(tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>
      <form
        class="verification-search"
        role="search"
        @submit.prevent="submitSearch"
      >
        <el-input
          v-model="search"
          clearable
          maxlength="160"
          :placeholder="
            t('administratorOperations.verification.searchPlaceholder')
          "
          :aria-label="t('administratorOperations.common.search')"
          :prefix-icon="Search"
          @clear="clearSearch"
        />
        <el-button native-type="submit" type="primary">
          {{ t('administratorOperations.common.search') }}
        </el-button>
      </form>
    </div>

    <el-alert
      v-if="loadError"
      type="error"
      show-icon
      :closable="false"
      :title="loadError"
      class="error-alert"
    >
      <template #default>
        <el-button link type="primary" :icon="Refresh" @click="loadQueue()">
          {{ t('administratorOperations.common.retry') }}
        </el-button>
      </template>
    </el-alert>

    <div class="desktop-table">
      <el-table v-loading="loading" :data="queue" row-key="id">
        <el-table-column
          :label="t('administratorOperations.verification.teacher')"
          min-width="220"
        >
          <template #default="{ row }">
            <div class="teacher-cell">
              <el-avatar :size="42" :src="row.avatarUrl">
                {{ avatarText(row.displayName) }}
              </el-avatar>
              <span>
                <strong>{{ row.displayName }}</strong>
                <small>{{ row.email }}</small>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('administratorOperations.verification.professionalProfile')"
          min-width="250"
        >
          <template #default="{ row }">
            <strong>
              {{
                row.title ||
                t('administratorOperations.verification.titleMissing')
              }}
            </strong>
            <small class="muted">
              {{
                row.school ||
                t('administratorOperations.verification.institutionMissing')
              }}
            </small>
            <div v-if="specialties(row).length" class="tag-row">
              <el-tag
                v-for="item in specialties(row).slice(0, 3)"
                :key="item"
                size="small"
                effect="plain"
              >
                {{ item }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('administratorOperations.verification.certificateClaims')"
          min-width="210"
        >
          <template #default="{ row }">
            <div v-if="certificates(row).length" class="certificate-list">
              <span v-for="item in certificates(row)" :key="item">
                {{ item }}
              </span>
            </div>
            <span v-else class="muted">
              {{
                t('administratorOperations.verification.certificatesMissing')
              }}
            </span>
          </template>
        </el-table-column>
        <el-table-column
          :label="
            t(
              status === 'pending'
                ? 'administratorOperations.verification.updatedAt'
                : 'administratorOperations.verification.verifiedAt'
            )
          "
          min-width="180"
        >
          <template #default="{ row }">
            <span class="tabular-nums">
              {{ formatTime(row.verifiedAt || row.updatedAt) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('administratorOperations.verification.status')"
          width="120"
        >
          <template #default="{ row }">
            <el-tag
              :type="
                row.verificationStatus === 'verified' ? 'success' : 'warning'
              "
            >
              {{
                t(
                  row.verificationStatus === 'verified'
                    ? 'administratorOperations.verification.verified'
                    : 'administratorOperations.verification.pending'
                )
              }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          :label="t('administratorOperations.verification.actions')"
          width="180"
          fixed="right"
        >
          <template #default="{ row }">
            <el-button
              v-if="row.verificationStatus === 'pending'"
              type="success"
              plain
              :icon="Check"
              @click="openDecision(row, 'approve')"
            >
              {{ t('administratorOperations.verification.approve') }}
            </el-button>
            <el-button
              v-else
              type="danger"
              plain
              @click="openDecision(row, 'revoke')"
            >
              {{ t('administratorOperations.verification.revoke') }}
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :description="emptyText" />
        </template>
      </el-table>
    </div>

    <div v-loading="loading" class="mobile-cards">
      <article v-for="teacher in queue" :key="teacher.id">
        <header>
          <div class="teacher-cell">
            <el-avatar :size="42" :src="teacher.avatarUrl">
              {{ avatarText(teacher.displayName) }}
            </el-avatar>
            <span>
              <strong>{{ teacher.displayName }}</strong>
              <small>{{ teacher.email }}</small>
            </span>
          </div>
          <el-tag
            :type="
              teacher.verificationStatus === 'verified' ? 'success' : 'warning'
            "
          >
            {{
              t(
                teacher.verificationStatus === 'verified'
                  ? 'administratorOperations.verification.verified'
                  : 'administratorOperations.verification.pending'
              )
            }}
          </el-tag>
        </header>
        <dl>
          <div>
            <dt>
              {{
                t('administratorOperations.verification.professionalProfile')
              }}
            </dt>
            <dd>
              {{
                teacher.title ||
                t('administratorOperations.verification.titleMissing')
              }}
              ·
              {{
                teacher.school ||
                t('administratorOperations.verification.institutionMissing')
              }}
            </dd>
          </div>
          <div>
            <dt>
              {{ t('administratorOperations.verification.certificateClaims') }}
            </dt>
            <dd>
              {{
                certificates(teacher).join(' · ') ||
                t('administratorOperations.verification.certificatesMissing')
              }}
            </dd>
          </div>
        </dl>
        <el-button
          v-if="teacher.verificationStatus === 'pending'"
          type="success"
          plain
          :icon="Check"
          @click="openDecision(teacher, 'approve')"
        >
          {{ t('administratorOperations.verification.approve') }}
        </el-button>
        <el-button
          v-else
          type="danger"
          plain
          @click="openDecision(teacher, 'revoke')"
        >
          {{ t('administratorOperations.verification.revoke') }}
        </el-button>
      </article>
      <el-empty v-if="!loading && !queue.length" :description="emptyText" />
    </div>

    <el-pagination
      v-if="totalPages > 1"
      class="pagination"
      background
      layout="prev, pager, next"
      :page-size="pageSize"
      :total="total"
      :current-page="currentPage"
      @current-change="changePage"
    />

    <el-dialog
      v-model="decisionVisible"
      :title="
        t(
          decisionAction === 'approve'
            ? 'administratorOperations.verification.approveTitle'
            : 'administratorOperations.verification.revokeTitle'
        )
      "
      width="min(520px, calc(100vw - 24px))"
    >
      <div v-if="selectedTeacher" class="decision-context">
        <strong>{{ selectedTeacher.displayName }}</strong>
        <span>
          {{
            selectedTeacher.school ||
            t('administratorOperations.verification.institutionMissing')
          }}
          ·
          {{
            selectedTeacher.title ||
            t('administratorOperations.verification.titleMissing')
          }}
        </span>
        <p>
          {{
            certificates(selectedTeacher).join(' · ') ||
            t('administratorOperations.verification.certificatesMissing')
          }}
        </p>
      </div>
      <el-alert
        v-if="decisionAction === 'revoke'"
        type="warning"
        :closable="false"
        show-icon
        :title="t('administratorOperations.verification.revokeWarning')"
      />
      <el-input
        v-model="decisionNote"
        type="textarea"
        :rows="4"
        :aria-label="
          t(
            decisionAction === 'approve'
              ? 'administratorOperations.verification.approveTitle'
              : 'administratorOperations.verification.revokeTitle'
          )
        "
        maxlength="2000"
        show-word-limit
        :placeholder="
          t(
            decisionAction === 'approve'
              ? 'administratorOperations.verification.approvePlaceholder'
              : 'administratorOperations.verification.revokePlaceholder'
          )
        "
      />
      <template #footer>
        <el-button @click="decisionVisible = false">
          {{ t('administratorOperations.common.cancel') }}
        </el-button>
        <el-button
          :type="decisionAction === 'approve' ? 'success' : 'danger'"
          :loading="deciding"
          @click="submitDecision"
        >
          {{ t('administratorOperations.common.confirm') }}
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.teacher-verification {
  min-width: 0;
  color: var(--color-ink);
}
.verification-summary {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 14px;
  margin: 22px 0;
  padding: 18px 20px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-lg);
  background: linear-gradient(
    135deg,
    var(--color-surface),
    var(--color-jade-soft)
  );
  box-shadow: var(--shadow-sm);
}
.summary-icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border-radius: var(--radius-sm);
  color: var(--color-surface);
  background: var(--color-jade);
  box-shadow: var(--shadow-xs);
}
.verification-summary strong,
.teacher-cell strong,
.teacher-cell small,
.muted {
  display: block;
}
.verification-summary p {
  margin: 5px 0 0;
  color: var(--color-muted);
  font-size: 0.84rem;
  line-height: 1.55;
}
.summary-count {
  padding: 7px 14px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-pill);
  color: var(--color-jade-hover);
  font-size: 0.84rem;
  font-weight: 700;
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}
.verification-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 18px;
}
.status-tabs {
  display: flex;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  background: var(--color-paper-warm);
}
.status-tabs button {
  min-height: 44px;
  padding: 9px 18px;
  border: 0;
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  background: transparent;
  font-weight: 600;
  white-space: nowrap;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}
.status-tabs button:hover {
  color: var(--color-ink);
  background: var(--color-paper-tint);
}
.status-tabs button.active {
  color: var(--color-jade-hover);
  font-weight: 700;
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}
.status-tabs button:active {
  transform: scale(0.985);
}
.status-tabs button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus);
}
.verification-search {
  display: grid;
  width: min(480px, 100%);
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}
.verification-search :deep(.el-input__wrapper),
.verification-search :deep(.el-button),
.error-alert :deep(.el-button) {
  min-height: 44px;
}
.error-alert {
  margin-bottom: 16px;
}
.desktop-table {
  max-width: 100%;
  overflow-x: auto;
  padding: 10px 14px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}
.desktop-table :deep(.el-table) {
  border: 0;
  border-radius: var(--radius-md);
  box-shadow: none;
}
.teacher-cell {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
}
.teacher-cell :deep(.el-avatar) {
  flex: 0 0 auto;
}
.teacher-cell span {
  min-width: 0;
}
.teacher-cell small,
.muted {
  margin-top: 4px;
  overflow: hidden;
  color: var(--color-muted);
  font-size: 0.75rem;
  text-overflow: ellipsis;
}
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 7px;
}
.certificate-list {
  display: grid;
  gap: 5px;
  color: var(--color-ink-soft);
  font-size: 0.82rem;
}
.pagination {
  justify-content: center;
  margin-top: 24px;
}
.decision-context {
  display: grid;
  gap: 5px;
  margin-bottom: 16px;
  padding: 14px 16px;
  border: 1px solid var(--color-line-jade);
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  background: var(--color-jade-soft);
}
.decision-context strong {
  color: var(--color-ink);
  font-size: 1rem;
}
.decision-context p {
  margin: 4px 0 0;
}
.decision-context + .el-alert {
  margin-bottom: 14px;
}
.mobile-cards {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .status-tabs button {
    transition: none;
  }
}
@media (max-width: 760px) {
  .verification-summary {
    grid-template-columns: auto 1fr;
    border-radius: var(--radius-md);
  }
  .summary-count {
    grid-column: 1 / -1;
    justify-self: start;
  }
  .verification-toolbar {
    align-items: stretch;
    flex-direction: column;
  }
  .status-tabs {
    max-width: 100%;
    overflow-x: auto;
  }
  .verification-search {
    width: 100%;
  }
  .desktop-table {
    display: none;
  }
  .mobile-cards {
    display: grid;
    gap: 12px;
  }
  .mobile-cards article {
    min-width: 0;
    padding: 18px;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    box-shadow: var(--shadow-sm);
  }
  .mobile-cards header {
    display: flex;
    min-width: 0;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }
  .mobile-cards dl {
    display: grid;
    gap: 10px;
    margin: 16px 0;
  }
  .mobile-cards dt {
    color: var(--color-muted);
    font-size: 0.75rem;
  }
  .mobile-cards dd {
    margin: 3px 0 0;
    overflow-wrap: anywhere;
  }
  .mobile-cards :deep(.el-button) {
    width: 100%;
    min-height: 44px;
    margin: 0;
  }
}
@media (max-width: 420px) {
  .verification-summary {
    grid-template-columns: 1fr;
  }
  .summary-icon {
    display: none;
  }
  .mobile-cards header {
    flex-direction: column;
  }
}
</style>
