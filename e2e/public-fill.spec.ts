import { expect, test, type Page } from '@playwright/test'
import { E2E_ITEM_LABEL } from './test-data'

const fixtureImage = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
)

async function openPublicFill(page: Page) {
  const slug = process.env.E2E_PUBLIC_SLUG
  if (!slug) throw new Error('E2E_PUBLIC_SLUG is not available')

  await page.route(
    'https://playwright.public.blob.vercel-storage.com/**',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: fixtureImage,
      })
  )
  await page.goto(`/explore/${slug}`)
  await expect(
    page.getByRole('status').filter({ hasText: 'Ready to edit' })
  ).toBeVisible()
}

test('anonymous visitors can place an item and keep it after a reload', async ({
  page,
}) => {
  await openPublicFill(page)
  await page.getByRole('button', { name: 'Accept' }).click({ force: true })
  expect(
    await page.evaluate(() => localStorage.getItem('cookie-consent'))
  ).toBe('accepted')

  const target = page.getByRole('list', { name: 'S tier items' })
  const source = page.getByRole('button', { name: E2E_ITEM_LABEL })
  await source.dragTo(target, { steps: 10 })
  await expect(target.getByRole('img', { name: E2E_ITEM_LABEL })).toBeVisible()
  await expect(
    page.getByRole('status').filter({ hasText: 'Saved on this device' })
  ).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('list', { name: 'S tier items' }).getByRole('img', {
      name: E2E_ITEM_LABEL,
    })
  ).toBeVisible()
})

test('keyboard users can place an item, return it with Delete and undo', async ({
  page,
}) => {
  await openPublicFill(page)

  const item = page.getByRole('button', { name: E2E_ITEM_LABEL })
  const placed = page.getByTestId('row-item')
  await item.focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  await expect(placed).toHaveCount(1)

  await item.focus()
  await page.keyboard.press('Delete')
  await expect(placed).toHaveCount(0)
  await expect(item).toBeFocused()

  await page.getByRole('button', { name: 'Undo last move' }).click()
  await expect(placed).toHaveCount(1)
})

test('items can be moved from the menu with a click, a slow tap or Enter', async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()
  await openPublicFill(page)
  await page.getByRole('button', { name: 'Accept' }).click({ force: true })

  const item = page.getByRole('button', { name: E2E_ITEM_LABEL })
  const placed = page.getByTestId('row-item')

  await item.click()
  await page.getByRole('menuitem', { name: /^S tier/ }).click()
  await expect(placed).toHaveCount(1)
  await expect(item).toBeFocused()

  const box = await item.boundingBox()
  if (!box) throw new Error('The placed item has no box')
  const touch = await context.newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + 40, y: box.y + 40 }],
  })
  await page.waitForTimeout(400)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await page.getByRole('menuitem', { name: 'Items to place' }).click()
  await expect(placed).toHaveCount(0)

  await expect(item).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem').first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(placed).toHaveCount(1)
  await context.close()
})
