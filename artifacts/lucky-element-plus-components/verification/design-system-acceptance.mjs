import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const baseUrl = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
const browser = await chromium.launch()

const close = (left, right, tolerance = 0.5) => Math.abs(left - right) <= tolerance
const equalRows = nodes => {
  const rows = new Map()
  for (const node of nodes) {
    const key = Math.round(node.top)
    const row = rows.get(key) ?? []
    row.push(node.height)
    rows.set(key, row)
  }
  return [...rows.values()].filter(row => row.length > 1).every(row => Math.max(...row) - Math.min(...row) <= 1)
}

try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))

  await page.goto(`${baseUrl}/#overview`, { waitUntil: 'networkidle' })
  for (const width of [1920, 2560, 3440]) {
    await page.setViewportSize({ width, height: 1080 })
    await page.goto(`${baseUrl}/#overview`, { waitUntil: 'networkidle' })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `page overflows at ${width}px`)
  }

  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto(`${baseUrl}/#patterns`, { waitUntil: 'networkidle' })

  const equalHeightSelectors = [
    '#selection .demo-grid > .demo-card',
    '#overlays .demo-grid > .demo-card',
    '#feedback .demo-two-col > .demo-card',
    '.foundation-guidelines > .foundation-card:not(.foundation-card--wide)',
  ]
  for (const selector of equalHeightSelectors) {
    const boxes = await page.locator(selector).evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect()
      return { top: box.top, height: box.height }
    }))
    assert.ok(boxes.length >= 2, `${selector} should have paired cards`)
    assert.ok(equalRows(boxes), `${selector} should align paired card heights`)
  }

  const formError = page.locator('#component-input .el-form-item__error').first()
  const errorStyle = await formError.evaluate(el => {
    const probe = document.createElement('span')
    probe.style.color = 'var(--lucky-color-palette-danger-primary)'
    document.body.appendChild(probe)
    const expectedColor = getComputedStyle(probe).color
    probe.remove()
    const style = getComputedStyle(el)
    return {
      color: style.color,
      expectedColor,
      fontSize: style.fontSize,
      lineHeight: style.lineHeight,
    }
  })
  assert.equal(errorStyle.color, errorStyle.expectedColor, 'validation copy uses the danger primary token')
  assert.equal(errorStyle.fontSize, '12px')
  assert.equal(errorStyle.lineHeight, '20px')

  const standardButton = page.locator('#component-button .control-showcase__sizes .control-showcase__row').nth(1).locator('.el-button').first()
  const standardInput = page.locator('#component-input .control-showcase__sizes .control-showcase__row').nth(1).locator('.el-input').first()
  const feedbackTag = page.locator('#feedback .status-showcase .el-tag').first()
  assert.ok(close((await standardButton.boundingBox()).height, 32), 'standard button height is 32px')
  assert.ok(close((await standardInput.boundingBox()).height, 32), 'standard input height is 32px')
  assert.ok(close((await feedbackTag.boundingBox()).height, 24), 'status tag height is 24px')

  await page.locator('#component-dialog').getByRole('button', { name: '打开配置弹窗', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '同步配置' })
  await dialog.waitFor()
  const dialogFrame = await dialog.locator('.el-dialog').evaluate(el => {
    const style = getComputedStyle(el)
    const title = getComputedStyle(el.querySelector('.el-dialog__title'))
    return {
      padding: style.padding,
      borderRadius: style.borderRadius,
      borderColor: style.borderColor,
      boxShadow: style.boxShadow,
      titleFont: `${title.fontSize}/${title.lineHeight}/${title.fontWeight}`,
    }
  })
  assert.deepEqual(
    { padding: dialogFrame.padding, borderRadius: dialogFrame.borderRadius, titleFont: dialogFrame.titleFont },
    { padding: '16px 24px', borderRadius: '8px', titleFont: '16px/24px/600' },
  )
  await dialog.getByRole('button', { name: '关闭此对话框', exact: true }).click()

  await page.locator('#pattern-list').getByRole('button', { name: '视口预览', exact: true }).click()
  assert.equal(Math.round((await page.locator('#pattern-list').boundingBox()).width), 1920, 'list preview uses the full viewport width')
  await page.locator('#pattern-list').getByRole('button', { name: '关闭预览', exact: true }).click()

  await page.goto(`${baseUrl}/#pattern-detail`, { waitUntil: 'networkidle' })
  const detail = page.locator('#pattern-detail')
  await detail.getByRole('button', { name: '预览详情', exact: true }).click()
  const preview = detail.locator('.bill-detail-preview')
  assert.equal(Math.round((await preview.locator('.pattern-frame__rail').first().boundingBox()).width), 1920, 'detail preview rail spans the viewport')
  const panes = await preview.locator('.bill-detail-workspace__panes').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').map(parseFloat))
  assert.ok(close(panes[0] / (panes[0] + panes[1]), 0.4, 0.01), 'detail panes preserve the 40/60 split')

  const detailButton = preview.locator('.bill-detail-actions .el-button').first()
  const detailTags = preview.locator('.bill-detail-actions .el-tag')
  assert.ok(close((await detailButton.boundingBox()).height, 32), 'detail actions use standard 32px buttons')
  assert.ok((await detailTags.evaluateAll(nodes => nodes.every(node => Math.abs(node.getBoundingClientRect().height - 24) <= 0.5))), 'detail status tags use the shared 24px tag height')

  await preview.getByRole('button', { name: '港口填写规则', exact: true }).click()
  const frame = page.locator('.bill-port-rules')
  await frame.waitFor()
  const floatingFrame = await frame.evaluate(el => {
    const style = getComputedStyle(el)
    const title = getComputedStyle(el.querySelector('.lucky-floating-frame__header h2'))
    return {
      padding: style.padding,
      borderRadius: style.borderRadius,
      borderColor: style.borderColor,
      boxShadow: style.boxShadow,
      titleFont: `${title.fontSize}/${title.lineHeight}/${title.fontWeight}`,
    }
  })
  assert.equal(floatingFrame.padding, dialogFrame.padding)
  assert.equal(floatingFrame.borderRadius, dialogFrame.borderRadius)
  assert.equal(floatingFrame.borderColor, dialogFrame.borderColor)
  assert.equal(floatingFrame.boxShadow, dialogFrame.boxShadow)
  assert.equal(floatingFrame.titleFont, dialogFrame.titleFont)

  assert.deepEqual(pageErrors, [])
  console.log('PASS: whole-site desktop layout, shared tokens, component sizing, dialog frame and full-screen pattern geometry')
} finally {
  await browser.close()
}
