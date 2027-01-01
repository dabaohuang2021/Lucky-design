import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1644, height: 1080 } })
  page.setDefaultTimeout(6000)
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    localStorage.setItem('lucky-review-priorities-v2', JSON.stringify({ 'keyword-search': 'P0' }))
    localStorage.setItem('lucky-review-statuses-v2', JSON.stringify({ customer: 'completed', merge: 'closed' }))
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copiedReview = text } } })
  })
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('#pattern-list').getByText('视口预览', { exact: true }).click()
  await page.getByRole('button', { name: '演示说明' }).click()
  const panel = page.locator('.review-panel')
  await panel.waitFor()
  assert.equal(await panel.getByRole('button', { name: '复制评审链接' }).count(), 0)
  async function share() {
    await page.evaluate(() => { window.copiedReview = '' })
    await page.getByRole('button', { name: '分享演示', exact: true }).click()
    return new URL(await page.evaluate(() => window.copiedReview))
  }
  const listLink = await share()
  assert.equal(listLink.hash, '#patterns')
  assert.equal(listLink.searchParams.get('review'), 'list')
  const reviewer = await browser.newPage()
  reviewer.setDefaultTimeout(6000)
  await reviewer.goto(listLink.href)
  const sharedPanel = reviewer.locator('.review-panel')
  await sharedPanel.getByText('查看已完成 / 已关闭需求（20）').click()
  const status = id => sharedPanel.locator('[data-requirement-id="' + id + '"] .review-requirements__status')
  assert.equal(await status('customer').innerText(), '已完成')
  assert.equal(await status('merge').innerText(), '已关闭')
  await status('merge').click()
  await reviewer.locator('.review-status-menu:visible').getByRole('menuitem', { name: '进行中' }).click()
  assert.equal(await status('merge').innerText(), '进行中')
  assert.equal(await reviewer.evaluate(() => localStorage.getItem('lucky-review-statuses-v2')), null)
  await reviewer.close()
  await panel.getByRole('button', { name: /查看已完成 \/ 已关闭需求/ }).click()
  const back = panel.getByRole('button', { name: '返回需求列表' })
  const ensureHistoryExpanded = async () => {
    const history = panel.getByRole('button', { name: /查看已完成 \/ 已关闭需求/ })
    if (await history.count() && await history.getAttribute('aria-expanded') === 'false') await history.click()
  }
  for (const [id, label, selector] of [
    ['review-share', '定位到分享演示', '.review-share'],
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
    await ensureHistoryExpanded()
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
      const link = await share()
      assert.equal(link.searchParams.get('review'), id)
      assert.ok(link.searchParams.get('record'))
      const bill = await page.locator('.bill-detail-preview .bill-detail-summary__items > span:nth-child(2)').innerText()
      const guest = await browser.newPage()
      guest.setDefaultTimeout(6000)
      await guest.goto(link.href)
      await guest.locator('.bill-detail-preview').waitFor()
      assert.equal(await guest.locator('.bill-detail-preview .bill-detail-summary__items > span:nth-child(2)').innerText(), bill)
      await guest.getByRole('button', { name: '定位到提单摘要' }).click()
      await guest.locator('.bill-detail-summary__items.review-location-highlight').waitFor()
      await guest.locator('.review-panel__title-back').filter({ hasText: '列表与详情信息对应' }).click()
      const guestHistory = guest.getByRole('button', { name: /查看已完成 \/ 已关闭需求/ })
      await guestHistory.waitFor()
      assert.equal((await guestHistory.innerText()).trim(), '查看已完成 / 已关闭需求（20）')
      await guestHistory.click()
      assert.equal(await guest.locator('[data-requirement-id="keyword-search"] .review-requirements__priority').innerText(), 'P0')
      assert.equal(await guest.evaluate(() => localStorage.getItem('lucky-review-statuses-v2')), null)
      await guest.close()
    }
    await back.click()
  }
  console.log('PASS: requirement locations, cross-page navigation and shared review snapshot')
} finally { await browser.close() }
