import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
for (const file of readdirSync('src/pages/bill-detail').filter(name => name.endsWith('.vue'))) {
  const source = readFileSync(`src/pages/bill-detail/${file}`, 'utf8')
  assert.doesNotMatch(source, /:deep\([^)]*\.el-/, `${file}: no page-level Element Plus internals`)
  assert.doesNotMatch(source, /!important/, `${file}: no page-level important`)
  assert.doesNotMatch(source, /line-height:\s*var\(--lucky-space/, `${file}: use typography tokens for line heights`)
  assert.doesNotMatch(source, /ⓘ/, `${file}: use Lucide for info icons`)
}
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
try {
  await page.goto('http://127.0.0.1:4174/#pattern-detail', { waitUntil: 'networkidle' })
  await page.locator('#pattern-detail').getByRole('button', { name: '预览详情', exact: true }).click()
  const preview = page.getByRole('dialog', { name: /详情.*预览/ })
  const help = preview.getByRole('button', { name: '提示帮助', exact: true })
  await page.mouse.move(0, 0)
  await help.focus()
  const content = page.locator('.bill-source-help:visible')
  await content.waitFor()
  assert.equal(await content.evaluate(el => getComputedStyle(el).lineHeight), '22px')
  await page.waitForTimeout(300)
  await page.keyboard.press('Escape')
  await content.waitFor({ state: 'hidden' })
  assert.ok(await preview.isVisible(), 'Escape closes help, not preview')
  await help.hover()
  await content.waitFor()
  await content.hover()
  assert.ok(await content.isVisible(), 'Hover remains interactive')
  await page.mouse.move(0, 0)
  await preview.getByRole('button', { name: '查看单据类型来源', exact: true }).click()
  const source = preview.getByRole('dialog', { name: '单据类型来源', exact: true })
  assert.equal(await source.locator('[data-source-value]').first().evaluate(el => getComputedStyle(el).lineHeight), '22px')
  assert.equal(await preview.getByRole('button', { name: '查看单据类型来源', exact: true }).locator('svg').evaluate(el => getComputedStyle(el).strokeWidth), '1.75px')
  await page.keyboard.press('Escape')
  await source.waitFor({ state: 'hidden' })
  assert.equal(await preview.locator('.bill-container-preview__toolbar > div').last().evaluate(el => getComputedStyle(el).gap), '16px')
  for (const width of [1440, 1200, 900]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const port = preview.getByRole('combobox', { name: '起运地', exact: true })
    await port.scrollIntoViewIfNeeded()
    assert.ok(await port.evaluate(el => el.getBoundingClientRect().width > 100))
  }
  assert.deepEqual(errors, [])
  console.log('PASS: centralized adapters, typography tokens, Lucide strokes, toolbar gap, keyboard/hover help and responsive fields')
} finally { await browser.close() }
