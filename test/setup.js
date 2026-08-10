import { afterEach } from 'vitest'
import { config } from '@vue/test-utils'

afterEach(() => {
  document.body.innerHTML = ''
  window.localStorage.clear()
})

config.global.stubs = {
  transition: false,
  'transition-group': false
}

if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false
    }
  })
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
