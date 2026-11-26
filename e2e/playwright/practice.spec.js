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
