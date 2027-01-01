import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
  const page = await context.newPage()
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  await list.getByRole('button', { name: '视口预览' }).click()
  await list.getByRole('button', { name: '演示说明' }).click()
  const panel = page.getByRole('dialog', { name: '需求说明' })
  const rows = panel.locator('.review-requirements__row')
  const priorityOrder = ['P0', 'P1', 'P2', 'P3']
  const readPriorities = (container) => container.locator('.review-requirements__row').evaluateAll(items =>
    items.map(item => ({
      id: item.getAttribute('data-requirement-id'),
      priority: item.querySelector('.review-requirements__priority').textContent.trim(),
    })),
  )
  const readGroupPriorities = (container, label) => container.locator(`[role="group"][aria-label="${label}"] .review-requirements__row`).evaluateAll(items =>
    items.map(item => ({
      id: item.getAttribute('data-requirement-id'),
      priority: item.querySelector('.review-requirements__priority').textContent.trim(),
    })),
  )
  const expectedOrder = (items) => [...items].sort((a, b) =>
    priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority),
  )
  const history = panel.getByRole('button', { name: /查看已完成 \/ 已关闭需求/ })
  const expandHistory = async container => {
    const button = container.getByRole('button', { name: /查看已完成 \/ 已关闭需求/ })
    if (await button.count() && await button.getAttribute('aria-expanded') === 'false') await button.click()
  }
  const initial = await readPriorities(panel)
  assert.deepEqual(initial, expectedOrder(initial))
  assert.deepEqual(initial.map(({ id }) => id), ['merge', 'mail-preview', 'customer'])
  for (const [id, priority] of Object.entries({
    merge: 'P1', 'mail-preview': 'P1', customer: 'P2',
  })) assert.equal(initial.find(item => item.id === id)?.priority, priority, id)
  await history.click()
  const defaults = new Map((await readPriorities(panel)).map(({ id, priority }) => [id, priority]))
  for (const [id, priority] of Object.entries({
    'list-detail': 'P0', merge: 'P1', 'receipt-tab-groups': 'P2', 'mail-preview': 'P1', customer: 'P2',
  })) assert.equal(defaults.get(id), priority, id)
  const assertPriorities = async (container, changes) => {
    await expandHistory(container)
    const actual = await readPriorities(container)
    for (const label of ['当前需求', '已完成 / 已关闭需求']) {
      const group = await readGroupPriorities(container, label)
      assert.deepEqual(group, expectedOrder(group), `${label} stays sorted by priority`)
    }
    assert.deepEqual(
      Object.fromEntries(actual.map(({ id, priority }) => [id, priority])),
      { ...Object.fromEntries(defaults), ...changes },
    )
  }
  const merge = panel.locator('[data-requirement-id="merge"]')
  await merge.getByRole('button', { name: /设置合单单号填写规则优先级/ }).click()
  const menu = page.getByRole('menu').filter({ visible: true })
  await menu.waitFor({ state: 'visible' })
  assert.equal(await menu.count(), 1)
  for (const priority of ['P0', 'P1', 'P2', 'P3']) {
    const option = menu.getByRole('menuitem', { name: priority })
    assert.ok(await option.isVisible())
    const box = await option.boundingBox()
    assert.ok(box && await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('[role=menuitem]'), { x: box.x + box.width / 2, y: box.y + box.height / 2 }))
  }
  assert.ok(await merge.locator('.review-requirements__priority .el-tag svg').count())
  assert.ok(await merge.evaluate(el => el.querySelector('.review-requirements__priority').compareDocumentPosition(el.querySelector('.review-requirements__title')) & Node.DOCUMENT_POSITION_FOLLOWING))
  await menu.getByRole('menuitem', { name: 'P0' }).click()
  await menu.waitFor({ state: 'hidden' })
  await assertPriorities(panel, { merge: 'P0' })
  assert.equal(await rows.first().getAttribute('data-requirement-id'), 'merge')
  const customer = panel.locator('[data-requirement-id="customer"]')
  await customer.getByRole('button', { name: /设置客户多次提交补料资料优先级/ }).click()
  await menu.waitFor({ state: 'visible' })
  await menu.getByRole('menuitem', { name: 'P3' }).click()
  await assertPriorities(panel, { merge: 'P0', customer: 'P3' })
  await list.locator('.pattern-bill-cell .pattern-cell-action:visible').first().click()
  const detail = page.locator('.bill-detail-preview')
  const detailPanel = page.getByRole('dialog', { name: '需求说明' })
  await detailPanel.waitFor()
  await assertPriorities(detailPanel, { merge: 'P0', customer: 'P3' })
  await detailPanel.locator('[data-requirement-id="merge"] .review-requirements__title').click()
  assert.ok(await detailPanel.getByRole('button', { name: '返回需求列表' }).isVisible())
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('.bill-detail-preview').getByRole('button', { name: '关闭预览' }).click()
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  await list.getByRole('button', { name: '视口预览' }).click()
  await list.getByRole('button', { name: '演示说明' }).click()
  await assertPriorities(panel, { merge: 'P0', customer: 'P3' })
  console.log('PASS: priority defaults, editing, sorting and session persistence')
} finally { await browser.close() }
