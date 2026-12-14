import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  await list.getByRole('button', { name: '视口预览' }).click()
  const scroller = list.locator('.el-table__body-wrapper .el-scrollbar__wrap')
  assert.equal(await scroller.evaluate(el => getComputedStyle(el).overscrollBehaviorX), 'none')
  const row = list.locator('tbody tr.el-table__row').first()
  const left = row.locator('.el-table-fixed-column--left').first()
  const right = row.locator('.el-table-fixed-column--right').last()
  const middle = row.locator('td:not(.el-table-fixed-column--left):not(.el-table-fixed-column--right)').first()
  const selectionBar = () => left.evaluate(el => getComputedStyle(el).backgroundImage)
  await middle.click()
  assert.ok(await row.evaluate(el => el.classList.contains('current-row')))
  const selectedBackground = await left.evaluate(el => {
    const probe = document.createElement('span')
    probe.style.color = 'var(--lucky-color-brand-primary)'
    el.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return { image: getComputedStyle(el).backgroundImage, color }
  })
  assert.ok(selectedBackground.image.includes(selectedBackground.color) && selectedBackground.image.includes('3px'), 'selected first cell has a 3px brand stripe')
  assert.equal(await row.locator('td').nth(1).evaluate(el => getComputedStyle(el).backgroundImage), 'none', 'stripe appears only on first column')
  await list.locator('tbody tr.el-table__row').nth(1).locator('td').nth(2).click()
  assert.equal(await selectionBar(), 'none', 'previous row loses stripe')
  await middle.click()
  const positions = async () => ({ left: (await left.boundingBox()).x, right: (await right.boundingBox()).x, middle: (await middle.boundingBox()).x })
  const initial = await positions()
  const assertFixed = async () => {
    const current = await positions()
    assert.ok(Math.abs(current.left - initial.left) < 1, 'left column stays anchored')
    assert.ok(Math.abs(current.right - initial.right) < 1, 'right column stays anchored')
    assert.equal(await selectionBar(), selectedBackground.image, 'selection stripe stays on sticky first cell')
    return current
  }
  const box = await scroller.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 100)
  await page.mouse.wheel(500, 0)
  await page.waitForFunction(() => document.querySelector('#pattern-list .el-table__body-wrapper .el-scrollbar__wrap').scrollLeft > 0)
  assert.ok((await assertFixed()).middle < initial.middle, 'middle columns scroll normally')
  for (const edge of ['right', 'left']) {
    await scroller.evaluate((el, edge) => { el.scrollLeft = edge === 'right' ? el.scrollWidth : 0 }, edge)
    await page.mouse.wheel(edge === 'right' ? 900 : -900, 0)
    for (let sample = 0; sample < 8; sample++) {
      await page.waitForTimeout(30)
      await assertFixed()
    }
  }
  await page.mouse.wheel(0, 300)
  await page.waitForFunction(() => document.querySelector('#pattern-list .el-table__body-wrapper .el-scrollbar__wrap').scrollTop > 0)
  console.log('PASS: fixed columns stay anchored during horizontal scrolling and edge gestures; vertical scrolling retained')
} finally {
  await browser.close()
}
