import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'

function ensureMeta(selector, attributes) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, value)
    })
    document.head.appendChild(element)
  }
  return element
}

export function usePublicMeta(titleKey, descriptionKey) {
  const { t, locale } = useI18n()

  watchEffect(() => {
    if (typeof document === 'undefined') return

    const title = t(titleKey)
    const description = t(descriptionKey)
    const brand = t('public.brand.name')

    document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : 'en'
    document.title = title === brand ? title : `${title} · ${brand}`

    ensureMeta('meta[name="description"]', {
      name: 'description'
    }).setAttribute('content', description)
    ensureMeta('meta[property="og:title"]', {
      property: 'og:title'
    }).setAttribute('content', document.title)
    ensureMeta('meta[property="og:description"]', {
      property: 'og:description'
    }).setAttribute('content', description)
  })
}
