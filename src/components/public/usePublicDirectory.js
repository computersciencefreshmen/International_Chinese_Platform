import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const pageSize = 9

export function usePublicDirectory({
  fields,
  fetchPage,
  topicsOf,
  topicField
}) {
  const route = useRoute()
  const router = useRouter()
  const form = reactive(Object.fromEntries(fields.map((field) => [field, ''])))
  const items = ref([])
  const total = ref(0)
  const topics = ref([])
  const status = ref('loading')
  let requestId = 0

  const filters = computed(() => {
    const values = {}
    for (const field of fields) {
      const value = route.query[field]
      if (typeof value === 'string' && value.trim())
        values[field] = value.trim()
    }
    return values
  })

  const filtered = computed(() => Object.keys(filters.value).length > 0)
  const page = computed(() => {
    const number = Number(route.query.page)
    return Number.isSafeInteger(number) && number > 0 && number <= 100000
      ? number
      : 1
  })
  const totalPages = computed(() =>
    Math.max(1, Math.ceil(total.value / pageSize))
  )

  async function reload() {
    const id = ++requestId
    const { q: search, ...criteria } = filters.value
    status.value = 'loading'
    try {
      const result = await fetchPage({
        page: page.value,
        pageSize,
        search,
        ...criteria
      })
      if (id !== requestId) return
      if (!Array.isArray(result?.items))
        throw new Error('Invalid directory response')

      items.value = result.items
      total.value = Number(result.pagination?.total) || 0
      if (page.value > totalPages.value) {
        const query = { ...filters.value }
        if (totalPages.value > 1) query.page = String(totalPages.value)
        await router.replace({ path: route.path, query })
        return
      }
      const facetTopics =
        topicField === 'specialty'
          ? result.facets?.specialties
          : result.facets?.categories
      if (Array.isArray(facetTopics) && facetTopics.length > 0) {
        topics.value = [...new Set(facetTopics.filter(Boolean))].slice(0, 8)
      } else if (!filtered.value || !topics.value.length) {
        topics.value = [
          ...new Set(items.value.flatMap(topicsOf).filter(Boolean))
        ].slice(0, 8)
      }
      status.value = items.value.length ? 'ready' : 'empty'
    } catch {
      if (id !== requestId) return
      items.value = []
      total.value = 0
      status.value = 'error'
    }
  }

  async function navigate(query) {
    const target = { path: route.path, query }
    if (router.resolve(target).fullPath === route.fullPath) {
      syncForm()
      await reload()
    } else {
      await router.push(target)
    }
  }

  function syncForm() {
    for (const field of fields) form[field] = filters.value[field] || ''
  }

  function applyFilters() {
    const query = {}
    for (const field of fields) {
      if (form[field].trim()) query[field] = form[field].trim()
    }
    return navigate(query)
  }

  function toggleTopic(value) {
    const query = { ...filters.value }
    if (query[topicField] === value) delete query[topicField]
    else query[topicField] = value
    return navigate(query)
  }

  function toggleFilter(field, value) {
    const query = { ...filters.value }
    if (!value || query[field] === value) delete query[field]
    else query[field] = value
    return navigate(query)
  }

  async function changePage(number) {
    if (number < 1 || number > totalPages.value || number === page.value) return
    const query = { ...filters.value }
    if (number > 1) query.page = String(number)
    await navigate(query)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  watch(
    () => route.query,
    () => {
      syncForm()
      reload()
    },
    { immediate: true }
  )
  onScopeDispose(() => {
    requestId++
  })

  return {
    form,
    items,
    total,
    topics,
    filters,
    filtered,
    status,
    page,
    totalPages,
    reload,
    applyFilters,
    clearFilters: () => navigate({}),
    changePage,
    toggleTopic,
    toggleFilter
  }
}
