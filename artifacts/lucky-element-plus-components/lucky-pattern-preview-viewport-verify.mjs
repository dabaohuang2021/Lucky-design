import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
try {
  for (const width of [1440, 900, 600]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    await page.goto('http://127.0.0.1:4174/#patterns')
    const pattern = page.locator('#pattern-list')
    assert.equal(await pattern.locator('.lucky-product-navigation').count(), 1, 'The page pattern reuses the product navigation')
    await pattern.getByRole('button', { name: '视口预览' }).click()
    await page.locator('.pattern-frame--preview').waitFor()
    const size = await pattern.evaluate((el) => ({
      frame: el.getBoundingClientRect().width,
      navigation: el.querySelector('.lucky-product-navigation')?.getBoundingClientRect().width,
      content: el.querySelector('.pattern-frame__content')?.getBoundingClientRect().width,
    }))
    assert.equal(size.frame, width, `${width}px: preview fills the viewport`)
    assert.equal(size.navigation, width, `${width}px: product navigation fills the preview`)
    assert.equal(size.content, width, `${width}px: content follows the viewport, not a fixed canvas`)
    const accountName = pattern.locator('.lucky-product-navigation__account-name')
    assert.equal(await accountName.isVisible(), width === 1440, `${width}px: account uses the existing narrow-screen behavior`)
    assert.ok(await pattern.locator('.lucky-product-navigation__menu').getByText('更多设置').isVisible(), 'Overflow menu remains available')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Preview must not overflow the viewport')
    await page.getByRole('button', { name: '关闭预览' }).click()
    await page.close()
  }
  console.log('Product navigation and viewport-sized pattern preview: passed')
} finally {
  await browser.close()
}
