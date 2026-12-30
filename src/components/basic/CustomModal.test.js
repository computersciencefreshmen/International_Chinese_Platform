import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import CustomModal from './CustomModal.vue'

function mountModal(props = {}) {
  const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
      en: {
        modal: {
          cancel: 'Cancel',
          confirm: 'Confirm',
          defaultTitle: 'Notice'
        }
      }
    }
  })

  return mount(CustomModal, {
    attachTo: document.body,
    props: {
      isVisible: false,
      ...props
    },
    slots: {
      title: 'Confirm action',
      content: '<p>Modal body</p>'
    },
    global: {
      plugins: [i18n]
    }
  })
}

describe('CustomModal', () => {
  it('closes on Escape and backdrop click when cancel is enabled', async () => {
    const wrapper = mountModal()
    await wrapper.setProps({ isVisible: true })
    await nextTick()

    await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Escape' })
    await wrapper.find('.modal-backdrop').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(2)
    wrapper.unmount()
  })

  it('blocks Escape and backdrop dismissal when cancelDisabled is true', async () => {
    const wrapper = mountModal({ cancelDisabled: true })
    await wrapper.setProps({ isVisible: true })
    await nextTick()

    await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Escape' })
    await wrapper.find('.modal-backdrop').trigger('click')

    expect(wrapper.emitted('close')).toBeUndefined()
    wrapper.unmount()
  })

  it('traps Tab focus inside the dialog including when focus is on the container', async () => {
    const wrapper = mountModal()
    await wrapper.setProps({ isVisible: true })
    await nextTick()

    const dialog = wrapper.find('[role="dialog"]').element
    const buttons = wrapper.findAll('button')
    const firstButton = buttons[0].element
    const lastButton = buttons[buttons.length - 1].element

    dialog.focus()
    await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(firstButton)

    dialog.focus()
    await wrapper
      .find('[role="dialog"]')
      .trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(lastButton)

    lastButton.focus()
    await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(firstButton)

    firstButton.focus()
    await wrapper
      .find('[role="dialog"]')
      .trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(lastButton)

    wrapper.unmount()
  })

  it('locks body scroll while visible and restores it on unmount', async () => {
    document.body.style.overflow = 'auto'
    const wrapper = mountModal()

    await wrapper.setProps({ isVisible: true })
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')

    wrapper.unmount()
    expect(document.body.style.overflow).toBe('auto')
  })
})
