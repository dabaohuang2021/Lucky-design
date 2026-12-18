import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const base = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
  for (const query of ['', '?review=list']) {
    const page = await browser.newPage({ viewport: { width: 1739, height: 1315 } })
    page.setDefaultTimeout(8000)
    await page.goto(`${base}/${query}#pattern-detail`)
    if (!query) await page.locator('#pattern-detail').getByRole('button', { name: '预览详情', exact: true }).click()
    const preview = page.locator('.bill-detail-preview')
    const shipper = preview.getByRole('textbox', { name: '发货人', exact: true })
    const trigger = preview.getByRole('button', { name: '查看发货人来源', exact: true })
    const sources = preview.getByRole('dialog', { name: '发货人来源', exact: true })
    const reference = async name => {
      await trigger.click()
      const row = sources.locator('.bill-source-record').filter({ has: page.getByText(name, { exact: true }) })
      const cleaned = await row.locator('[data-source-value="cleaned"]').textContent()
      await row.getByRole('button', { name: '引用清洗值' }).click()
      await sources.waitFor({ state: 'hidden' })
      assert.equal(await shipper.inputValue(), cleaned)
    }

    await shipper.fill('MANUALLY EDITED SHIPPER')
    assert.equal(await trigger.getAttribute('data-source'), 'manual')
    await reference('邮件识别')
    assert.equal(await trigger.getAttribute('data-source'), 'mail')
    await reference('文件识别')
    const fileValue = await shipper.inputValue()
    assert.equal(await trigger.getAttribute('data-source'), 'file')
    await reference('标准模板')
    assert.equal(await shipper.inputValue(), fileValue)
    assert.equal(await trigger.getAttribute('data-source'), 'template', 'Identical values still use the explicitly selected source')
    await shipper.fill('MANUALLY EDITED AGAIN')
    await shipper.fill(fileValue)
    assert.equal(await trigger.getAttribute('data-source'), 'manual', 'Typing a candidate value is still a manual edit')
    await page.close()
  }
  const page = await browser.newPage({ viewport: { width: 1739, height: 1315 } })
  await page.goto(`${base}/#forms`)
  const example = page.locator('#component-field-source')
  const trigger = example.getByRole('button', { name: '查看示例发货人来源' })
  const input = example.getByRole('textbox', { name: '示例发货人' })
  const field = example.locator('.bill-long-text-field')
  const initial = await input.inputValue()
  await trigger.click()
  const sources = page.getByRole('dialog', { name: '示例发货人来源' })
  await sources.locator('.bill-source-record').filter({ hasText: '邮件识别' }).getByRole('button', { name: '引用清洗值' }).click()
  await sources.waitFor({ state: 'hidden' })
  assert.match(await input.inputValue(), /EXPORT DEPARTMENT/)
  assert.equal(await trigger.getAttribute('data-source'), 'mail')
  const editor = field.locator('.bill-long-text-editor')
  assert.equal(await editor.evaluate(element => {
    const color = getComputedStyle(element).backgroundColor
    const probe = document.createElement('span')
    probe.style.color = 'var(--lucky-color-status-success-bg)'
    element.append(probe)
    const expected = getComputedStyle(probe).color
    probe.remove()
    return color === expected
  }), true)
  await input.fill('')
  assert.equal(await trigger.getAttribute('data-source'), 'manual')
  await field.locator('.el-form-item__error').getByText('详细信息不能为空').waitFor()
  assert.match(await field.getAttribute('class'), /is-modified/)
  await input.fill(initial)
  assert.doesNotMatch(await field.getAttribute('class'), /is-modified/)
  await input.fill('UPDATED SHIPPER')
  await example.getByRole('button', { name: '保存示例草稿' }).click()
  assert.doesNotMatch(await field.getAttribute('class'), /is-modified/)
  await page.close()
  console.log('PASS: source, manual edits, validation and draft highlights in detail and form showcase')
} finally { await browser.close() }
