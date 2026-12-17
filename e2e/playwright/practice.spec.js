import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('anonymous practice gives feedback, reviews phrases and remembers completed scenes', async ({
  page
}) => {
  await page.route('**/api/v1/auth/session', (route) =>
    route.fulfill({ status: 401, json: { code: 401 } })
  )
  await page.goto('/practice')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await page.getByRole('button', { name: /现在几点/ }).click()
  await expect(page.getByRole('status')).toContainText('Try another response')
  await page.getByRole('button', { name: /请给我一杯茶/ }).click()
  await expect(page.getByRole('status')).toContainText('Qǐng gěi wǒ')
  await page.getByRole('button', { name: 'Next question' }).click()
  await page.getByRole('button', { name: /我要热的/ }).click()
  await page.getByRole('button', { name: 'Next question' }).click()
  await page.getByRole('button', { name: /请结账/ }).click()
  await page.getByRole('button', { name: 'Review phrases' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your phrasebook' })
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByText('1 of 3 scenes completed on this device')
  ).toBeVisible()
  await page.getByRole('button', { name: /Taking the metro/ }).click()
  await page.getByRole('button', { name: 'ZH', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: '请向路人询问地铁站的位置。' })
  ).toBeVisible()
})

test('practice studio supports pinyin toggle, conversion CTAs, a11y, and 360/1440 zero overflow', async ({
  page
}) => {
  const runtimeErrors = []
  page.on('pageerror', (err) => runtimeErrors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (
      msg.type() === 'error' &&
      !msg.text().includes('status of 401 (Unauthorized)')
    ) {
      runtimeErrors.push(`console.error: ${msg.text()}`)
    }
  })
  page.on('response', (res) => {
    if (res.status() >= 500) {
      runtimeErrors.push(`5xx: ${res.status()} ${res.url()}`)
    }
  })

  await page.addInitScript(() => {
    window.localStorage.setItem('lang', 'en')
  })
  await page.route('**/api/v1/auth/session', (route) =>
    route.fulfill({ status: 401, json: { code: 401 } })
  )

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/practice')

  const pinyinToggle = page.getByRole('button', { name: 'Pinyin & tones: On' })
  await expect(pinyinToggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('ruby rt')).toBeVisible()

  await page.getByRole('button', { name: /请给我一杯茶/ }).click()
  await expect(page.locator('.feedback-pinyin')).toBeVisible()
  await expect(page.locator('.tone-guide')).toBeVisible()
  await expect(page.getByText('Grammar & usage')).toBeVisible()

  await pinyinToggle.click()
  await expect(
    page.getByRole('button', { name: 'Pinyin & tones: Off' })
  ).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('ruby rt')).toHaveCount(0)
  await expect(page.locator('.feedback-pinyin')).toHaveCount(0)

  await page.getByRole('button', { name: 'Next question' }).click()
  await page.getByRole('button', { name: /我要热的/ }).click()
  await page.getByRole('button', { name: 'Next question' }).click()
  await page.getByRole('button', { name: /请结账/ }).click()
  await expect(page.getByText('Cultural note')).toBeVisible()
  await page.getByRole('button', { name: 'Review phrases' }).click()

  const workspaceCta = page.getByRole('link', {
    name: /Continue in Student AI Practice/
  })
  await expect(workspaceCta).toBeVisible()
  await expect(workspaceCta).toHaveAttribute(
    'href',
    /\/login\?redirect=.*student.*chatTurn/
  )
  await expect(
    page.getByRole('link', { name: 'Explore Certified Tutors' })
  ).toHaveAttribute('href', '/teachers')

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 360, height: 800 }
  ]) {
    await page.setViewportSize(viewport)
    const overflow = await page.evaluate(() => ({
      rootScroll: document.documentElement.scrollWidth,
      rootClient: document.documentElement.clientWidth
    }))
    expect(overflow.rootScroll).toBeLessThanOrEqual(overflow.rootClient + 1)

    const axe = await new AxeBuilder({ page })
      .include('#app')
      .exclude('.vue-devtools__anchor-btn')
      .analyze()
    expect(
      axe.violations.filter((v) => ['serious', 'critical'].includes(v.impact))
    ).toEqual([])
  }

  expect(runtimeErrors).toEqual([])
})
