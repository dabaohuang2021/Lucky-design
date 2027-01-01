import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
  const base = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
  const page = await context.newPage()
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('migration-test-initialized')) {
      sessionStorage.setItem('lucky-review-statuses-v2', JSON.stringify({ customer: 'completed', merge: 'closed' }))
      sessionStorage.setItem('lucky-review-priorities-v2', JSON.stringify({ 'receipt-actions': 'P3' }))
      sessionStorage.setItem('migration-test-initialized', 'yes')
    }
  })
  const open = async target => {
    await target.goto(`${base}/#patterns`, { waitUntil: 'networkidle' })
    const list = target.locator('#pattern-list')
    await list.getByRole('button', { name: '视口预览', exact: true }).click()
    await list.getByRole('button', { name: '演示说明', exact: true }).click()
    return target.getByRole('dialog', { name: '需求说明' })
  }
  let panel = await open(page)
  assert.match(await panel.locator('[data-requirement-id="mail-preview"] .review-requirements__status').innerText(), /进行中/)
  const history = panel.getByRole('button', { name: '查看已完成 / 已关闭需求（20）', exact: true })
  await history.click()
  assert.match(await panel.locator('[data-requirement-id="mail-extraction"] .review-requirements__status').innerText(), /已完成/)
  assert.match(await panel.locator('[data-requirement-id="mail-extraction"] .review-requirements__priority').innerText(), /P2/)
  assert.match(await panel.locator('[data-requirement-id="customer"] .review-requirements__status').innerText(), /已完成/)
  assert.match(await panel.locator('[data-requirement-id="merge"] .review-requirements__status').innerText(), /已关闭/)
  assert.match(await panel.locator('[data-requirement-id="receipt-actions"] .review-requirements__priority').innerText(), /P3/)
  await page.goto(`${base}/?review=list#pattern-detail`, { waitUntil: 'networkidle' })
  await history.click({ timeout: 5000 })
  assert.match(await panel.locator('[data-requirement-id="customer"] .review-requirements__status').innerText(), /已完成/)
  assert.match(await panel.locator('[data-requirement-id="merge"] .review-requirements__status').innerText(), /已关闭/)
  assert.match(await panel.locator('[data-requirement-id="receipt-actions"] .review-requirements__priority').innerText(), /P3/)
  await panel.locator('[data-requirement-id="customer"] .review-requirements__status').click()
  await page.locator('.review-status-menu:visible').getByRole('menuitem', { name: '已关闭', exact: true }).click()
  await panel.locator('[data-requirement-id="receipt-actions"] .review-requirements__priority').click()
  await page.locator('.review-priority-menu:visible').getByRole('menuitem', { name: 'P1', exact: true }).click()
  await page.close()
  const reopened = await context.newPage()
  panel = await open(reopened)
  await panel.getByRole('button', { name: '查看已完成 / 已关闭需求（20）', exact: true }).click()
  assert.match(await panel.locator('[data-requirement-id="customer"] .review-requirements__status').innerText(), /已关闭/)
  assert.match(await panel.locator('[data-requirement-id="merge"] .review-requirements__status').innerText(), /已关闭/)
  assert.match(await panel.locator('[data-requirement-id="receipt-actions"] .review-requirements__priority').innerText(), /P1/)
  console.log('PASS: session data migrates and edited status/priority survive closing and reopening the tab')
  await context.close()
} finally { await browser.close() }
