import { expect, test } from 'playwright/test'

test.use({ timezoneId: 'Pacific/Auckland' })

test('globe and coordinate selection allow switching eclipse results between browser time and UTC', async ({ page }) => {
  const earthTextureRequests: string[] = []
  page.on('request', request => {
    if (request.url().includes('/textures/earth-blue-marble-')) earthTextureRequests.push(request.url())
  })
  await page.goto('/')

  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await expect(page.getByText('Loading Earth map…')).toBeHidden({ timeout: 15_000 })
  expect(earthTextureRequests.map(url => new URL(url).pathname)).toEqual(['/textures/earth-blue-marble-2048.png'])

  const box = await canvas.boundingBox()
  if (!box) throw new Error('The globe canvas did not have a visible bounding box.')

  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  const result = page.getByRole('region', { name: 'Next visible solar eclipse' })
  await expect(result).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Enter coordinates' }).click()
  await page.getByLabel('Latitude (° north)').fill('40.7128')
  await page.getByLabel('Longitude (° east)').fill('-74.006')
  await page.getByRole('button', { name: 'Choose this point' }).click()
  await expect(result.getByText('40.71° N, 74.01° W')).toBeVisible()
  const browserZone = result.getByText('All times shown in Pacific/Auckland.')
  await expect(browserZone).toBeVisible()
  const peak = result.locator('dd').nth(2)
  const partialPhase = result.locator('dd').nth(4)
  const browserPeak = await peak.innerText()
  const browserPartialPhase = await partialPhase.innerText()
  const utcToggle = result.getByRole('button', { name: 'Show in UTC' })
  await utcToggle.click()
  await expect(utcToggle).toHaveAttribute('aria-pressed', 'true')
  await expect(result.getByText('All times shown in UTC.')).toBeVisible()
  await expect(peak).not.toHaveText(browserPeak)
  await expect(partialPhase).not.toHaveText(browserPartialPhase)
  await page.getByRole('button', { name: 'Jump to eclipse' }).click()
  await expect(page.getByRole('main', { name: 'Eclipse time jump simulation' })).toBeVisible()
  await page.getByRole('button', { name: 'Exit simulation' }).click()
  await expect(result.getByText('All times shown in UTC.')).toBeVisible()
  await utcToggle.click()
  await expect(utcToggle).toHaveAttribute('aria-pressed', 'false')
  await expect(browserZone).toBeVisible()
  await expect(peak).toHaveText(browserPeak)
  await expect(partialPhase).toHaveText(browserPartialPhase)
})
