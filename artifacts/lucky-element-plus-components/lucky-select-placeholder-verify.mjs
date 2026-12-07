import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
try {
  await page.goto('http://127.0.0.1:4174/#forms', { waitUntil: 'networkidle' })
  const colors = await page.evaluate(() => {
    const theme = document.querySelector('.lucky-theme')
    const tokenColor = name => {
      const probe = document.createElement('span')
      probe.style.color = `var(${name})`
      theme.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    }
    const placeholder = selector => getComputedStyle(document.querySelector(`${selector} .el-select__placeholder.is-transparent`)).color
    return {
      body: tokenColor('--lucky-color-neutral-primary'),
      muted: tokenColor('--lucky-color-neutral-placeholder'),
      form: placeholder('#component-form'),
      basic: [...document.querySelectorAll('#component-select .el-select:not(.pattern-filter-select) .el-select__placeholder.is-transparent')].map(el => getComputedStyle(el).color),
      contextFilter: placeholder('#component-select .pattern-filter-select'),
      businessFilter: placeholder('#patterns .pattern-filter-select'),
    }
  })
  assert.equal(colors.form, colors.muted, 'Form Select uses placeholder text color')
  assert.ok(colors.basic.length >= 3 && colors.basic.every(color => color === colors.muted), 'All basic Select sizes use placeholder text color')
  assert.equal(colors.contextFilter, colors.body, 'Context filter Select uses body text color')
  assert.equal(await page.locator('#foundation .pattern-filter-select').count(), 0, 'Foundation contains no business filter examples')
  assert.equal(colors.businessFilter, colors.body, 'Business filter Select uses body text color')
  const basic = page.locator('#component-select .el-select').first()
  await basic.click()
  await page.locator('.el-select__popper:visible .el-select-dropdown__item').first().click()
  const selected = await basic.locator('.el-select__selected-item.el-select__placeholder').evaluate(el => getComputedStyle(el).color)
  assert.equal(selected, colors.body, 'A selected value keeps body text color')
  console.log('Select placeholder variant colors and selected values: passed')
} finally {
  await browser.close()
}
