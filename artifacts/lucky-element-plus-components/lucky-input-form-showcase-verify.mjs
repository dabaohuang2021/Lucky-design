import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await page.goto('http://127.0.0.1:4174/#basic-controls', { waitUntil: 'networkidle' })
  const inputs = page.locator('#component-input')
  await inputs.getByRole('textbox', { name: '标准输入示例', exact: true }).fill('独立值')
  for (const name of ['大尺寸输入示例', '紧凑输入示例', '固定错误态输入示例']) {
    assert.equal(await inputs.getByRole('textbox', { name, exact: true }).inputValue(), '')
  }
  assert.equal(await inputs.getByRole('textbox', { name: '只读输入示例' }).inputValue(), '只读态')
  await inputs.getByRole('button', { name: '重置输入示例' }).click()
  assert.equal(await inputs.getByRole('textbox', { name: '标准输入示例', exact: true }).inputValue(), '')
  const form = page.locator('#component-form')
  assert.equal(await form.locator('.el-form-item__error:visible').count(), 0)
  await form.getByRole('button', { name: '校验表单' }).click()
  await form.getByText('请输入有效的邮箱地址', { exact: true }).waitFor()
  await form.getByRole('textbox', { name: '表单任务名称', exact: true }).fill('任务测试')
  await form.getByRole('textbox', { name: '表单联系邮箱', exact: true }).fill('valid@example.com')
  await form.locator('.el-form-item__error').first().waitFor({ state: 'hidden' })
  await form.getByRole('button', { name: '校验表单' }).click()
  await form.getByRole('status').filter({ hasText: '本地校验通过' }).waitFor()
  assert.equal(await form.getByRole('textbox', { name: '顶部标签输入示例' }).inputValue(), '')
  await form.getByRole('button', { name: '重置表单' }).click()
  assert.equal(await form.getByRole('textbox', { name: '表单联系邮箱' }).inputValue(), '')
  assert.equal(await form.locator('.el-form-item__error:visible').count(), 0)
  console.log('PASS: independent inputs, reset, form validation and recovery, independent top-label example')
} finally { await browser.close() }
