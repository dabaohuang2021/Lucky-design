import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  const list = page.locator('#pattern-list')
  const detail = page.locator('.bill-detail-preview')
  await list.getByRole('button', { name: '视口预览', exact: true }).click()
  const rows = list.locator('tbody tr.el-table__row')
  const first = rows.nth(0)
  const second = rows.nth(1)
  const cell = async (row, label) => row.locator('td').nth(await list.getByRole('columnheader', { name: label, exact: true }).evaluate(el => el.cellIndex))
  const entry = async (row, label) => (await cell(row, label)).getByRole('button').first()
  const editor = label => page.locator('.el-dialog:visible').filter({ has: page.getByRole('button', { name: `保存${label}`, exact: true }) })
  const finish = async (label, action, trigger) => {
    const dialog = editor(label)
    if (label === '标签' && action === '保存标签') await dialog.locator('.demo-dialog-copy').click()
    if (action === 'Esc') await page.keyboard.press('Escape')
    else await dialog.getByRole('button', { name: action, exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    await page.waitForTimeout(300)
    assert.ok(await trigger.evaluate(el => document.activeElement === el), `${label}: focus returns to entry after ${action}`)
  }
  const open = async (row, label) => {
    const trigger = await entry(row, label)
    await trigger.click()
    await editor(label).waitFor()
    return trigger
  }
  const note = '  第一行：核对收货人\n第二行：保留换行与首尾空白\n' + '详细备注'.repeat(65) + '\n  '
  const feedback = '反馈第一行\n反馈第二行  '
  await (await cell(first, '委托状态')).click()
  const selected = await list.locator('tr.current-row .pattern-cell-action').innerText()
  for (const [label, value] of [['备注', note], ['反馈', feedback]]) {
    const trigger = await open(second, label)
    await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).fill(value)
    await finish(label, `保存${label}`, trigger)
    assert.ok(await page.getByText(`${label}已保存`, { exact: true }).isVisible())
    assert.equal(await list.locator('tr.current-row .pattern-cell-action').innerText(), selected)
    assert.ok(await trigger.evaluate(el => el.classList.contains('lucky-capsule')))
    await trigger.click()
    assert.equal(await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).inputValue(), value)
    await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).fill('未保存内容')
    await finish(label, '取消', trigger)
    await trigger.click()
    assert.equal(await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).inputValue(), value)
    await finish(label, 'Esc', trigger)
  }
  const tagTrigger = await open(second, '标签')
  const tagInput = editor('标签').getByRole('combobox', { name: '标签内容', exact: true })
  await tagInput.fill('不应创建的新标签')
  await page.keyboard.press('Enter')
  assert.equal(await page.getByRole('option', { name: '不应创建的新标签', exact: true }).count(), 0)
  await tagInput.fill('需关注')
  await page.getByRole('option', { name: '需关注', exact: true }).click()
  await finish('标签', '保存标签', tagTrigger)
  assert.equal(await list.locator('tr.current-row .pattern-cell-action').innerText(), selected)
  assert.equal(await (await cell(first, '备注')).innerText(), '客户要求出单前确认收货人信息')
  assert.equal(await (await cell(second, '标签')).innerText(), '需关注')

  await second.locator('.pattern-cell-action').click()
  await detail.waitFor()
  const detailEntry = label => detail.locator('.bill-detail-collaboration__item').nth(['标签', '备注', '反馈'].indexOf(label)).getByRole('button')
  for (const [label, value] of [['备注', note], ['反馈', feedback]]) {
    const trigger = detailEntry(label)
    await trigger.click()
    assert.equal(await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).inputValue(), value)
    await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).fill('关闭不能保存')
    await finish(label, '关闭此对话框', trigger)
    await trigger.click()
    assert.equal(await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).inputValue(), value)
    await finish(label, 'Esc', trigger)
  }
  const shipper = detail.getByRole('textbox', { name: '发货人', exact: true })
  const originalShipper = await shipper.inputValue()
  await shipper.fill('FORM-UNSAVED')
  const savedNote = '  详情独立保存\n不应随草稿放弃\n  '
  const savedFeedback = '详情反馈独立保存\n不覆盖备注'
  for (const [label, value] of [['备注', savedNote], ['反馈', savedFeedback]]) {
    const trigger = detailEntry(label)
    await trigger.click()
    await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).fill(value)
    await finish(label, `保存${label}`, trigger)
    assert.ok(await page.getByText(`${label}已保存`, { exact: true }).isVisible())
  }
  await detailEntry('标签').click()
  await editor('标签').locator('.el-select').click()
  await page.getByRole('option', { name: '需关注', exact: true }).click()
  await page.getByRole('option', { name: '测试标签', exact: true }).click()
  await finish('标签', '保存标签', detailEntry('标签'))
  if (process.env.SUPPLEMENT_SCREENSHOT) await page.screenshot({ path: process.env.SUPPLEMENT_SCREENSHOT })
  await detail.getByRole('button', { name: '返回列表', exact: true }).click()
  const leave = page.getByRole('dialog', { name: '未保存的本地修改', exact: true })
  await leave.waitFor()
  await leave.getByRole('button', { name: '放弃修改', exact: true }).click()
  await detail.waitFor({ state: 'hidden' })
  assert.equal(await (await cell(second, '标签')).innerText(), '测试标签')
  assert.equal(await (await cell(first, '反馈')).innerText(), '等待客户确认')
  for (const [label, value] of [['备注', savedNote], ['反馈', savedFeedback]]) {
    const trigger = await open(second, label)
    assert.equal(await editor(label).getByRole('textbox', { name: `${label}内容`, exact: true }).inputValue(), value)
    await finish(label, '取消', trigger)
  }
  await second.locator('.pattern-cell-action').click()
  await detail.waitFor()
  assert.equal(await shipper.inputValue(), originalShipper, 'Discarding the form draft restores the original field value')
  assert.equal(await detailEntry('标签').innerText(), '测试标签')
  await detailEntry('备注').click()
  assert.equal(await editor('备注').getByRole('textbox', { name: '备注内容', exact: true }).inputValue(), savedNote)
  await editor('备注').getByRole('textbox', { name: '备注内容', exact: true }).fill('最终备注')
  await finish('备注', '保存备注', detailEntry('备注'))
  await detail.getByRole('button', { name: '返回列表', exact: true }).click()
  await detail.waitFor({ state: 'hidden' })
  assert.equal(await leave.count(), 0, 'supplement edits alone must not mark the detail form dirty')
  assert.equal(await (await cell(second, '备注')).innerText(), '最终备注')
  assert.deepEqual(errors, [])
  console.log('PASS: list/detail supplements, record isolation, multiline preservation, existing tags only, cancellation, focus and draft-independent saves')
} finally { await browser.close() }
