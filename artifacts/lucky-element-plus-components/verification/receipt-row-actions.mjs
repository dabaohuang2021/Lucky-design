import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const expectedMenus = {
  '待处理': ['处理', '标记已提交', '指定提单号', '转为拆单', '关闭'],
  '待生成预览件': ['标记已提交', '指定提单号', '提交 VGM', '提交舱单', '转为拆单', '关闭'],
  '待提交船公司': ['标记已提交', '提交 VGM', '提交舱单', '转为拆单', '关闭'],
  '预览件提交异常': ['标记已提交', '提交舱单', '关闭'],
  '预览件对比异常': ['标记已提交', '转为拆单', '关闭'],
  '提交船公司异常': ['标记已提交', '提交 VGM', '提交舱单', '关闭'],
  '草稿异常': ['提交 VGM', '提交舱单', '处理异常'],
  'COPY件异常': ['提交 VGM'],
  '提交预览件中': ['转为拆单', '关闭'],
  '提交船公司中': ['转为拆单', '关闭'],
  '已提交船公司': ['提交 VGM', '提交舱单'],
  '草稿已出': ['提交 VGM', '提交舱单'],
  'VC已出': ['提交 VGM', '提交舱单'],
  '已关闭': [],
}
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  await list.getByRole('button', { name: '视口预览' }).click()
  await list.locator('.el-pagination__sizes .el-select').click()
  await page.getByRole('option', { name: '50条/页', exact: true }).click()
  const rows = list.locator('tbody tr.el-table__row')
  const headers = await list.getByRole('columnheader').allTextContents()
  assert.equal(headers.filter(text => text.trim() === '关联单号').length, 1)
  assert.ok(!headers.some(text => ['合单类型', '合单单号'].includes(text.trim())))
  assert.equal(headers.findIndex(text => text.trim() === '关联单号'), headers.findIndex(text => text.trim() === '工单异常') + 1)
  const cell = async (row, label) => row.locator('td').nth(await list.getByRole('columnheader', { name: label, exact: true }).evaluate(el => el.cellIndex))
  const relatedText = async row => (await (await cell(row, '关联单号')).innerText()).replace(/\s+/g, '')
  const status = async row => (await (await cell(row, '委托状态')).locator('.el-tag').first().innerText()).trim()
  const menu = page.locator('.receipt-actions-menu:visible')
  const openAction = async (row, action) => {
    await row.getByRole('button', { name: '更多操作', exact: true }).click()
    await menu.getByRole('menuitem', { name: action, exact: true }).click()
    await menu.waitFor({ state: 'hidden' })
  }
  const dialog = name => page.getByRole('dialog', { name, exact: true })
  const select = async (surface, name, option) => {
    await surface.getByRole('combobox', { name, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
  }
  const checked = new Set()
  for (let index = 0; index < await rows.count(); index++) {
    const row = rows.nth(index)
    const label = await status(row)
    if (checked.has(label)) continue
    const selected = await list.locator('tbody tr.current-row').count()
    await row.getByRole('button', { name: '更多操作', exact: true }).click()
    if (label === '已关闭') assert.equal(await menu.count(), 0)
    else {
      await menu.waitFor()
      await menu.evaluate(async el => { await Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {}))) })
      assert.deepEqual((await menu.getByRole('menuitem').allTextContents()).map(s => s.trim()), expectedMenus[label], label)
      assert.equal(await menu.getByRole('menuitem').first().evaluate(el => Math.round(el.getBoundingClientRect().height)), 32)
      const divided = menu.locator('.el-dropdown-menu__item--divided')
      assert.equal(await divided.count(), expectedMenus[label].some((action, index) => index > 0 && ['转为拆单', '关闭'].includes(action) && !['转为拆单', '关闭'].includes(expectedMenus[label][index - 1])) ? 1 : 0)
      await page.keyboard.press('Escape')
      await menu.waitFor({ state: 'hidden' })
    }
    assert.equal(await list.locator('tbody tr.current-row').count(), selected)
    checked.add(label)
  }
  assert.deepEqual([...checked].sort(), Object.keys(expectedMenus).sort(), 'all 14 concrete states covered')
  for (const [label, action] of [['已提交船公司', '提交 VGM'], ['草稿已出', '提交舱单'], ['草稿异常', '处理异常']]) {
    const row = rows.filter({ has: page.locator('.pattern-status-cell .el-tag').filter({ hasText: new RegExp(`^${label}$`) }) }).first()
    await openAction(row, action)
    await page.getByText(`${action}：执行规则待确认`, { exact: true }).waitFor()
    assert.equal(await status(row), label)
    assert.equal(await page.locator('.el-dialog:visible').count(), 0)
  }

  const first = rows.nth(0)
  const firstBill = (await first.locator('.pattern-cell-action').innerText()).trim()
  await openAction(first, '处理')
  assert.equal(await (await cell(first, '处理人')).innerText(), '迅德国际货代')
  assert.equal(await status(first), '待处理')
  await openAction(first, '标记已提交')
  assert.ok(await dialog('标记已提交').getByRole('radio', { name: '仅集装箱', exact: true }).isChecked())
  await dialog('标记已提交').getByRole('button', { name: '确认标记已提交' }).click()
  assert.equal(await status(first), '待处理')
  const existingVgm = await (await cell(first, '关联VGM单据')).innerText()
  await openAction(first, '标记已提交')
  await dialog('标记已提交').getByText('集装箱 & VGM', { exact: true }).click()
  await dialog('标记已提交').getByRole('button', { name: '确认标记已提交' }).click()
  assert.equal(await (await cell(first, '关联VGM单据')).innerText(), existingVgm)
  assert.ok(await page.getByText('已关联 VGM 委托单，不重复创建', { exact: true }).isVisible())

  await openAction(first, '指定提单号')
  await dialog('指定提单号').getByRole('button', { name: '确认指定提单号' }).click()
  await dialog('指定提单号').getByText('请输入或选择提单号').waitFor()
  await dialog('指定提单号').getByText('手动输入', { exact: true }).click()
  await dialog('指定提单号').getByRole('textbox', { name: '指定提单号', exact: true }).fill(firstBill)
  await dialog('指定提单号').getByRole('button', { name: '确认指定提单号' }).click()
  await dialog('指定提单号').getByText('指定提单号不能与当前提单号相同').waitFor()
  await dialog('指定提单号').getByRole('textbox', { name: '指定提单号', exact: true }).fill('MANUAL-BILL-001')
  await dialog('指定提单号').getByRole('button', { name: '确认指定提单号' }).click()
  assert.equal(await (await cell(first, '关联单号')).innerText(), 'MANUAL-BILL-001')
  assert.equal(await (await cell(first, '关联单号')).locator('.el-tag, button, a').count(), 0)
  assert.equal((await first.locator('.pattern-cell-action').innerText()).trim(), firstBill)

  const child = rows.nth(4)
  const childBill = (await child.locator('.pattern-cell-action').innerText()).trim()
  await openAction(first, '转为拆单')
  await dialog('转为拆单').getByRole('button', { name: '确认转为拆单' }).click()
  await dialog('转为拆单').getByText('请选择不同的关联提单号').waitFor()
  await select(dialog('转为拆单'), '关联提单号', childBill)
  await dialog('转为拆单').getByRole('button', { name: '确认转为拆单' }).click()
  assert.equal(await relatedText(first), `子单${childBill}`, 'split relation wins over designated number')
  assert.equal(await first.locator('.pattern-bill-cell .el-tag').first().innerText(), '主单')
  assert.equal(await child.locator('.pattern-bill-cell .el-tag').innerText(), '子单')
  assert.equal(await relatedText(child), `主单${firstBill}`)
  await openAction(child, '转为拆单')
  assert.equal(await dialog('转为拆单').getByRole('combobox').count(), 0)
  assert.ok(await dialog('转为拆单').getByText('该提单已有拆单关系，此处仅供查看。若要拆单改单票，请到详情将单据类型切换为单票。').isVisible())
  await dialog('转为拆单').getByRole('button', { name: '知道了' }).click()

  const anotherChild = rows.nth(8)
  const anotherBill = (await anotherChild.locator('.pattern-cell-action').innerText()).trim()
  await openAction(anotherChild, '转为拆单')
  await select(dialog('转为拆单'), '关联提单号', `${firstBill}（已有主单）`)
  assert.ok(await dialog('转为拆单').getByRole('radio', { name: '主单', exact: true }).isDisabled())
  assert.ok(await dialog('转为拆单').getByRole('radio', { name: '子单', exact: true }).isChecked())
  if (process.env.REVIEW_SCREENSHOT) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: process.env.REVIEW_SCREENSHOT })
  }
  await dialog('转为拆单').getByRole('button', { name: '确认转为拆单' }).click()
  assert.equal(await relatedText(first), '子单2个')
  const relatedCell = await cell(first, '关联单号')
  assert.equal(await relatedCell.locator('button, a').count(), 0, 'related numbers are read-only')
  await relatedCell.locator('.pattern-related-bill').hover()
  const relatedTooltip = page.getByRole('tooltip').filter({ hasText: `${childBill}；${anotherBill}` })
  await relatedTooltip.waitFor({ state: 'visible' })
  if (process.env.RELATED_SCREENSHOT) await page.screenshot({ path: process.env.RELATED_SCREENSHOT })

  assert.equal(await (await cell(child, '关联VGM单据')).innerText(), '-')
  await openAction(child, '标记已提交')
  await dialog('标记已提交').getByText('集装箱 & VGM', { exact: true }).click()
  await dialog('标记已提交').getByRole('button', { name: '确认标记已提交' }).click()
  const vgmReference = await (await cell(child, '关联VGM单据')).innerText()
  assert.match(vgmReference, /^\d+（提交失败）$/)
  assert.equal(await status(child), '预览件对比异常')
  await openAction(child, '标记已提交')
  await dialog('标记已提交').getByText('集装箱 & VGM', { exact: true }).click()
  await dialog('标记已提交').getByRole('button', { name: '确认标记已提交' }).click()
  assert.equal(await (await cell(child, '关联VGM单据')).innerText(), vgmReference)

  const closedCount = await rows.filter({ hasText: '终止跟进' }).count()
  const closedTab = list.locator('.lucky-status-filter__label').filter({ hasText: /^已关闭/ })
  const closedTabCount = Number((await closedTab.innerText()).match(/\d+/)[0])
  await openAction(first, '关闭')
  await dialog('关闭').getByRole('button', { name: '取消', exact: true }).focus()
  await page.keyboard.press('Escape')
  await dialog('关闭').waitFor({ state: 'hidden' })
  assert.ok(await list.evaluate(el => el.classList.contains('pattern-frame--preview')))
  await openAction(first, '关闭')
  await dialog('关闭').getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await status(first), '待处理')
  await openAction(first, '关闭')
  await dialog('关闭').getByRole('button', { name: '确认关闭', exact: true }).click()
  assert.equal(await status(first), '已关闭')
  assert.equal(await rows.filter({ hasText: '终止跟进' }).count(), closedCount + 1)
  assert.equal(Number((await closedTab.innerText()).match(/\d+/)[0]), closedTabCount + 1)
  await first.getByRole('button', { name: '更多操作', exact: true }).click()
  assert.equal(await menu.count(), 0)
  const vc = rows.filter({ has: page.locator('.el-tag', { hasText: /^VC已出$/ }) }).first()
  await vc.getByRole('img', { name: '收到邮件回执' }).click()
  const mail = page.getByRole('dialog', { name: '邮件详情', exact: true })
  await mail.waitFor()
  assert.match(await mail.innerText(), /VC 邮件/)
  await mail.getByRole('button', { name: '关闭', exact: true }).click()
  await list.locator('.el-select').filter({ has: page.getByRole('combobox', { name: '单据类型', exact: true }) }).click()
  await page.getByRole('option', { name: '拆单', exact: true }).click()
  await list.getByRole('button', { name: /^(点击)?查询$/, exact: true }).click()
  await list.locator('.pattern-table-loading').waitFor({ state: 'hidden' })
  const splitKinds = await rows.locator('td:first-child .el-tag').allTextContents()
  assert.ok(splitKinds.includes('主单') && splitKinds.includes('子单'))
  assert.ok(splitKinds.every(kind => kind === '主单' || kind === '子单'))
  await list.locator('.el-select').filter({ has: page.getByRole('combobox', { name: '单据类型', exact: true }) }).click()
  await page.getByRole('option', { name: '单票', exact: true }).click()
  await list.getByRole('button', { name: /^(点击)?查询$/, exact: true }).click()
  await list.locator('.pattern-table-loading').waitFor({ state: 'hidden' })
  assert.ok((await rows.locator('td:first-child .el-tag').allTextContents()).every(kind => kind === '单票'))
  assert.deepEqual(errors, [])
  console.log('PASS: 14-state menus; claim, mark, VGM dedup, designation validation, split identity, count, tooltip and type filter, close cancellation and VC mail')
} finally { await browser.close() }
