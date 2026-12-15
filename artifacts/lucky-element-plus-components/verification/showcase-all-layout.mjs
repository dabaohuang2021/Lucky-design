import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
 const page = await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[]; page.on('pageerror',e=>errors.push(e.message))
 await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#selection`,{waitUntil:'networkidle'})
 for(const width of [1280,1440,1920,2560,3440]) {
  await page.setViewportSize({width,height:1080})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), `overflow ${width}`)
  const surfaces=await page.locator('#selection .demo-card, #forms .demo-card, #navigation .demo-card, #overlays .demo-card, #feedback .demo-card, .showcase-code').evaluateAll(nodes=>nodes.map(el=>{const s=getComputedStyle(el);return {radius:s.borderRadius,border:s.borderLeftWidth,padding:s.paddingLeft}}))
  assert.ok(surfaces.length>20)
  assert.ok(surfaces.every(s=>s.radius==='8px'&&s.border==='1px'&&parseFloat(s.padding)>=16),'consistent sample/code boundaries')
  assert.equal(await page.locator('.select-showcase__examples > div').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).borderRadius==='8px')),true)
 }
 await page.setViewportSize({width:1920,height:1080})
 for(const id of ['selection','component-select','forms','feedback','navigation','overlays','foundation']) {
  await page.locator(`#${id}`).screenshot({style:".site-header { visibility: hidden; }", path:`output/playwright/showcase-${id}.png`})
 }
 assert.deepEqual(errors,[])
 console.log('PASS: showcase surfaces and code unified, 1280–3440 no overflow, seven section screenshots')
} finally {await browser.close()}
