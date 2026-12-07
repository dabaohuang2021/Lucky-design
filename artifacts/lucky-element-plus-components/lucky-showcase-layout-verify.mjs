import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', error => errors.push(String(error)))
try {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4174' })
  await page.goto('http://127.0.0.1:4174/#overview')
  assert.equal(await page.locator('.overview-links a').count(), 4)
  assert.equal(await page.locator('#overview h1').innerText(), 'Lucky design')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1440, height: 900 })
  const prompt = page.locator('#ai-prompt details')
  assert.equal(await prompt.getAttribute('open'), null)
  await prompt.locator('summary').click()
  assert.ok(await prompt.locator('pre').isVisible())
  await page.getByRole('button', { name: '复制提示词', exact: true }).click()
  assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes('Lucky design'))
  await page.getByRole('button', { name: '搜索组件、Token 或页面范式' }).filter({ visible: true }).click()
  await page.getByRole('combobox', { name: '搜索组件、Token 或页面范式', exact: true }).fill('LuckyStatusFilter')
  await page.getByRole('option').first().click()
  assert.equal(new URL(page.url()).hash, '#component-status-filter')

  await page.getByRole('button', { name: '视口预览', exact: true }).click()
  for (const [width, height] of [[1440, 900], [1200, 800], [900, 900], [1440, 650], [900, 650]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(200)
    const measure = () => page.locator('#pattern-list').evaluate(el => {
      const pagination = el.querySelector('.pattern-pagination-bar').getBoundingClientRect()
      const group = el.querySelector('.demo-status-filter .lucky-filter-group')
      const actions = el.querySelector('.pattern-filter-actions').getBoundingClientRect()
      const filters = el.querySelector('.demo-toolbar--filters').getBoundingClientRect()
      return {
        footer: pagination.bottom,
        rows: [...group.children].map(item => Math.round(item.getBoundingClientRect().top)),
        outerScroll: el.scrollHeight - el.clientHeight,
        pageWidth: document.documentElement.scrollWidth,
        left: el.querySelectorAll('.el-table__header th.el-table-fixed-column--left').length,
        right: el.querySelectorAll('.el-table__header th.el-table-fixed-column--right').length,
        actionsAtEnd: Math.abs(actions.right - filters.right) <= 1 && Math.abs(actions.bottom - filters.bottom) <= 1,
      }
    })
    const initial = await measure()
    assert.ok(initial.footer <= height - 8, `${width}×${height}: pagination retains bottom space`)
    assert.ok(initial.outerScroll <= 1, `${width}×${height}: table owns vertical scrolling`)
    assert.equal(new Set(initial.rows).size, 1, 'Status navigation remains on one line')
    assert.ok(initial.pageWidth <= width, 'No page-level horizontal overflow')
    assert.equal(initial.left, 5)
    assert.equal(initial.right, 1)
    assert.ok(initial.actionsAtEnd, 'Query actions stay at the right end of the final filter row')
    const pending = page.locator('#pattern-list .lucky-filter-group .el-radio-button').filter({ hasText: '待处理' })
    await pending.click()
    await page.waitForTimeout(150)
    assert.ok((await measure()).footer <= height - 8 || height === 650, 'Expanded child statuses recalculate table height; short viewports may scroll')
    await page.locator('#pattern-list .lucky-filter-group .el-radio-button').filter({ hasText: '全部' }).click()
  }
  await page.getByRole('button', { name: '关闭预览', exact: true }).click()
  assert.deepEqual(errors, [])
  console.log('Document entry, prompt copy, search, responsive preview and fixed-column layout: passed')
} finally {
  await browser.close()
}
