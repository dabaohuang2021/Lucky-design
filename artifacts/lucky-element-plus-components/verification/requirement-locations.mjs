import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1644, height: 1080 } })
  page.setDefaultTimeout(6000)
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    localStorage.setItem('lucky-review-priorities', JSON.stringify({ 'keyword-search': 'P0' }))
    localStorage.setItem('lucky-review-statuses', JSON.stringify({ customer: 'completed' }))
  })
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('#pattern-list').getByText('视口预览', { exact: true }).click()
  await page.getByRole('button', { name: '演示说明' }).click()
  const panel = page.locator('.review-panel')
  await panel.waitFor()
  assert.equal(await panel.getByRole('button', { name: '复制评审链接' }).count(), 0)
  const back = panel.getByRole('button', { name: '返回需求列表' })
  for (const [id, label, selector] of [
    ['keyword-search', '定位到搜索框', '.pattern-keyword-input'],
    ['receipt-tab-groups', '定位到状态分组', '.demo-status-filter'],
    ['receipt-actions', '定位到更多操作', '.pattern-operation-more'],
    ['list-presentation', '定位到选中行', 'tr.current-row'],
    ['port-locations', '列表港地', '.pattern-location-value'],
    ['modified-fields', '打开详情并定位到文件信息', '.bill-detail-file-column'],
    ['bill-long-text', '定位到发货人详细信息', 'textarea[aria-label="发货人"]'],
    ['port-locations', '详情港地', '.bill-detail-file-column'],
    ['detail-state-actions', '定位到顶部操作区', '.bill-detail-actions'],
    ['list-detail', '定位到提单摘要', '.bill-detail-summary__items'],
    ['keyword-search', '返回列表定位到搜索框', '.pattern-keyword-input'],
    ['review-management', '定位到优先级与状态', '.review-requirements__priority'],
  ]) {
    await panel.locator(`[data-requirement-id="${id}"] .review-requirements__title`).click()
    await panel.getByRole('button', { name: label }).click()
    const target = page.locator(`${selector}.review-location-highlight`).first()
    await target.waitFor()
    await page.waitForFunction(selector => {
      const element = document.querySelector(`${selector}.review-location-highlight`)
      if (!element) return false
      const rect = element.getBoundingClientRect()
      const center = (Math.max(0, rect.left) + Math.min(innerWidth, rect.right)) / 2
      const top = document.elementFromPoint(center, rect.top + rect.height / 2)
      return top && element.contains(top)
    }, selector, { timeout: 2800 }).catch(error => { throw new Error(`Target obscured: ${selector}`, { cause: error }) })
    if (id === 'review-management') break
    if (id === 'list-detail') {
      assert.equal(await panel.getByRole('button', { name: '复制评审链接' }).count(), 0)
      const link = new URL(page.url())
      link.searchParams.set('review', 'list-detail')
      link.searchParams.set('settings', 'keyword-search:P0:in-progress,customer:P2:completed')
      const guest = await browser.newPage()
      guest.setDefaultTimeout(6000)
      await guest.goto(link.href)
      await guest.locator('.bill-detail-preview').waitFor()
      await guest.locator('.review-panel__title-back').filter({ hasText: '列表与详情信息对应' }).click()
      assert.equal(await guest.locator('[data-requirement-id="keyword-search"] .review-requirements__priority').innerText(), 'P0')
      await guest.getByText('查看已完成 / 已关闭需求（1）').waitFor()
      assert.equal(await guest.evaluate(() => localStorage.getItem('lucky-review-statuses')), null)
      await guest.close()
    }
    await back.click()
  }
  console.log('PASS: requirement locations, cross-page navigation and shared review snapshot')
} finally { await browser.close() }
