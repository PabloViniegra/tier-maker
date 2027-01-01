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

async function openWrappedTier(page: Page, count: number) {
  await page.setViewportSize({ width: 390, height: 900 })
  await openPublicFill(page)
  await page.getByRole('button', { name: 'Accept' }).click({ force: true })
  const labels = Array.from(
    { length: count },
    (_, index) => `Ranking card ${index + 1}`
  )

  for (const label of labels) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await page.getByRole('menuitem', { name: /^S tier/ }).click()
    await page.getByRole('menu').waitFor({ state: 'hidden' })
  }

  const target = page.getByRole('list', { name: 'S tier items' })
  return { target, tiles: target.getByTestId('row-item'), labels }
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
  const marker = page
    .getByRole('region', { name: 'Tier list board' })
    .getByTestId('tier-drop-indicator')
  await expect(marker).toBeVisible()
  await expect(item).toHaveCSS('opacity', '0')
  await page.keyboard.press('Space')
  await expect(placed).toHaveCount(1)
  await expect(marker).toHaveCount(0)

  await item.focus()
  await page.keyboard.press('Delete')
  await expect(placed).toHaveCount(0)
  await expect(item).toBeFocused()

  await page.getByRole('button', { name: 'Undo last move' }).click()
  await expect(placed).toHaveCount(1)
})

test('a wrapped tier previews the exact insertion point before a drop', async ({
  page,
}) => {
  const { target, tiles, labels } = await openWrappedTier(page, 6)
  const first = await tiles.first().boundingBox()
  const last = await tiles.last().boundingBox()
  if (!first || !last) throw new Error('The tier has missing tiles')
  expect(last.y).toBeGreaterThan(first.y)

  const lifted = tiles.filter({
    has: page.getByRole('img', { name: labels[0] }),
  })
  await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2)
  await page.mouse.down()
  await page.mouse.move(
    first.x + first.width / 2 + 12,
    first.y + first.height / 2,
    { steps: 4 }
  )
  await expect(lifted).toHaveCSS('position', 'fixed')

  const remaining = await tiles.evaluateAll((elements) =>
    elements
      .filter((element) => getComputedStyle(element).position !== 'fixed')
      .map((element) => ({
        label: element.querySelector('img')?.alt,
        y: element.getBoundingClientRect().top,
      }))
  )
  const index = remaining.findIndex((tile) => tile.y > remaining[0].y)
  expect(index).toBeGreaterThan(0)
  const anchor = tiles.filter({
    has: page.getByRole('img', { name: remaining[index].label, exact: true }),
  })
  const box = await anchor.boundingBox()
  if (!box) throw new Error('The insertion anchor has no box')
  await page.mouse.move(box.x + 8, box.y + box.height / 2, { steps: 12 })
  await expect(anchor.getByTestId('tier-drop-indicator')).toBeVisible()
  await page.mouse.up()

  const expected = labels.slice(1)
  expected.splice(index, 0, labels[0])
  await expect(target.getByRole('img')).toHaveCount(expected.length)
  await expect
    .poll(() =>
      target
        .getByRole('img')
        .evaluateAll((images) =>
          images.map((image) => image.getAttribute('alt'))
        )
    )
    .toEqual(expected)
  await expect(page.getByTestId('tier-drop-indicator')).toHaveCount(0)

  const moved = await lifted.boundingBox()
  const head = await tiles.first().boundingBox()
  if (!moved || !head) throw new Error('The reordered tier has missing tiles')

  await page.mouse.move(moved.x + moved.width / 2, moved.y + moved.height / 2)
  await page.mouse.down()
  await page.mouse.move(head.x + 8, head.y + head.height / 2)
  await expect(tiles.first().getByTestId('tier-drop-indicator')).toBeVisible()
  await page.mouse.up()
  await expect(tiles.first().getByRole('img')).toHaveAccessibleName(labels[0])
})

test('a short drag on the only tile on the last line preserves its position', async ({
  page,
}) => {
  const { target, tiles, labels } = await openWrappedTier(page, 4)
  const previous = await tiles.nth(2).boundingBox()
  const last = await tiles.last().boundingBox()
  if (!previous || !last) throw new Error('The tier has missing tiles')
  expect(last.y).toBeGreaterThan(previous.y)

  const x = last.x + 10
  const y = last.y + last.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 7, y)
  await expect(tiles.last()).toHaveCSS('position', 'fixed')
  await expect(target.locator('[data-rfd-placeholder-context-id]')).toHaveCSS(
    'outline-style',
    'dashed'
  )
  await page.mouse.up()

  await expect(
    page.getByRole('menu', { name: `Move ${labels[3]}` })
  ).toBeVisible()
  await expect(target.getByRole('img')).toHaveCount(labels.length)
  await expect(tiles.last().getByRole('img')).toHaveAccessibleName(labels[3])
})

test('the insertion guide stays at the end of the pointed line across a wrap boundary', async ({
  page,
}) => {
  const { tiles, labels } = await openWrappedTier(page, 5)
  const firstLineEnd = tiles.nth(2)
  const last = await tiles.last().boundingBox()
  const edge = await firstLineEnd.boundingBox()
  if (!last || !edge) throw new Error('The tier has missing tiles')
  expect(last.y).toBeGreaterThan(edge.y)

  await page.mouse.move(last.x + 15, last.y + 25)
  await page.mouse.down()
  await page.mouse.move(last.x + 27, last.y + 25, { steps: 3 })
  await expect(tiles.last()).toHaveCSS('position', 'fixed')
  await page.mouse.move(edge.x + edge.width - 8, edge.y + edge.height / 2, {
    steps: 12,
  })
  const guide = firstLineEnd.getByTestId('tier-drop-indicator')
  await expect(guide).toBeVisible()
  const guideBox = await guide.boundingBox()
  expect(guideBox?.x).toBeGreaterThan(edge.x + edge.width / 2)

  const secondLineStart = tiles.nth(3)
  const secondLine = await secondLineStart.boundingBox()
  if (!secondLine) throw new Error('The next line has no insertion anchor')
  await page.mouse.move(secondLine.x + 8, secondLine.y + secondLine.height / 2)
  await expect(secondLineStart.getByTestId('tier-drop-indicator')).toBeVisible()
  await page.mouse.move(edge.x + edge.width - 8, edge.y + edge.height / 2)
  await expect(guide).toBeVisible()
  await page.mouse.up()

  await expect(tiles.nth(3).getByRole('img')).toHaveAccessibleName(labels[4])
  await expect(tiles.last().getByRole('img')).toHaveAccessibleName(labels[3])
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
