import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#pattern-detail`, { waitUntil: 'networkidle' })
  await page.locator('.bill-detail-pattern').getByRole('button', { name: '预览详情', exact: true }).click()
  // Reproduce the shared frame stylesheet loading after the review stylesheet (e.g. HMR).
  const panel = page.getByRole('dialog', { name: '需求说明', exact: true })
  async function checkOpening(host) {
    await host.getByRole('button', { name: '演示说明', exact: true }).click()
    await panel.waitFor()
    const scope = await panel.evaluate(el => [...el.attributes].find(attr => attr.name.startsWith('data-v-')).name)
    await page.addStyleTag({ content: `.lucky-floating-frame[${scope}] { position: relative; }` })
    assert.equal(await panel.evaluate(el => getComputedStyle(el).position), 'fixed', 'shared frame must not override review positioning')
    const original = await panel.boundingBox()
    assert.equal(original.y, 96)
    assert.equal(original.x + original.width, 1847 - 24)
    const header = panel.locator('.lucky-floating-frame__header')
    const box = await header.boundingBox()
    await page.mouse.move(box.x + 70, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(90, 850, { steps: 8 })
    await page.mouse.up()
    assert.ok((await panel.boundingBox()).x < original.x - 100)
    await panel.getByRole('button', { name: '关闭需求说明' }).click()
    await panel.waitFor({ state: 'hidden' })
    await host.getByRole('button', { name: '演示说明', exact: true }).click()
    await panel.waitFor()
    assert.deepEqual(await panel.boundingBox(), original, 'reopening starts at top-right, not the previous dragged position')
    await panel.getByRole('button', { name: '关闭需求说明' }).click()
  }
  await checkOpening(page.locator('.bill-detail-preview'))
  await page.locator('.bill-detail-preview').getByRole('button', { name: '返回列表', exact: true }).click()
  await checkOpening(page.locator('#pattern-list.pattern-frame--preview'))
  console.log('PASS: list/detail initial top-right position and reset after dragging and reopening')
} finally { await browser.close() }
