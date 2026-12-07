import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.goto('http://127.0.0.1:4174/#selection', { waitUntil: 'networkidle' })
  const selection = page.locator('#selection')
  await selection.getByRole('radio', { name: '团队任务' }).press('Space')
  await selection.getByRole('switch', { name: '启用通知', exact: true }).press('Space')
  await page.getByRole('button', { name: '打开配置弹窗', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '同步配置' })
  assert.equal(await dialog.getByRole('radio', { name: '每 5 分钟' }).isChecked(), true, 'Radio example must not modify dialog frequency')
  assert.equal(await dialog.getByRole('switch', { name: '失败通知开关' }).getAttribute('aria-checked'), 'true', 'Switch example must not modify dialog notification')
  await dialog.locator('label.el-radio').filter({ hasText: '每小时' }).click()
  await dialog.getByRole('button', { name: '保存配置' }).click()
  assert.equal(await selection.getByRole('radio', { name: '团队任务' }).isChecked(), true)
  assert.equal(await selection.getByRole('switch', { name: '启用通知', exact: true }).getAttribute('aria-checked'), 'false')
  assert.equal(await page.getByLabel('表单 Vue 示例代码', { exact: true }).count(), 1)
  console.log('PASS: selection examples isolated from dialog; form integration code provided')
} finally { await browser.close() }
