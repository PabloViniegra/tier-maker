import { expect, test } from '@playwright/test'
import { E2E_IMAGE_URL, E2E_ITEM_LABEL, E2E_OWNER_TITLE } from './test-data'

test.use({ storageState: 'playwright/.auth/user.json' })

const fixtureImage = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
)

test('owners can move an item and recover the saved placement', async ({
  page,
}) => {
  const tierId = process.env.E2E_OWNER_TIER_ID
  if (!tierId) throw new Error('E2E_OWNER_TIER_ID is not available')

  await page.route(E2E_IMAGE_URL, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: fixtureImage,
    })
  )
  await page.goto(`/dashboard/tier-lists/${tierId}`)
  await expect(
    page.getByRole('heading', { name: E2E_OWNER_TITLE })
  ).toBeVisible()

  const target = page.getByRole('list', { name: 'S tier items' })
  await page
    .getByRole('button', { name: E2E_ITEM_LABEL })
    .dragTo(target, { steps: 10 })
  await expect(target.getByRole('img', { name: E2E_ITEM_LABEL })).toBeVisible()
  await expect(
    page.getByRole('status').filter({ hasText: /^Saved$/ })
  ).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('list', { name: 'S tier items' }).getByRole('img', {
      name: E2E_ITEM_LABEL,
    })
  ).toBeVisible()
  await expect(page.getByRole('button', { name: E2E_ITEM_LABEL })).toHaveCount(
    1
  )
})

test('owners can reorder tiers and recover the saved order', async ({
  page,
}) => {
  const tierId = process.env.E2E_OWNER_TIER_ID
  if (!tierId) throw new Error('E2E_OWNER_TIER_ID is not available')

  await page.route(E2E_IMAGE_URL, (route) =>
    route.fulfill({ contentType: 'image/png', body: fixtureImage })
  )
  const editPath = `/dashboard/tier-lists/${tierId}/edit`
  await page.goto(editPath)

  const board = page.getByRole('region', { name: 'Tier list board' })
  const tiers = board.getByRole('list')
  const handles = board.getByRole('button', { name: /^Reorder / })
  const first = handles.nth(0)
  const second = handles.nth(1)
  await expect(handles).toHaveCount(2)
  const readOrder = () =>
    tiers.evaluateAll((lists) =>
      lists.map((list) => list.getAttribute('aria-label'))
    )
  const initialOrder = await readOrder()
  expect(initialOrder).toEqual(
    expect.arrayContaining(['S tier items', 'A tier items'])
  )
  const reversedOrder = [...initialOrder].reverse()

  await first.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  await expect.poll(readOrder).toEqual(initialOrder)
  await expect(first).toBeFocused()

  await first.dragTo(second, { steps: 10 })
  await expect.poll(readOrder).toEqual(reversedOrder)

  await page.getByRole('button', { name: 'Save tier list' }).click()
  await expect(page).toHaveURL('/dashboard/tier-lists')
  await page.goto(editPath)
  await expect.poll(readOrder).toEqual(reversedOrder)
})
