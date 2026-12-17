<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import LanguageToggle from '@/components/service/LanguageToggle.vue'
import logoComponent from '@/components/service/logoComponent.vue'

import RoleNavigation from './RoleNavigation.vue'

const props = defineProps({
  role: {
    type: String,
    required: true
  },
  roleLabel: {
    type: String,
    required: true
  },
  navigation: {
    type: Array,
    required: true
  },
  navigationLabel: {
    type: String,
    required: true
  },
  homePath: {
    type: String,
    required: true
  },
  profileName: {
    type: String,
    default: ''
  },
  avatarUrl: {
    type: String,
    default: ''
  },
  unreadCount: {
    type: Number,
    default: 0
  },
  isLoggingOut: {
    type: Boolean,
    default: false
  },
  showNotifications: {
    type: Boolean,
    default: true
  },
  showLogout: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['notifications', 'profile', 'logout'])
const route = useRoute()
const { t } = useI18n()
const drawerOpen = ref(false)
const drawer = ref(null)
const drawerCloseButton = ref(null)
const menuButton = ref(null)
let previousBodyOverflow = ''

const copy = computed(() => ({
  brandHome: t('shell.brandHome'),
  menu: t('shell.menu.open'),
  close: t('shell.menu.close'),
  notifications: t('shell.notifications'),
  profile: t('shell.profile'),
  logout: t('shell.logout'),
  loggingOut: t('shell.loggingOut'),
  drawer: t('shell.menu.drawer'),
  account: t('shell.account')
}))

const visibleUnread = computed(() =>
  props.unreadCount > 99 ? '99+' : String(Math.max(props.unreadCount, 0))
)

const closeDrawer = ({ restoreFocus = true } = {}) => {
  if (!drawerOpen.value) return
  drawerOpen.value = false
  if (restoreFocus) nextTick(() => menuButton.value?.focus())
}

const openDrawer = () => {
  drawerOpen.value = true
}

const handleDrawerKeydown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeDrawer()
    return
  }

  if (event.key !== 'Tab' || !drawer.value) return

  const focusable = [
    ...drawer.value.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ]
  if (focusable.length === 0) return

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

const runDrawerAction = (eventName) => {
  emit(eventName)
  closeDrawer({ restoreFocus: false })
}

watch(drawerOpen, async (isOpen) => {
  if (typeof document === 'undefined') return

  if (isOpen) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    await nextTick()
    drawerCloseButton.value?.focus()
  } else {
    document.body.style.overflow = previousBodyOverflow
  }
})

watch(
  () => route.fullPath,
  () => closeDrawer({ restoreFocus: false })
)

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = previousBodyOverflow
  }
})
</script>

