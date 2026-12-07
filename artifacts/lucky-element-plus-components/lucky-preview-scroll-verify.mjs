import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1453, height: 1315 } })
try {
  await page.goto('http://127.0.0.1:4174/#selection', { waitUntil: 'networkidle' })
  const opener = page.getByRole('button', { name: '视口预览', exact: true })
  for (const exit of ['button', 'escape']) {
    await opener.scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollBy({ top: -120, behavior: 'instant' }))
    await page.waitForTimeout(250)
    const before = await page.evaluate(() => ({ x: scrollX, y: scrollY }))
    await opener.click()
    await page.locator('.pattern-frame--preview').waitFor()
    if (exit === 'button') await page.getByRole('button', { name: '关闭预览', exact: true }).click()
    else await page.keyboard.press('Escape')
    await page.locator('.pattern-frame--preview').waitFor({ state: 'hidden' })
    await page.waitForTimeout(300)
    const after = await page.evaluate(() => ({ x: scrollX, y: scrollY }))
    console.log({ exit, before, after })
    assert.deepEqual(after, before, `${exit}: restore the source page scroll position`)
    assert.ok(await opener.evaluate(el => el === document.activeElement), 'Return keyboard focus to the opener')
    assert.equal(await page.locator('.site-header[inert]').count(), 0)
  }
  console.log('Preview button/Escape close preserve source scroll and return focus: passed')
} finally {
  await browser.close()
}
