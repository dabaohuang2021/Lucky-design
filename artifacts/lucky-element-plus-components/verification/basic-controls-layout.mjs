import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#basic-controls`, { waitUntil: 'networkidle' })
  assert.equal(await page.locator('#basic-controls .control-showcase__group').count(), 4)
  for (const width of [1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 1080 })
    const inputs = await page.locator('#component-input .el-input').evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().width))
    assert.ok(inputs.every(value => value <= 360 && value > 200), `${width}: bounded input widths`)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const rows = await page.locator('#basic-controls .control-showcase__sizes').evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().top))
    assert.ok(Math.abs(rows[0] - rows[1]) < 1, 'size comparisons share a baseline')
  }
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.locator('#component-input').getByRole('textbox', { name: '标准输入示例', exact: true }).fill('独立值')
  await page.getByRole('button', { name: '重置输入示例', exact: true }).click()
  assert.equal(await page.getByRole('textbox', { name: '标准输入示例', exact: true }).inputValue(), '')
  const select = page.locator('#component-select')
  async function searchAndClear(scope, name, query, option, placeholder) {
    const input = scope.getByRole('combobox', { name, exact: true })
    await input.fill(query)
    await page.getByRole('listbox', { name, exact: true }).getByRole('option', { name: option, exact: true }).click()
    const wrapper = input.locator('xpath=ancestor::div[contains(@class,"el-select__wrapper")][1]')
    await wrapper.getByText(option, { exact: true }).waitFor()
    await wrapper.hover()
    await wrapper.locator('.el-select__clear').click()
    await wrapper.getByText(placeholder, { exact: true }).waitFor()
  }
  await searchAndClear(select, '标准选择器', '宁波', '宁波 · NINGBO', '请选择起运港')
  await searchAndClear(select, '标准多选选择器', '宁波', '宁波 · NINGBO', '请选择适用港口')
  await searchAndClear(select, '表单对照选择器', '宁波', '宁波 · NINGBO', '请选择起运港')
  await searchAndClear(page.locator('#forms'), '业务区域', '华东', '华东', '请选择业务区域')
  await select.getByText('尺寸与边界状态', { exact: true }).click()
  assert.equal(await select.getByRole('combobox', { name: '禁用选择器' }).isDisabled(), true)
  await select.getByRole('button', { name: '校验', exact: true }).click()
  await select.locator('.el-form-item__error').getByText('请选择起运港', { exact: true }).waitFor()
  await searchAndClear(select, '必填选择器', '宁波', '宁波 · NINGBO', '请选择起运港')
  await select.locator('.el-form-item__error').getByText('请选择起运港', { exact: true }).waitFor()
  await mkdir('output/playwright', { recursive: true })
  await page.locator('#basic-controls').screenshot({ path: 'output/playwright/basic-controls-layout.png' })
  console.log('PASS: aligned groups, bounded widths at 1280/1920/2560, input reset')
} finally { await browser.close() }