<template>
  <header class="app-header" :data-role="role">
    <div class="app-header__inner">
      <RouterLink
        class="app-header__brand"
        :to="homePath"
        :aria-label="copy.brandHome"
      >
        <logoComponent />
      </RouterLink>

      <span class="app-header__role-chip">{{ roleLabel }}</span>

      <RoleNavigation
        class="app-header__desktop-navigation"
        :items="navigation"
        :label="navigationLabel"
      />

      <div class="app-header__tools">
        <LanguageToggle class="app-header__language" />

        <button
          v-if="showNotifications"
          type="button"
          class="app-header__icon-button"
          :title="copy.notifications"
          :aria-label="copy.notifications"
          @click="emit('notifications')"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path
              d="M5.5 9.5a6.5 6.5 0 0 1 13 0c0 5 2 5.5 2 6.5h-17c0-1 2-1.5 2-6.5Z"
            />
            <path d="M9.5 19a3 3 0 0 0 5 0" />
          </svg>
          <span v-if="unreadCount > 0" class="app-header__badge">
            {{ visibleUnread }}
          </span>
          <span v-if="unreadCount > 0" class="app-header__sr-only">
            {{ unreadCount }}
          </span>
        </button>

        <button
          type="button"
          class="app-header__profile"
          :title="copy.profile"
          :aria-label="`${copy.profile}: ${profileName}`"
          @click="emit('profile')"
        >
          <img v-if="avatarUrl" :src="avatarUrl" alt="" />
          <span class="app-header__profile-name">{{ profileName }}</span>
        </button>

        <button
          v-if="showLogout"
          type="button"
          class="app-header__logout"
          :disabled="isLoggingOut"
          @click="emit('logout')"
        >
          {{ isLoggingOut ? copy.loggingOut : copy.logout }}
        </button>

        <button
          ref="menuButton"
          type="button"
          class="app-header__icon-button app-header__menu-button"
          :aria-expanded="drawerOpen"
          aria-controls="app-mobile-navigation"
          :aria-label="copy.menu"
          @click="openDrawer"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="drawer-fade">
        <div
          v-if="drawerOpen"
          id="app-mobile-navigation"
          class="app-header__drawer-layer"
          @keydown="handleDrawerKeydown"
        >
          <button
            class="app-header__drawer-scrim"
            type="button"
            tabindex="-1"
            :aria-label="copy.close"
            @click="closeDrawer()"
          />
          <aside
            ref="drawer"
            class="app-header__drawer"
            role="dialog"
            aria-modal="true"
            :aria-label="copy.drawer"
          >
            <div class="app-header__drawer-heading">
              <div>
                <span>{{ roleLabel }}</span>
                <strong>{{ copy.drawer }}</strong>
              </div>
              <button
                ref="drawerCloseButton"
                type="button"
                class="app-header__icon-button"
                :aria-label="copy.close"
                @click="closeDrawer()"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <RoleNavigation
              :items="navigation"
              :label="navigationLabel"
              orientation="vertical"
              @navigate="closeDrawer({ restoreFocus: false })"
            />

            <div class="app-header__drawer-account">
              <small>{{ copy.account }}</small>
              <button type="button" @click="runDrawerAction('profile')">
                <img v-if="avatarUrl" :src="avatarUrl" alt="" />
                <span>{{ profileName }}</span>
              </button>
              <button
                v-if="showNotifications"
                type="button"
                @click="runDrawerAction('notifications')"
              >
                <span>{{ copy.notifications }}</span>
                <b v-if="unreadCount > 0">{{ visibleUnread }}</b>
              </button>
              <button
                v-if="showLogout"
                type="button"
                class="is-danger"
                :disabled="isLoggingOut"
                @click="runDrawerAction('logout')"
              >
                {{ isLoggingOut ? copy.loggingOut : copy.logout }}
              </button>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  z-index: 200;
  top: 0;
  width: 100%;
  border-bottom: 1px solid var(--color-line);
  background: rgba(255, 253, 247, 0.94);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(18px) saturate(130%);
}

.app-header__inner {
  display: flex;
  width: min(100%, 1380px);
  min-width: 0;
  min-height: var(--header-height);
  align-items: center;
  gap: var(--space-3);
  margin-inline: auto;
  padding: 8px clamp(12px, 2vw, 24px);
}

.app-header__brand {
  flex: 0 0 auto;
  min-width: 0;
  border-radius: var(--radius-sm);
  text-decoration: none;
}

