import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  await list.getByRole('button', { name: '视口预览' }).click()
  for (const index of [0, 1, 3, 6]) {
    const row = list.locator('tbody tr.el-table__row').nth(index)
    const listTag = row.locator('td').nth(4).locator('.el-tag').first()
    const expected = (await listTag.innerText()).trim()
    const styles = await listTag.evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor }))
    const countdown = row.locator('.pattern-countdown')
    const countdownText = await countdown.innerText()
    const countdownStyles = await countdown.evaluate(el => {
      const s = getComputedStyle(el)
      return { color: s.color, background: s.backgroundColor, fontSize: s.fontSize, lineHeight: s.lineHeight, borderRadius: s.borderRadius, padding: s.padding }
    })
    await row.locator('.pattern-bill-cell .pattern-cell-action').click()
    const detail = page.locator('.bill-detail-preview')
    const status = detail.locator('.bill-detail-actions__context .el-tag').last()
    assert.equal((await status.innerText()).trim(), expected)
    assert.deepEqual(await status.evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor })), styles)
    const detailCountdown = detail.locator('.bill-detail-actions__buttons .pattern-countdown')
    assert.equal(await detailCountdown.innerText(), countdownText)
    assert.deepEqual(await detailCountdown.evaluate(el => {
      const s = getComputedStyle(el)
      return { color: s.color, background: s.backgroundColor, fontSize: s.fontSize, lineHeight: s.lineHeight, borderRadius: s.borderRadius, padding: s.padding }
    }), countdownStyles)
    const countdownBox = await detailCountdown.boundingBox()
    const buttons = detail.locator('.bill-detail-actions__buttons button')
    const submitBox = await buttons.count() ? await buttons.first().boundingBox() : null
    if (submitBox) assert.equal(Math.round(submitBox.x - countdownBox.x - countdownBox.width), 16)
    if (index === 0 && process.env.REVIEW_SCREENSHOT) await page.screenshot({ path: process.env.REVIEW_SCREENSHOT })
    await detail.getByRole('button', { name: '演示说明' }).click()
    assert.equal((await status.innerText()).trim(), expected)
    await page.getByRole('dialog', { name: '需求说明' }).getByRole('button', { name: '关闭需求说明' }).click()
    assert.equal((await status.innerText()).trim(), expected)
    await detail.getByRole('button', { name: '返回列表' }).click()
  }
  console.log('PASS: status and countdown match list text/styles; countdown spacing is 16px')
} finally { await browser.close() }
