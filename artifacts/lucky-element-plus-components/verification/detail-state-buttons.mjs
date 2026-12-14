import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const expected = {
  待处理: ['处理'],
  待生成预览件: ['提交船公司', '提交预览件', '保存草稿'],
  待提交船公司: ['提交预览件', '保存草稿'],
  预览件提交异常: ['提交预览件', '保存草稿'],
  预览件对比异常: ['强制提交船司', '提交船公司', '提交预览件', '保存草稿'],
  提交船公司异常: ['提交船公司', '提交预览件', '保存草稿'],
  草稿异常: [],
  COPY件异常: ['提交船公司', '提交预览件', '保存草稿'],
  提交预览件中: [],
  提交船公司中: ['保存草稿'],
  已提交船公司: [], 草稿已出: [], VC已出: [], 已关闭: [],
}
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1917, height: 1315 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  await list.getByRole('button', { name: '视口预览', exact: true }).click()
  await list.locator('.el-pagination__sizes .el-select').click()
  await page.getByRole('option', { name: '50条/页', exact: true }).click()
  const rows = list.locator('tbody tr.el-table__row')
  const statusIndex = await list.getByRole('columnheader', { name: '委托状态', exact: true }).evaluate(el => el.cellIndex)
  const checked = new Set()
  for (let i = 0; i < await rows.count(); i++) {
    const row = rows.nth(i)
    const label = (await row.locator('td').nth(statusIndex).locator('.el-tag').first().innerText()).trim()
    if (checked.has(label)) continue
    const listMenu = page.locator('.receipt-actions-menu:visible')
    let actions = []
    if (expected[label].includes('保存草稿')) {
      await row.getByRole('button', { name: '更多操作', exact: true }).click()
      await listMenu.waitFor()
      await listMenu.evaluate(async el => { await Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {}))) })
      actions = await listMenu.getByRole('menuitem').allTextContents()
      await listMenu.getByRole('menuitem').first().focus()
      await page.keyboard.press('Escape')
      await listMenu.waitFor({ state: 'hidden' })
    }
    await row.locator('.pattern-bill-cell .pattern-cell-action').click()
    const detail = page.locator('.bill-detail-preview')
    const buttons = detail.locator('.bill-detail-actions__buttons button:not(.bill-detail-save-more)')
    assert.deepEqual((await buttons.allTextContents()).map(s => s.trim()), expected[label], label)
    const more = detail.getByRole('button', { name: '更多委托操作', exact: true })
    assert.equal(await more.count(), expected[label].includes('保存草稿') ? 1 : 0, label)
    if (await more.count()) {
      await more.click()
      const menu = detail.locator('.receipt-actions-menu:visible')
      await menu.waitFor()
      assert.deepEqual(await menu.getByRole('menuitem').allTextContents(), actions, `${label}: list menu parity`)
      await menu.getByRole('menuitem').first().focus()
      await page.keyboard.press('Escape')
      await menu.waitFor({ state: 'hidden' })
    }
    if (label === '待处理') {
      await detail.getByRole('button', { name: '处理', exact: true }).click()
      assert.match(await detail.locator('.bill-detail-handler').innerText(), /迅德国际货代/)
      assert.match(await detail.locator('.bill-detail-actions__context').innerText(), /待处理/, 'claim does not invent state transition')
    }
    if (label === '预览件对比异常') {
      await detail.getByRole('button', { name: '强制提交船司', exact: true }).click()
      const dialog = detail.getByRole('dialog', { name: '强制提交船司', exact: true })
      await dialog.waitFor()
      assert.match(await dialog.innerText(), /尚未接入提交服务/)
      await dialog.locator('.el-dialog__headerbtn').click()
    }
    await detail.getByRole('button', { name: '返回列表', exact: true }).click()
    checked.add(label)
  }
  assert.deepEqual([...checked].sort(), Object.keys(expected).sort())
  assert.deepEqual(errors, [])
  console.log('PASS: all 14 detail state button sets, order, dropdown/list parity, claim and force submission boundary')
} finally { await browser.close() }
