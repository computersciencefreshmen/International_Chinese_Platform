import axios from 'axios'
import 'element-plus/theme-chalk/el-message.css'
import { API_BASE_URL } from '@/config/runtime'
import i18n from '@/i18n'

const AUTH_ENDPOINTS = new Set([
  '/auth/login',
  '/auth/logout',
  '/auth/register',
  '/auth/session',
  '/auth/verification-code'
])

const PUBLIC_DIRECTORY_GET_PATTERN =
  /^\/(?:courses|teachers)(?:\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$/i

const CJK_PATTERN = /[\u4e00-\u9fff]/
const HANDLED_4XX_STATUSES = new Set([400, 403, 404, 409, 422])

let unauthorizedEventPending = false
let messageComponentPromise = null

function resolveCurrentLocale() {
  return i18n?.global?.locale?.value === 'zh' ? 'zh' : 'en'
}

function getDefaultRequestErrorMessage() {
  if (i18n?.global?.te?.('common.requestFailed')) {
    return i18n.global.t('common.requestFailed')
  }
  return resolveCurrentLocale() === 'zh'
    ? '请求未能完成，请稍后重试。'
    : 'The request could not be completed. Please try again.'
}

export function extractErrorMessage(
  error,
  fallback = getDefaultRequestErrorMessage()
) {
  const responseData = error?.response?.data ?? error?.data
  const message = responseData?.msg || error?.message
  return typeof message === 'string' && message.trim()
    ? message.trim()
    : fallback
}

export function extractApiError(error, fallbackMessage) {
  const defaultFallback = fallbackMessage || getDefaultRequestErrorMessage()
  const responseData = error?.response?.data ?? error?.data
  const status = Number(
    error?.response?.status ?? error?.status ?? responseData?.code
  )
  const rawMessage =
    responseData?.msg || responseData?.message || error?.message || ''
  const serverMsg = typeof rawMessage === 'string' ? rawMessage.trim() : ''
  const locale = resolveCurrentLocale()

  if (
    !error?.response &&
    (error?.isNetworkError || /network error/i.test(serverMsg))
  ) {
    return (
      fallbackMessage ||
      (locale === 'zh'
        ? '网络连接异常，请检查网络后重试。'
        : 'Network unavailable. Please check your connection and try again.')
    )
  }

  if (status === 429) {
    if (locale === 'zh') {
      return serverMsg || '操作过于频繁，请稍候片刻再试。'
    }
    return serverMsg && !CJK_PATTERN.test(serverMsg)
      ? serverMsg
      : 'Too many requests. Please wait a moment and try again.'
  }

  if (status === 409) {
    if (locale === 'zh' && serverMsg) return serverMsg
    if (serverMsg && !CJK_PATTERN.test(serverMsg)) return serverMsg
    if (/未通过平台认证|unverified|not verified/i.test(serverMsg)) {
      return 'This teacher has not completed platform verification yet.'
    }
    if (/冲突|overlap|occupied|busy|预约|时间/i.test(serverMsg)) {
      return 'The selected time slot conflicts with another schedule. Please choose another time.'
    }
    if (/截止|deadline|closed|已关闭/i.test(serverMsg)) {
      return 'This action is no longer available because the deadline or window has closed.'
    }
    return defaultFallback
  }

  if (status === 403) {
    if (locale === 'zh' && serverMsg) return serverMsg
    if (serverMsg && !CJK_PATTERN.test(serverMsg)) return serverMsg
    return (
      fallbackMessage || 'You do not have permission to perform this action.'
    )
  }

  if (status === 404) {
    if (locale === 'zh' && serverMsg) return serverMsg
    if (serverMsg && !CJK_PATTERN.test(serverMsg)) return serverMsg
    return fallbackMessage || 'The requested resource could not be found.'
  }

  if (status >= 500) {
    return defaultFallback
  }

  if (serverMsg && (locale === 'zh' || !CJK_PATTERN.test(serverMsg))) {
    return serverMsg
  }

  return defaultFallback
}

function isPublicDirectoryRequest(config, requestPath) {
  const method = String(config?.method || 'GET').toUpperCase()
  if (method !== 'GET' || !PUBLIC_DIRECTORY_GET_PATTERN.test(requestPath)) {
    return false
  }
  let inlineStatus = null
  try {
    inlineStatus = new URL(
      String(config?.url || ''),
      'http://localhost'
    ).searchParams.get('status')
  } catch {
    inlineStatus = null
  }
  const statusParam = config?.params?.status ?? inlineStatus
  return !statusParam || statusParam === 'published'
}

function showErrorMessage(message) {
  if (!messageComponentPromise) {
    messageComponentPromise =
      import('element-plus/es/components/message/index').then(
        (module) => module.ElMessage
      )
  }

  messageComponentPromise
    .then((ElMessage) => ElMessage.error(message))
    .catch(() => {
      messageComponentPromise = null
      console.error(message)
    })
}

const instance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true
})