.app-header__brand:focus-visible,
.app-header__icon-button:focus-visible,
.app-header__profile:focus-visible,
.app-header__logout:focus-visible,
.app-header__drawer-account button:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.app-header__role-chip {
  flex: 0 0 auto;
  border: 1px solid rgba(184, 138, 59, 0.34);
  border-radius: var(--radius-pill);
  padding: 4px 10px;
  color: #785416;
  background: rgba(184, 138, 59, 0.1);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.app-header[data-role='teacher'] .app-header__role-chip {
  color: var(--color-jade);
  border-color: rgba(47, 116, 107, 0.24);
  background: rgba(47, 116, 107, 0.07);
}

.app-header[data-role='administrator'] .app-header__role-chip {
  color: var(--color-cinnabar);
  border-color: rgba(182, 71, 56, 0.24);
  background: rgba(182, 71, 56, 0.07);
}

.app-header__desktop-navigation {
  min-width: 0;
  flex: 1;
  justify-content: center;
}

.app-header__tools {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
}

.app-header__icon-button,
.app-header__profile,
.app-header__logout {
  border: 1px solid transparent;
  color: var(--color-ink);
  background: transparent;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background var(--transition-fast),
    transform var(--transition-fast);
}

.app-header__icon-button {
  position: relative;
  display: inline-grid;
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  place-items: center;
  border-color: var(--color-line);
  border-radius: var(--radius-sm);
}

.app-header__icon-button:hover,
.app-header__profile:hover {
  border-color: rgba(47, 116, 107, 0.32);
  background: rgba(47, 116, 107, 0.08);
}

.app-header__icon-button svg {
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.app-header__badge {
  position: absolute;
  top: -5px;
  right: -6px;
  display: grid;
  min-width: 20px;
  min-height: 20px;
  place-items: center;
  border: 2px solid var(--color-surface);
  border-radius: var(--radius-pill);
  padding-inline: 5px;
  color: var(--color-surface);
  background: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1;
}

.app-header__profile {
  display: flex;
  min-width: 44px;
  max-width: 140px;
  min-height: 44px;
  align-items: center;
  gap: 8px;
  border-radius: var(--radius-pill);
  padding: 3px 10px 3px 3px;
}

.app-header__profile img,
.app-header__drawer-account img {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  object-fit: cover;
  background: var(--color-paper);
}

.app-header__profile-name {
  overflow: hidden;
  font-size: 0.86rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-header__logout {
  min-height: 44px;
  border-color: rgba(182, 71, 56, 0.22);
  border-radius: var(--radius-sm);
  padding: 8px 12px;
  color: var(--color-cinnabar);
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
}

.app-header__logout:hover {
  border-color: rgba(182, 71, 56, 0.42);
  background: var(--color-danger-soft);
}

.app-header__logout:disabled,
.app-header__drawer-account button:disabled {
  cursor: wait;
  opacity: 0.55;
}

.app-header__menu-button {
  display: none;
}

.app-header__drawer-layer {
  position: fixed;
  z-index: 2000;
  inset: 0;
}

.app-header__drawer-scrim {
  position: absolute;
  inset: 0;
  width: 100%;
  border: 0;
  background: rgba(16, 42, 47, 0.42);
  backdrop-filter: blur(3px);
}

.app-header__drawer {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  width: min(88vw, 380px);
  height: 100%;
  flex-direction: column;
  overflow-y: auto;
  border-left: 1px solid var(--color-line);
  padding: var(--space-5);
  color: var(--color-ink);
  background:
    linear-gradient(rgba(255, 253, 247, 0.98), rgba(255, 253, 247, 0.98)),
    repeating-linear-gradient(
      90deg,
      transparent 0 31px,
      rgba(16, 42, 47, 0.04) 31px 32px
    );
  box-shadow: var(--shadow-lg);
}

.app-header__drawer-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-8);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-line);
}

.app-header__drawer-heading div {
  display: grid;
  gap: 2px;
}

.app-header__drawer-heading span,
.app-header__drawer-account small {
  color: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.app-header__drawer-heading strong {
  font-family: var(--font-display);
  font-size: 1.25rem;
}

.app-header__drawer-account {
  display: grid;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-8);
}

.app-header__drawer-account button {
  display: flex;
  width: 100%;
  min-height: 48px;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-sm);
  padding: 6px 12px;
  color: var(--color-ink);
  background: var(--color-paper);
  font-weight: 700;
  text-align: left;
}

.app-header__drawer-account button:hover {
  border-color: rgba(47, 116, 107, 0.36);
  background: var(--color-success-soft);
}

.app-header__drawer-account button.is-danger {
  justify-content: center;
  border-color: rgba(182, 71, 56, 0.3);
  color: var(--color-cinnabar);
  background: var(--color-danger-soft);
}

.app-header__drawer-account b {
  min-width: 24px;
  border-radius: var(--radius-pill);
  padding: 2px 6px;
  color: var(--color-surface);
  background: var(--color-cinnabar);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  text-align: center;
}

.app-header__sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity var(--transition-base);
}

.drawer-fade-enter-active .app-header__drawer,
.drawer-fade-leave-active .app-header__drawer {
  transition: transform var(--transition-base);
}

.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}

.drawer-fade-enter-from .app-header__drawer,
.drawer-fade-leave-to .app-header__drawer {
  transform: translateX(100%);
}

@media (max-width: 1200px) {
  .app-header__profile-name,
  .app-header__logout {
    display: none;
  }

  .app-header__profile {
    padding: 3px;
  }

  .app-header__desktop-navigation {
    display: none;
  }

  .app-header__menu-button {
    display: inline-grid;
  }

  .app-header__tools {
    margin-left: auto;
  }
}

@media (max-width: 720px) {
  .app-header__role-chip {
    display: none;
  }
}

@media (max-width: 560px) {
  .app-header__inner {
    gap: 4px;
    padding-inline: 8px;
  }

  .app-header__profile {
    display: none;
  }
}
</style>
