import axios from 'axios'
import { API_BASE_URL } from '@/config/runtime'
import i18n from '@/i18n'

const AUTH_ENDPOINTS = new Set([
  '/auth/login',
  '/auth/logout',
  '/auth/register',
  '/auth/session',
  '/auth/verification-code'
])

let unauthorizedEventPending = false
let messageComponentPromise = null

function showErrorMessage(message) {
  if (!messageComponentPromise) {
    messageComponentPromise = Promise.all([
      import('element-plus/es/components/message/index'),
      import('element-plus/theme-chalk/el-message.css')
    ]).then(([module]) => module.ElMessage)
  }

  messageComponentPromise
    .then((ElMessage) => ElMessage.error(message))
    .catch(() => {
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

  if (
    Number(errorCode) >= 400 &&
    Number(errorCode) !== 401 &&
    !AUTH_ENDPOINTS.has(requestPath)
  ) {
    showErrorMessage(i18n.global.t('common.requestFailed'))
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
