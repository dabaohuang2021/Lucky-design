import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1732, height: 1315 } })
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
try {
  await page.goto('http://127.0.0.1:4174/#pattern-detail', { waitUntil: 'networkidle' })
  await page.locator('#pattern-detail').getByRole('button', { name: '预览详情', exact: true }).click()
  const preview = page.getByRole('dialog', { name: /详情.*预览/ })
  for (const name of ['返回列表', '提交船公司', '提交预览件', '保存草稿']) {
    assert.equal(await preview.getByRole('button', { name, exact: true }).isEnabled(), true)
  }
  const regular = 'rgb(116, 119, 127)'
  const secondary = 'rgb(169, 171, 178)'
  const label = preview.getByRole('button', { name: '查看进出口商代码来源', exact: true }).first()
  assert.equal(await label.evaluate(el => getComputedStyle(el).color), regular)
  assert.equal(await label.locator('svg').evaluate(el => getComputedStyle(el).color), secondary)
  const help = preview.getByRole('button', { name: '提示帮助', exact: true })
  assert.equal(await help.evaluate(el => getComputedStyle(el).color), regular)
  assert.equal(await help.locator('svg').evaluate(el => getComputedStyle(el).color), secondary)
  const icons = []
  for (const name of ['起运地', '装货港', '卸货港', '目的地']) {
    icons.push(await preview.getByRole('button', { name: `查看${name}来源`, exact: true }).locator('svg').evaluate(el => el.getBoundingClientRect().left))
  }
  assert.ok(Math.max(...icons) - Math.min(...icons) < 1, 'Source icons share a left edge')
  const tools = preview.locator('.bill-detail-collaboration')
  await tools.getByRole('button', { name: '备注', exact: true }).click()
  const note = preview.getByRole('dialog', { name: '添加备注', exact: true })
  await note.getByRole('textbox', { name: '备注内容', exact: true }).fill('详情备注测试')
  await note.getByRole('button', { name: '保存备注', exact: true }).click()
  await tools.getByRole('button', { name: '修改备注：详情备注测试', exact: true }).click()
  const edit = preview.getByRole('dialog', { name: '修改备注', exact: true })
  assert.equal(await edit.getByRole('textbox', { name: '备注内容', exact: true }).inputValue(), '详情备注测试')
  await edit.getByRole('textbox', { name: '备注内容', exact: true }).fill('取消不会保存')
  await page.keyboard.press('Escape')
  await edit.waitFor({ state: 'hidden' })
  assert.ok(await preview.isVisible())
  assert.equal(await tools.getByRole('button', { name: '修改备注：详情备注测试', exact: true }).count(), 1)
  await tools.getByRole('button', { name: '反馈', exact: true }).click()
  const feedback = preview.getByRole('dialog', { name: '添加反馈', exact: true })
  await feedback.getByRole('textbox', { name: '反馈内容', exact: true }).fill('详情反馈测试')
  await feedback.getByRole('button', { name: '保存反馈', exact: true }).click()
  await tools.getByRole('button', { name: '标签', exact: true }).click()
  const tags = preview.getByRole('dialog', { name: '添加标签', exact: true })
  await tags.getByRole('combobox', { name: '标签内容', exact: true }).fill('详情新标签')
  await page.keyboard.press('Enter')
  await tags.getByRole('button', { name: '保存标签', exact: true }).click()
  await tools.getByRole('button', { name: '修改标签：详情新标签', exact: true }).click()
  assert.ok(await preview.getByRole('dialog', { name: '修改标签', exact: true }).isVisible())
  await page.keyboard.press('Escape')
  await preview.getByRole('dialog', { name: '修改标签', exact: true }).waitFor({ state: 'hidden' })
  await page.screenshot({ path: 'output/playwright/detail-header-refinement.png' })
  assert.deepEqual(errors, [])
  console.log('PASS: header enabled styles, token colors, aligned labels, shared tags/note/feedback editing and Escape isolation')
} finally { await browser.close() }
