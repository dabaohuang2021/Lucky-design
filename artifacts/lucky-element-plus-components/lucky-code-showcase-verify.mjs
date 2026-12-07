import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('http://127.0.0.1:4174/#basic-controls', { waitUntil: 'networkidle' })
  const styles = []
  for (const label of ['按钮与输入代码', '选择器 Vue 示例代码', '筛选组合 Vue 示例代码', '表单 Vue 示例代码', '选择与切换 Vue 示例代码', '状态与反馈 Vue 示例代码', '导航 Vue 示例代码', '浮层 Vue 示例代码', '编辑网格 Vue 示例代码']) {
    const pre = page.getByLabel(label, { exact: true })
    const block = pre.locator('..')
    await block.locator('summary').click()
    styles.push(await pre.evaluate(el => { const s = getComputedStyle(el); return [s.backgroundColor, s.padding, s.fontSize, s.lineHeight, s.maxHeight, s.overflow] }))
    await block.getByRole('button', { name: /复制代码/ }).click()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await pre.textContent())
  }
  assert.equal(await page.locator('details.showcase-code').count(), styles.length)
  for (const style of styles) assert.deepEqual(style, styles[0])
  await page.locator('#basic-controls').screenshot({ path: 'output/playwright/code-showcase.png' })
  console.log('PASS: all nine code blocks share presentation and copy exact source')
} finally { await browser.close() }
