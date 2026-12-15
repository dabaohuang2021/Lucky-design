import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
 const page = await browser.newPage()
 await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#basic-controls`, { waitUntil: 'networkidle' })
 for (const width of [1280, 1920, 2560, 3440]) {
  await page.setViewportSize({ width, height: 1080 })
  const boxes = await page.evaluate(() => {
   const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { left:r.left, right:r.right, width:r.width } }
   return { main:rect('.site-main'), sidebar:rect('.site-sidebar'), sample:rect('.control-showcase'), code:rect('#basic-controls .showcase-code'), viewport:innerWidth }
  })
  assert.ok(boxes.main.width <= 1248, 'bounded document width')
  assert.ok(Math.abs((boxes.main.left-boxes.sidebar.right)-(width-boxes.main.right)) < 2, 'centered in remaining workspace')
  assert.ok(Math.abs(boxes.sample.width-boxes.code.width) < 1, 'code and examples share edges')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
 }
 await page.setViewportSize({ width:1920,height:1080 })
 await page.locator('#basic-controls .showcase-code summary').click()
 assert.ok(await page.getByLabel('按钮与输入代码', {exact:true}).isVisible())
 await page.locator('#basic-controls').screenshot({path:'output/playwright/centered-controls.png'})
 console.log('PASS: centered document, aligned code and examples, no overflow at 1280–3440')
} finally { await browser.close() }
