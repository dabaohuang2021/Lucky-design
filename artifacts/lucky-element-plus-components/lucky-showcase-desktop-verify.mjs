import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser=await chromium.launch()
try {
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.goto('http://127.0.0.1:4174/#feedback',{waitUntil:'networkidle'})
 for(const width of [1280,1440,1920,2560,3440]) {
  await page.setViewportSize({width,height:1000})
  for(const id of ['feedback','navigation','overlays']) {
   const section=page.locator('#'+id)
   const disclosure=section.locator('details.showcase-code')
   await disclosure.locator('summary').click()
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Overflow: ${id} at ${width}`)
   assert.ok((await disclosure.locator('pre').boundingBox()).height<=400,`Code area unbounded: ${id}`)
   await disclosure.locator('summary').click()
   if([1440,3440].includes(width)) await section.screenshot({path:`output/playwright/showcase-${id}-${width}.png`})
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS: feedback/navigation/overlays at 1280–3440px, expanded code contained, no page errors')
} finally {await browser.close()}
