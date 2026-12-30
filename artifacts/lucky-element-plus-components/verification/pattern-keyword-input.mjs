import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const field = page.locator('.pattern-keyword-input')
  const input = field.locator('input')
  const tokens = field.locator('.pattern-keyword-input__token')
  const loading = page.locator('#pattern-list .pattern-table-loading')

  await input.fill('COSU')
  await input.press('Enter')
  assert.deepEqual(await tokens.allTextContents(), ['COSU'])

  await input.evaluate((element) => {
    const event = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: new DataTransfer(),
    })
    event.clipboardData?.setData('text', 'MSK\nCOSCO\tMSC,ONE；HMM')
    element.dispatchEvent(event)
  })
  assert.deepEqual(await tokens.allTextContents(), ['COSU', 'MSK', 'COSCO', 'MSC', 'ONE', 'HMM'])

  await tokens.filter({ hasText: 'COSCO' }).click()
  assert.equal(await tokens.filter({ hasText: 'COSCO' }).count(), 0)

  await input.press('Backspace')
  assert.equal(await tokens.filter({ hasText: 'HMM' }).count(), 0)

  await field.getByRole('button', { name: '清空全部关键词' }).click()
  assert.equal(await tokens.count(), 0)

  // 草稿未提交时，查询按钮应变为“点击查询”
  const queryButton = page.locator('.pattern-filter-actions').getByRole('button', { name: /查询/ }).first()
  await input.fill('COSU')
  await page.waitForTimeout(50)
  assert.equal((await queryButton.textContent()).trim(), '点击查询', 'Draft text should switch query button label')
  await input.fill('')

  await input.fill('COSU NOPE')
  await input.press('Enter')
  assert.deepEqual(await tokens.allTextContents(), ['COSU', 'NOPE'])
  await queryButton.click()
  await loading.waitFor({ state: 'visible' })
  await loading.waitFor({ state: 'hidden' })
  assert.ok(await page.locator('.el-table__body-wrapper tbody tr').count() > 0, 'Any matching keyword should keep matching rows visible')

  // 重置：恢复默认条件并立即触发查询，同时清空关键词草稿与标签
  await page.locator('[data-workbench-anchor="list.actions.reset"]').click()
  await loading.waitFor({ state: 'hidden' })
  assert.equal(await tokens.count(), 0, 'Reset should clear keyword tokens')
  assert.equal(await input.inputValue(), '', 'Reset should clear keyword draft')
  assert.ok(await page.locator('.el-table__body-wrapper tbody tr').count() > 0, 'Reset should restore default result rows')
  const list = page.locator('#pattern-list')
  const bills = list.locator('tbody tr.el-table__row .pattern-bill-cell').getByRole('button')
  await input.fill('COSU69273')
  await queryButton.click()
  await loading.waitFor({ state: 'hidden' })
  assert.deepEqual(await bills.allTextContents(), ['COSU69273·10507'], 'Query must filter the actual list when clicking with an uncommitted draft')
  await field.getByRole('button', { name: '清空全部关键词' }).click()
  await input.fill('COSU69277 NO-MATCH-999')
  await input.press('Enter')
  await queryButton.click()
  await loading.waitFor({ state: 'hidden' })
  assert.deepEqual(await bills.allTextContents(), ['COSU69277·10511'], 'Multiple keywords must match using OR')
  await field.getByRole('button', { name: '清空全部关键词' }).click()
  await input.fill('NO-MATCH-999')
  await queryButton.click()
  await loading.waitFor({ state: 'hidden' })
  assert.equal(await bills.count(), 0, 'An unmatched keyword must show an empty result')
  await list.getByRole('button', { name: '视口预览' }).click()
  for (const version of ['baseline', 'proposal']) {
    if (version === 'proposal') {
      await list.getByRole('button', { name: '演示说明' }).click()
      const panel = page.getByRole('dialog', { name: '需求说明' })
      const header = await panel.locator('.lucky-floating-frame__header').boundingBox()
      await page.mouse.move(header.x + 40, header.y + 20)
      await page.mouse.down()
      await page.mouse.move(header.x + 40, header.y + 420, { steps: 5 })
      await page.mouse.up()
    }
    await list.getByRole('button', { name: '重置', exact: true }).click()
    await loading.waitFor({ state: 'hidden' })
    await input.fill('10507 10511')
    await input.press('Enter')
    await queryButton.click()
    await loading.waitFor({ state: 'visible' })
    await loading.waitFor({ state: 'hidden' })
    assert.deepEqual(await bills.allTextContents(), ['COSU69273·10507', 'COSU69277·10511'], `${version} must use the same fuzzy OR query`)
    await list.getByRole('button', { name: '重置', exact: true }).click()
    await loading.waitFor({ state: 'visible' })
    await loading.waitFor({ state: 'hidden' })
    assert.equal(await tokens.count(), 0, `${version} reset must clear keywords`)
    assert.ok(await bills.count() > 2, `${version} reset must restore results`)
  }
  console.log('PASS: keyword paste splitting, Enter, removal, Backspace, clear all, OR matching and reset+query')
} finally {
  await browser.close()
}