// 请求拦截器
instance.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {}

    if (typeof FormData === 'undefined' || !(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json'
    }

    if (typeof config.url === 'string') {
      if (/^https?:\/\//i.test(config.url)) {
        config.baseURL = undefined
        config.withCredentials = false
      } else if (!config.url.startsWith('/')) {
        config.url = '/' + config.url
      }
    }

    return config
  },
  (error) => Promise.reject(error)
)

// 统一错误处理
function handleErrorResponse(error) {
  const responseData = error?.response?.data ?? error?.data
  const errorCode =
    responseData?.code ?? error?.response?.status ?? error?.status
  const requestPath = String(error?.config?.url || '').split('?')[0]

  if (!error?.response && typeof window !== 'undefined') {
    error.isNetworkError = true
    window.dispatchEvent(
      new CustomEvent('network:unavailable', {
        detail: { requestPath }
      })
    )
  }

  if (
    Number(errorCode) === 401 &&
    !AUTH_ENDPOINTS.has(requestPath) &&
    !isPublicDirectoryRequest(error?.config, requestPath) &&
    !unauthorizedEventPending &&
    typeof window !== 'undefined'
  ) {
    unauthorizedEventPending = true
    window.dispatchEvent(
      new CustomEvent('auth:unauthorized', {
        detail: { reason: 'expired', requestPath }
      })
    )
    window.setTimeout(() => {
      unauthorizedEventPending = false
    }, 0)
  }

  const httpStatus = Number(error?.response?.status ?? error?.status)
  const effectiveStatus =
    Number.isFinite(httpStatus) && httpStatus > 0
      ? httpStatus
      : Number(errorCode)
  const suppressGlobalError = error?.config?.suppressGlobalError === true
  const isNetworkFailure = !error?.response
  const isHandledClientError =
    Number.isFinite(effectiveStatus) &&
    effectiveStatus >= 400 &&
    effectiveStatus < 500 &&
    effectiveStatus !== 429 &&
    (effectiveStatus === 401 || HANDLED_4XX_STATUSES.has(effectiveStatus))
  const shouldShowGlobalError =
    !suppressGlobalError &&
    !AUTH_ENDPOINTS.has(requestPath) &&
    !isHandledClientError &&
    (isNetworkFailure ||
      effectiveStatus === 429 ||
      (Number.isFinite(effectiveStatus) && effectiveStatus >= 500))

  if (shouldShowGlobalError) {
    showErrorMessage(getDefaultRequestErrorMessage())
    error.messageShown = true
  }

  return Promise.reject(error)
}

// 统一成功响应处理
function handleSuccessResponse(response) {
  if (response.status >= 200 && response.status < 300) {
    return response
  }

  return handleErrorResponse(response)
}

// 响应拦截器
instance.interceptors.response.use(
  (response) => handleSuccessResponse(response),
  (error) => {
    return handleErrorResponse(error)
  }
)

export default instance
