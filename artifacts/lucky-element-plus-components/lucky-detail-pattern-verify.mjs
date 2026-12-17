import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors = []
page.on('pageerror', error => errors.push(error.message))
try {
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#pattern-detail`, { waitUntil: 'networkidle' })
  const detail = page.locator('#pattern-detail')
  await detail.getByRole('heading', { name: '详情范式', exact: true }).waitFor()
  assert.match(await page.locator('.site-nav a[href="#patterns"]').innerText(), /列表范式$/)
  await page.waitForFunction(() => document.querySelector('.site-nav a[href="#pattern-detail"]')?.getAttribute('aria-current') === 'location')
  assert.equal(await detail.locator('.bill-party-details textarea:not([readonly])').count(), 3)
  assert.equal(await detail.locator('.bill-detail-workspace > .lucky-product-navigation').count(), 0)
  const structure = await detail.evaluate(el => {
    const pane = el.querySelector('.bill-detail-form').getBoundingClientRect()
    const actions = el.querySelector('.bill-detail-actions').getBoundingClientRect()
    const fields = [...el.querySelectorAll('.bill-party-details')].map(field => field.getBoundingClientRect())
    return { headerAligned: Math.abs(pane.top - actions.top) < 2, paired: Math.abs(fields[0].top - fields[1].top) < 2 }
  })
  assert.deepEqual(structure, { headerAligned: true, paired: true })
  assert.ok(await detail.locator('.bill-party-details .bill-long-text-line-number').count() > 0)
  assert.ok(await detail.locator('.bill-party-details .bill-long-text-line-length').count() > 0)
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#pattern-detail canvas')
    return canvas && canvas.width > 0 && !canvas.classList.contains('is-loading')
  })
  const opener = detail.getByRole('button', { name: '预览详情', exact: true })
  for (const width of [2048, 1440, 1200, 900]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.waitForFunction(() => {
      const viewport = document.querySelector('#pattern-detail .pattern-pdf-viewport')
      const canvas = viewport?.querySelector('canvas')
      return viewport && canvas && !canvas.classList.contains('is-loading') && canvas.getBoundingClientRect().width <= viewport.clientWidth
    })
    await opener.scrollIntoViewIfNeeded()
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await opener.click()
    const preview = page.getByRole('dialog', { name: /详情.*预览/ })
    await preview.waitFor()
    assert.equal(await page.locator('.bill-detail-workspace').count(), 1, 'Preview must keep the same workspace instance')
    assert.equal(await preview.locator(':scope > .pattern-frame__rail').count(), 1)
    assert.equal(await preview.locator('.lucky-product-navigation').count(), 0, 'Detail preview does not show product navigation')
    assert.equal(await preview.locator('.el-dialog__header').count(), 0, 'Use the list preview frame, not a dialog title bar')
    assert.equal(await page.locator('.site-header[inert]').count(), 1)
    await preview.getByRole('button', { name: '关闭预览', exact: true }).waitFor()
    assert.equal(Math.round(await preview.evaluate(el => el.getBoundingClientRect().width)), width)
    assert.equal(await preview.locator('.bill-party-details textarea:not([readonly])').count(), 3)
    const panes = await preview.locator('.bill-detail-workspace__panes').evaluate(el => {
      const left = el.children[0].getBoundingClientRect().width
      return { ratio: left / el.getBoundingClientRect().width, overflow: el.scrollWidth > el.clientWidth }
    })
    assert.ok(Math.abs(panes.ratio - 0.4) < 0.01)
    assert.equal(panes.overflow, false)
    const headerEdges = await preview.evaluate(el => {
      const tabs = el.querySelector('.bill-detail-evidence__tabs').getBoundingClientRect()
      const tabNav = el.querySelector('.bill-detail-evidence__tabs .el-tabs__header').getBoundingClientRect()
      const header = el.querySelector('.bill-detail-actions').getBoundingClientRect()
      const file = el.querySelector('.bill-detail-evidence__file').getBoundingClientRect()
      return { height: tabs.height, bottomAligned: Math.abs(tabs.bottom - header.bottom) < 2, tabsAtBottom: Math.abs(tabNav.bottom - tabs.bottom) < 2, contentAligned: Math.abs(file.top - tabs.bottom) < 2 }
    })
    assert.equal(headerEdges.height, 49, 'Evidence tab region stays 49px tall')
    assert.equal(headerEdges.tabsAtBottom, true)
    assert.equal(headerEdges.contentAligned, true)
    if (width >= 1200) assert.equal(headerEdges.bottomAligned, true, 'Align with the top actions row, not the entire header')
    await page.waitForFunction(() => {
      const canvas = document.querySelector('.bill-detail-preview canvas')
      return canvas && canvas.width > 0 && !canvas.classList.contains('is-loading')
    })
    await mkdir('output/playwright', { recursive: true })
    await page.screenshot({ path: `output/playwright/detail-${width}.png`, fullPage: false })
    if (width === 1440) await preview.getByRole('button', { name: '关闭预览', exact: true }).click()
    else await page.keyboard.press('Escape')
    await preview.waitFor({ state: 'hidden' })
    await page.waitForTimeout(350)
    assert.ok(Math.abs(await page.evaluate(() => window.scrollY) - scrollBefore) < 2, 'Restore source scroll')
    assert.ok(await opener.evaluate(el => el === document.activeElement), 'Restore focus')
    assert.equal(await page.locator('.site-header[inert]').count(), 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No page overflow')
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  await detail.getByRole('button', { name: '放大', exact: true }).click()
  await detail.locator('.bill-detail-form__body').evaluate(el => { el.scrollTop = 240 })
  const formScroll = await detail.locator('.bill-detail-form__body').evaluate(el => el.scrollTop)
  const originalCanvas = await detail.locator('canvas').elementHandle()
  await opener.click()
  const preservedPreview = page.getByRole('dialog', { name: /详情.*预览/ })
  await preservedPreview.waitFor()
  assert.ok((await preservedPreview.locator('.pattern-pdf-toolbar').innerText()).includes('125%'))
  assert.ok(await originalCanvas.evaluate(el => el.isConnected && !!el.closest('.bill-detail-preview')), 'Preserve the original PDF canvas')
  assert.equal(await preservedPreview.locator('.bill-detail-form__body').evaluate(el => el.scrollTop), formScroll)
  await page.keyboard.press('Control+k')
  assert.equal(await page.locator('.site-search-dialog').count(), 0, 'Background search stays inactive')
  await page.keyboard.press('Shift+Tab')
  assert.ok(await preservedPreview.evaluate(el => el.contains(document.activeElement)), 'Keep keyboard focus in preview')
  // Focusing the last editable field legitimately scrolls it into view.
  const focusedScroll = await preservedPreview.locator('.bill-detail-form__body').evaluate(el => el.scrollTop)
  await preservedPreview.getByRole('button', { name: '关闭预览', exact: true }).click()
  assert.equal(await detail.locator('.bill-detail-form__body').evaluate(el => el.scrollTop), focusedScroll)
  assert.ok((await detail.locator('.pattern-pdf-toolbar').innerText()).includes('125%'))
  await page.locator('.site-nav a[href="#patterns"]').click()
  await page.waitForFunction(() => document.querySelector('.site-nav a[href="#patterns"]')?.getAttribute('aria-current') === 'location')
  assert.ok(await page.locator('#pattern-list .el-table').count() > 0, 'Existing list remains mounted')
  for (const section of ['文件信息', '付款信息', '土耳其报关信息', '通知信息', '货物信息']) {
    assert.ok(await detail.locator('.bill-detail-form__body').getByRole('heading', { level: 3 }).filter({ hasText: section }).count() > 0, `Missing detail section: ${section}`)
  }
  assert.equal(await detail.locator('.bill-text-preview').count(), 3, 'Receipt email, cargo description, and marks are represented')
  assert.equal(await detail.locator('.bill-container-preview .el-table__row:not(.bill-cargo-table .el-table__row)').count(), 3, 'The three agreed demo containers are rendered')
  assert.equal(await detail.locator('.bill-container-preview .el-table__expanded-cell').count(), 2, 'First two container details start expanded')
  await detail.locator('.bill-container-preview__expand-all').click()
  assert.equal(await detail.locator('.bill-container-preview .el-table__expanded-cell').count(), 3, 'Expand-all opens every container')
  await detail.locator('.bill-container-preview__expand-all').click()
  assert.equal(await detail.locator('.bill-container-preview .el-table__expanded-cell').count(), 0, 'Collapse-all closes every container')
  assert.deepEqual(errors, [])
  console.log('PASS: detail field coverage, expandable container rows, PDF, responsive preview, scroll/focus restore, list retained')
} finally {
  await browser.close()
}
