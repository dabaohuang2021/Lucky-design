import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.setDefaultTimeout(10000)
  await page.goto('http://127.0.0.1:4174/#patterns', { waitUntil: 'networkidle' })
  await page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible').first().click()
  const detail = page.locator('.bill-detail-preview')
  await detail.waitFor()
  const pdf = detail.locator('.bill-detail-document')
  const checkPdf = async () => {
    await pdf.waitFor({ state: 'visible' })
    await pdf.locator('.pattern-pdf-viewport[aria-busy="false"]').waitFor()
    const canvas = pdf.locator('canvas')
    assert.ok(await canvas.evaluate(el => el.width > 0 && el.height > 0 && getComputedStyle(el).visibility === 'visible'))
    assert.equal(await pdf.getByRole('alert').count(), 0)
  }
  await checkPdf()
  await detail.getByRole('tab', { name: /往来邮件/ }).click()
  await detail.getByRole('tab', { name: /提单补料/ }).click()
  await checkPdf()
  await detail.getByRole('button', { name: '返回列表', exact: true }).click()
  await page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible').first().click()
  await detail.waitFor()
  await detail.getByRole('tab', { name: /提单补料/ }).click()
  await checkPdf()
  console.log('PASS: PDF renders on first entry, after tab switch and after returning to the same bill')
} finally { await browser.close() }
