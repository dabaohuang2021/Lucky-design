import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  page.setDefaultTimeout(8000)
  const result = {}
  await page.goto('http://127.0.0.1:4175/#patterns', { waitUntil: 'networkidle' })
  const bills = page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible')
  result.firstBill = (await bills.first().innerText()).trim()
  await bills.first().click()
  const detail = page.locator('.bill-detail-preview')
  await detail.waitFor()
  await detail.getByRole('button', { name: '查看发货人来源', exact: true }).click()
  const sources = detail.getByRole('dialog', { name: '发货人来源', exact: true })
  const source = sources.locator('.bill-source-record').filter({ hasText: '邮件识别' })
  const cleaned = await source.locator('[data-source-value="cleaned"]').innerText()
  await source.getByRole('button', { name: '引用清洗值', exact: true }).click()
  await sources.waitFor({ state: 'hidden' })
  assert.equal(await detail.getByRole('textbox', { name: '发货人', exact: true }).inputValue(), cleaned)
  result.sourceBackfill = 'passed'
  await detail.getByRole('tab', { name: '预览件记录 3', exact: true }).click()
  await detail.locator('.bill-preview-records__actions:visible').first().getByRole('button', { name: '联系客户' }).click()
  const reply = page.getByRole('dialog', { name: '回复邮件', exact: true })
  const body = reply.getByRole('textbox', { name: '回复内容', exact: true })
  await body.fill('AUDIT-REPLY-DRAFT')
  await reply.getByRole('button', { name: '预览PRE-1792-草稿件.pdf', exact: true }).click()
  const replyAttachment = page.getByRole('dialog', { name: '附件预览', exact: true })
  await replyAttachment.waitFor()
  await replyAttachment.press('Escape')
  await replyAttachment.waitFor({ state: 'hidden' })
  assert.ok(await reply.isVisible())
  assert.ok(await detail.isVisible())
  await reply.press('Escape')
  await page.getByRole('button', { name: '继续编辑', exact: true }).click()
  assert.equal(await body.innerText(), 'AUDIT-REPLY-DRAFT')
  await reply.getByRole('button', { name: '取消', exact: true }).click()
  await page.getByRole('button', { name: '放弃修改', exact: true }).click()
  await reply.waitFor({ state: 'hidden' })
  result.replyLifecycle = 'passed'
  await detail.getByRole('tab', { name: '往来邮件 3', exact: true }).click()
  assert.equal(await detail.locator('.bill-preview-record:visible').count(), 0)
  result.tabIsolation = 'passed'
  await detail.getByRole('textbox', { name: '发货人', exact: true }).fill('AUDIT-FIRST-BILL-ONLY')
  await detail.getByRole('button', { name: '保存草稿', exact: true }).click()
  await detail.getByRole('button', { name: '返回列表', exact: true }).click()
  await page.locator('#pattern-list.pattern-frame--preview').waitFor()
  result.secondBill = (await bills.nth(1).innerText()).trim()
  await bills.nth(1).click()
  await detail.waitFor()
  result.secondBillShipper = await detail.getByRole('textbox', { name: '发货人', exact: true }).inputValue()
  await detail.getByRole('tab', { name: '往来邮件 3', exact: true }).click()
  await detail.getByRole('button', { name: '预览提单补料.pdf', exact: true }).click()
  const attachment = page.getByRole('dialog', { name: '附件预览', exact: true })
  await attachment.waitFor()
  result.mailAttachment = await attachment.evaluate(el => ({
    insideDetail: !!el.closest('.bill-detail-preview'),
    inert: !!el.closest('[inert]'),
  }))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  result.afterAttachmentEscape = { detailVisible: await detail.count() > 0, attachmentVisible: await attachment.isVisible() }
  console.log(JSON.stringify(result, null, 2))
} finally { await browser.close() }
