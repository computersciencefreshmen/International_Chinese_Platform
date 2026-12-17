import { createApp } from 'vue'
import pinia, { useLocaleStore } from '@/stores/index'
import '@/assets/style/tailwind.css'
import '@/assets/main.scss'
import i18n from '@/i18n'

import App from './App.vue'
import router from './router'

async function bootstrap() {
  const app = createApp(App)
  app.use(pinia)
  app.use(router)
  app.use(i18n)

  const localeStore = useLocaleStore(pinia)
  await localeStore.initialize()

  app.mount('#app')
}

void bootstrap()
