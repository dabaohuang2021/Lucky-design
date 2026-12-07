import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1669, height: 1315 } })
const errors = []
page.on('pageerror', error => errors.push(String(error)))
try {
  await page.goto('http://127.0.0.1:4174/#patterns', { waitUntil: 'networkidle' })
  await page.addStyleTag({ content: 'html{scroll-behavior:auto}' })
  await page.locator('#patterns').scrollIntoViewIfNeeded()
  const kinds = await page.locator('#patterns .el-table__body .pattern-bill-cell > .el-tag:visible').allTextContents()
  assert.deepEqual([...new Set(kinds)].sort(), ['主单', '单票', '合票', '子单'].sort())
  for (const [tone, foreground, background] of [
    ['urgent', 'rgb(255, 255, 255)', 'rgb(255, 87, 51)'],
    ['remaining', 'rgb(255, 87, 51)', 'rgba(0, 0, 0, 0)'],
    ['overdue', 'rgb(242, 122, 0)', 'rgb(255, 242, 230)'],
  ]) {
    const target = page.locator(`.pattern-countdown--${tone}`).first()
    assert.ok(await target.isVisible(), `${tone} sample visible`)
    assert.deepEqual(await target.evaluate(el => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]), [foreground, background])
  }
  const exception = page.locator('#patterns .pattern-status-cell .el-tag').filter({ hasText: '异常' }).first()
  await exception.hover()
  await page.getByRole('tooltip').filter({ hasText: '数量不匹配' }).waitFor()
  const selectedSubject = await page.locator('#patterns .pattern-content-text').first().innerText()
  await page.locator('#patterns .pattern-content-text').first().click()
  const mail = page.locator('.pattern-mail-dialog:visible')
  await mail.waitFor()
  await mail.locator('.pattern-mail-heading strong').hover()
  await page.waitForTimeout(400)
  assert.ok((await mail.innerText()).includes('发件人'))
  assert.ok((await mail.locator('.pattern-mail-heading strong').innerText()).includes(selectedSubject))
  assert.equal(await mail.locator('.pattern-mail-attachments li').count(), 6)
  await page.screenshot({ path: 'output/mail-detail-verified.png' })
  const singleDownload = page.waitForEvent('download')
  await mail.getByRole('link', { name: '下载提单补料.pdf', exact: true }).click()
  assert.equal((await singleDownload).suggestedFilename(), '提单补料.pdf')
  const zipDownload = page.waitForEvent('download')
  await mail.getByRole('link', { name: '全部下载', exact: true }).click()
  assert.equal((await zipDownload).suggestedFilename(), '委托邮件附件.zip')
  await mail.getByRole('button', { name: '预览提单补料.pdf', exact: true }).click()
  const preview = page.locator('.pattern-attachment-dialog:visible')
  await preview.waitFor()
  await preview.locator('.pattern-pdf-viewport[aria-busy=false]').waitFor()
  assert.ok(await preview.locator('canvas').evaluate(el => el.width > 0 && el.height > 0 && el.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0))
  await preview.getByRole('button', { name: '放大', exact: true }).click()
  await preview.locator('.pattern-pdf-viewport[aria-busy=false]').waitFor()
  assert.ok((await preview.locator('.pattern-pdf-toolbar').innerText()).includes('125%'))
  const response = await page.request.get('http://127.0.0.1:4174/demo-mail/shipping-instruction.pdf')
  assert.ok((await response.body()).toString().startsWith('%PDF-1.4'))
  await page.waitForTimeout(900)
  await page.screenshot({ path: 'output/mail-attachment-verified.png' })
  await preview.getByRole('button', { name: 'CSV 装箱清单.csv', exact: true }).click()
  await page.waitForFunction(() => document.querySelector('.pattern-attachment-text')?.textContent.includes('DEMO1234567'))
  assert.equal(await preview.locator('canvas').count(), 0)
  await preview.locator('.el-dialog__headerbtn').click()
  await preview.waitFor({ state: 'hidden' })
  assert.ok(await mail.isVisible())
  await mail.getByRole('button', { name: '关闭', exact: true }).click()
  await mail.waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('Mail dialog, six attachments, PDF/CSV preview, downloads, four bill kinds, countdown tiers and exception tooltip: passed')
} finally {
  await browser.close()
}
