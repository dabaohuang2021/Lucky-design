import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/verification/fixtures/receipt-record.html`, { waitUntil: 'networkidle' })
  const form = page.locator('.bill-detail-form')
  const shipper = form.getByRole('textbox', { name: '发货人', exact: true })
  const hsCode = form.getByRole('textbox', { name: 'HS CODE', exact: true }).filter({ visible: true }).first()
  const merged = form.getByRole('textbox', { name: '合单单号', exact: true })
  for (const key of ['A', 'B']) {
    await page.getByRole('button', { name: `打开委托${key}`, exact: true }).click()
    await form.waitFor()
    assert.match(await form.locator('.bill-detail-summary').innerText(), new RegExp(`客户${key}`))
    assert.notEqual(await shipper.inputValue(), '委托A的独立发货人', 'same bill number must not share form data')
    await shipper.fill(`委托${key}的独立发货人`)
    await hsCode.fill(key === 'A' ? '111111' : '222222')
    await form.getByRole('radiogroup', { name: '单据类型', exact: true }).getByText('合单', { exact: true }).click()
    await merged.fill(`MERGE-${key}-1\nMERGE-${key}-2`)
    await form.getByRole('button', { name: '保存草稿', exact: true }).click()
    const saved = JSON.parse(await page.getByLabel('已保存草稿').textContent()).find(row => row.key === key)
    const savedContainers = JSON.parse(JSON.parse(saved.detailDraft).containers)
    assert.equal(savedContainers[0].cargo[0].hsCode, key === 'A' ? '111111' : '222222', 'saved cargo snapshot')
    await form.getByRole('button', { name: '返回列表', exact: true }).click()
    await form.waitFor({ state: 'hidden' })
  }
  // Each return destroys the workspace; restoration cannot rely on KeepAlive.
  for (const key of ['A', 'B', 'A']) {
    await page.getByRole('button', { name: `打开委托${key}`, exact: true }).click()
    await form.waitFor()
    assert.equal(await shipper.inputValue(), `委托${key}的独立发货人`)
    assert.equal(await hsCode.inputValue(), key === 'A' ? '111111' : '222222')
    assert.equal(await merged.inputValue(), `MERGE-${key}-1\nMERGE-${key}-2`)
    assert.match(await form.getByRole('button', { name: '保存草稿', exact: true }).getAttribute('title'), /已保存到本次会话/)
    await form.getByRole('button', { name: '返回列表', exact: true }).click()
    await form.waitFor({ state: 'hidden' })
  }
  assert.deepEqual(errors, [])
  console.log('PASS: full form and cargo drafts survive workspace recreation; same-number commissions remain isolated by ID')
} finally { await browser.close() }
