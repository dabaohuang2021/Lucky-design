import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const additions = [
  ['list-presentation', '列表信息层级与选中态优化', 'P2', ['24px', '16px', '3px', 'YYYY-MM-DD', 'HH:mm', '#74777F', '处理人', '半角短横线']],
  ['port-locations', '港口与港地两行展示及详情同步', 'P1', ['装货港', '起运地', '卸货港', '目的地', '200px', '委托 ID', '不复制港口值充数']],
  ['detail-state-actions', '详情操作按钮随委托状态变化', 'P0', ['待处理', '待生成预览件', '待提交船公司', '预览件提交异常', '预览件对比异常', '提交船公司异常', 'COPY件异常', '草稿异常', '提交预览件中', '提交船公司中', '已提交船公司', '草稿已出', 'VC已出', '已关闭', '强制提交船司', '未接入真实提交服务']],
  ['review-management', '需求优先级与完成关闭分组', 'P2', ['已完成', '已关闭', '默认收起', '混合按 P0 → P3', '隐藏可见序号', '#74777F', '不能依据代码已实现自动完成']],
]
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  await page.addInitScript(() => {
    sessionStorage.setItem('lucky-review-statuses-v2', JSON.stringify({ customer: 'completed', merge: 'closed' }))
    sessionStorage.setItem('lucky-review-priorities-v2', JSON.stringify({ 'receipt-actions': 'P3' }))
  })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  await list.getByRole('button', { name: '视口预览', exact: true }).click()
  await list.getByRole('button', { name: '演示说明', exact: true }).click()
  const panel = page.getByRole('dialog', { name: '需求说明' })
  assert.deepEqual(await panel.locator('.review-requirements__row').evaluateAll(rows => rows.map(row => row.dataset.requirementId)), ['mail-preview'])
  assert.equal(await panel.locator('[data-requirement-id="customer"]').count(), 0)
  assert.equal(await panel.locator('[data-requirement-id="merge"]').count(), 0)
  const history = panel.getByRole('button', { name: '查看已完成 / 已关闭需求（20）', exact: true })
  assert.equal(await history.getAttribute('aria-expanded'), 'false')
  await history.click()
  assert.equal((await panel.locator('[data-requirement-id="receipt-actions"] .review-requirements__priority').innerText()).trim(), 'P3')
  for (const [id, title, priority, copy] of additions) {
    const row = panel.locator(`[data-requirement-id="${id}"]`)
    assert.equal((await row.locator('.review-requirements__priority').innerText()).trim(), priority)
    assert.equal((await row.locator('.review-requirements__status').innerText()).trim(), '已完成')
    await row.getByRole('button', { name: title, exact: true }).click()
    const text = await panel.locator('.review-panel__body').innerText()
    for (const fragment of ['业务目标', '操作路径', '验收要点', ...copy]) assert.ok(text.includes(fragment), `${title}: ${fragment}`)
    if (process.env.REVIEW_SCREENSHOT && id === 'detail-state-actions') await page.screenshot({ path: process.env.REVIEW_SCREENSHOT })
    await panel.getByRole('button', { name: '返回需求列表', exact: true }).click()
  }
  await panel.locator('[data-requirement-id="list-detail"] .review-requirements__title').click()
  const prior = await panel.locator('.review-panel__body').innerText()
  assert.ok(!prior.includes('标签、备注和反馈内容之间使用分号分隔'))
  assert.ok(prior.includes('入口之间不再添加分号'))
  console.log('PASS: four recent requirement entries, 14-state documentation, corrected baseline, manual priority/status preservation and archived defaults')
} finally { await browser.close() }
