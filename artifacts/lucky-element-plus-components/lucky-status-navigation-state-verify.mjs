import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser=await chromium.launch()
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 await page.goto('http://127.0.0.1:4174/#navigation',{waitUntil:'networkidle'})
 const groups=page.locator('#navigation .lucky-status-filter')
 for (const group of await groups.all()) {
  const child=()=>group.locator('.lucky-status-filter__children .el-radio-button').first()
  const active=()=>group.locator('.lucky-status-filter__children .el-radio-button.is-active')
  assert.equal(await active().count(),0)
  await child().click()
  assert.equal(await active().count(),1)
  await child().click()
  assert.equal(await active().count(),0,'Second click clears sub-status')
  await child().click()
  const primary=group.locator('.lucky-filter-group')
  await primary.locator('label').filter({hasText:'已关闭'}).click()
  await primary.locator('label').filter({hasText:'待处理'}).click()
  assert.equal(await active().count(),0,'Switching parent must not restore a stale child filter')
 }
 console.log('PASS: default and unread navigation have deselectable children and no stale sub-status')
} finally {await browser.close()}
