import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#basic-controls`, { waitUntil: 'networkidle' })
  assert.equal(await page.locator('#basic-controls .control-showcase__group').count(), 4)
  for (const width of [1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 1080 })
    const inputs = await page.locator('#component-input .el-input').evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().width))
    assert.ok(inputs.every(value => value <= 360 && value > 200), `${width}: bounded input widths`)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const rows = await page.locator('#basic-controls .control-showcase__sizes').evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().top))
    assert.ok(Math.abs(rows[0] - rows[1]) < 1, 'size comparisons share a baseline')
  }
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.locator('#component-input').getByRole('textbox', { name: '标准输入示例', exact: true }).fill('独立值')
  await page.getByRole('button', { name: '重置输入示例', exact: true }).click()
  assert.equal(await page.getByRole('textbox', { name: '标准输入示例', exact: true }).inputValue(), '')
  await mkdir('output/playwright', { recursive: true })
  await page.locator('#basic-controls').screenshot({ path: 'output/playwright/basic-controls-layout.png' })
  console.log('PASS: aligned groups, bounded widths at 1280/1920/2560, input reset')
} finally { await browser.close() }
