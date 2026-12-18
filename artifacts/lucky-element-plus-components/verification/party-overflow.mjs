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
    const input = name => preview.getByRole('textbox', { name, exact: true })
    const link = input('超长链接')
    const prefix = 'A'.repeat(296) + ' '
    const head = prefix + 'END'
    await link.fill('https://example.com/reference')
    await input('发货人').fill(head)
    assert.equal(await link.inputValue(), 'https://example.com/reference')
    const unbroken = 'A'.repeat(301)
    await input('发货人').fill(unbroken)
    assert.equal(await input('发货人').inputValue(), '')
    assert.equal(await link.inputValue(), 'https://example.com/reference\n*' + unbroken)
    await input('发货人').dblclick({ position: { x: 30, y: 20 } })
    await page.getByRole('textbox', { name: '编辑内容', exact: true }).fill(prefix + 'SHIPPER')
    await page.getByRole('button', { name: '确定采用', exact: true }).click()
    await input('收货人').fill(prefix + 'CONSIGNEE')
    assert.equal(await link.inputValue(), 'https://example.com/reference\n*SHIPPER\n**CONSIGNEE\n***CONSIGNEE')
    await preview.locator('label.el-checkbox').filter({ hasText: '同收货人' }).click()
    await input('通知方').dblclick({ position: { x: 30, y: 20 } })
    await page.getByRole('textbox', { name: '编辑内容', exact: true }).fill(prefix + 'NOTIFY')
    await page.getByRole('button', { name: '确定采用', exact: true }).click()
    assert.equal(await link.inputValue(), 'https://example.com/reference\n*SHIPPER\n**CONSIGNEE\n***NOTIFY')
    for (const name of ['发货人', '收货人', '通知方']) assert.equal(await input(name).inputValue(), prefix)
    await link.dblclick()
    await page.getByRole('textbox', { name: '编辑内容', exact: true }).fill('https://example.com/new')
    await page.getByRole('button', { name: '确定采用', exact: true }).click()
    assert.equal(await link.inputValue(), 'https://example.com/new\n*SHIPPER\n**CONSIGNEE\n***NOTIFY')
    await preview.getByRole('button', { name: '保存草稿', exact: true }).click()
    assert.equal(await preview.locator('.bill-detail-long-link-field.is-modified').count(), 0)
    for (const [name, excess] of [['发货人', 'SHIPPER'], ['收货人', 'CONSIGNEE'], ['通知方', 'NOTIFY']]) {
      await input(name).dblclick({ position: { x: 30, y: 20 } })
      const editor = page.getByRole('textbox', { name: '编辑内容', exact: true })
      assert.equal(await editor.inputValue(), prefix + excess, 'The editor retains the full party text')
      await editor.fill(head)
      await page.getByRole('button', { name: '确定采用', exact: true }).click()
    }
    assert.equal(await link.inputValue(), 'https://example.com/new')
    assert.equal(await preview.locator('.bill-detail-long-link-field.is-modified').count(), 1)
    await page.close()
  }
  console.log('PASS: party overflow, notify sync, manual content and draft highlights in both versions')
} finally { await browser.close() }
