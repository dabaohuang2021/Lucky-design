import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1917, height: 1315 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  await page.locator('#pattern-list').getByRole('button', { name: 'COSU69287·10521', exact: true }).click()
  const detail = page.locator('.bill-detail-preview')
  await detail.getByRole('button', { name: '演示说明' }).click()
  const panel = page.getByRole('dialog', { name: '需求说明' })
  await panel.getByRole('button', { name: /查看已完成 \/ 已关闭需求/ }).click()
  await panel.locator('[data-requirement-id="collaboration"] .review-requirements__title').click()
  assert.match(await panel.innerText(), /当前提单无需客户协作补充资料/)
  await panel.getByRole('button', { name: '定位到复制链接' }).click()
  assert.ok(await page.locator('.review-location-overlay:visible').count() > 0)
  const box = await panel.boundingBox()
  await page.mouse.move(box.x + 60, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(box.x + 60, box.y + 450, { steps: 5 })
  await page.mouse.up()
  const copyLink = detail.getByRole('button', { name: '复制链接', exact: true })
  const preview = page.getByRole('dialog', { name: '客户填写表单预览', exact: true })
  const notice = detail.locator('.el-message').filter({ hasText: '当前提单无需客户协作补充资料' }).last()
  const closePreview = () => preview.getByRole('button', { name: '关闭预览', exact: true }).click()

  // Existing invalid fields still open the preview in the proposal.
  await copyLink.click()
  await preview.waitFor()
  assert.ok(await preview.locator('.is-error').count() > 0)
  await closePreview()
  await preview.waitFor({ state: 'hidden' })

  // Use the existing customer-reference interaction to correct fields and tables.
  await detail.getByRole('tab', { name: /往来邮件/ }).click()
  const submission = detail.locator('[data-submission-id="customer-2"]')
  await submission.locator('.pattern-mail-heading__toggle').click()
  await submission.getByRole('button', { name: '一键引用' }).click()
  await detail.locator('.bill-customer-reference-tree:visible').getByRole('button', { name: '确定', exact: true }).click()
  const remainingErrors = await detail.locator('.bill-detail-form .el-form-item__error:visible').allTextContents()
  assert.deepEqual(remainingErrors, ['多个来源取值不一致，请点击字段名选择引用'], 'source conflict remains an internal review task, not a customer material request')
  // Verify that the no-error path neither generates an invitation nor writes to clipboard.
  await page.evaluate(() => {
    window.clipboardWrites = []
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.clipboardWrites.push(value) } } })
  })
  await copyLink.click()
  await notice.waitFor()
  if (process.env.REVIEW_SCREENSHOT) await page.screenshot({ path: process.env.REVIEW_SCREENSHOT })
  assert.equal(await preview.isVisible(), false, 'valid proposal must not open customer preview')
  assert.deepEqual(await page.evaluate(() => window.clipboardWrites), [])

  // Ordinary field errors alone must still open the preview.
  const shipper = detail.locator('.bill-detail-form').getByRole('textbox', { name: '发货人', exact: true })
  const previous = await shipper.inputValue()
  await shipper.fill('')
  await copyLink.click()
  await preview.waitFor()
  assert.equal(await preview.getByRole('textbox', { name: '发货人', exact: true }).count(), 1)
  await closePreview()
  await preview.waitFor({ state: 'hidden' })
  await shipper.fill(previous)

  await shipper.fill('SHIPPER 中文')
  await copyLink.click()
  await preview.waitFor()
  assert.equal(await preview.getByRole('textbox', { name: '发货人', exact: true }).inputValue(), 'SHIPPER 中文')
  assert.match(await preview.locator('.el-form-item__error').first().innerText(), /有2个中文字符/)
  await closePreview()
  await preview.waitFor({ state: 'hidden' })
  await shipper.fill(previous)

  // Conditional merge fields use the same collection rules.
  const billType = detail.getByRole('radiogroup', { name: '单据类型', exact: true })
  await billType.locator('label').filter({ hasText: '合单' }).click()
  await detail.locator('.bill-detail-form').getByRole('textbox', { name: '合单单号', exact: true }).fill('')
  await copyLink.click()
  await preview.waitFor()
  assert.equal(await preview.getByRole('textbox', { name: '合单单号', exact: true }).count(), 1)
  await closePreview()
  await preview.waitFor({ state: 'hidden' })
  await billType.locator('label').filter({ hasText: '单票' }).click()

  // A table-only error must include the whole table, not show the no-error message.
  const hsCode = detail.locator('.bill-detail-form').getByRole('textbox', { name: 'HS CODE', exact: true }).first()
  await hsCode.fill('')
  await copyLink.click()
  await preview.waitFor()
  assert.equal(await preview.locator('.bill-container-preview').count(), 1)
  assert.equal(await preview.locator('.bill-customer-preview__group').count(), 0)
  await closePreview()
  await preview.waitFor({ state: 'hidden' })
  await hsCode.fill('732690')

  // Hiding the review panel must not interrupt the no-error guard in the demo.
  await panel.getByRole('button', { name: '关闭需求说明' }).click()
  await copyLink.click()
  await notice.waitFor()
  assert.equal(await preview.isVisible(), false, 'hiding review must not open an empty customer preview')
  assert.deepEqual(await page.evaluate(() => window.clipboardWrites), [])
  assert.deepEqual(errors, [])
  console.log('PASS: collaboration guard with review open or hidden, ordinary/table errors and no clipboard writes')
} finally { await browser.close() }
