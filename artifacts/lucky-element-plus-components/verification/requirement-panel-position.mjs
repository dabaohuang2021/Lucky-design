import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1847, height: 1315 } })
  const baseUrl = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#pattern-detail`, { waitUntil: 'networkidle' })
  await page.locator('.bill-detail-pattern').getByRole('button', { name: '预览详情', exact: true }).click()
  // Reproduce the shared frame stylesheet loading after the review stylesheet (e.g. HMR).
  const panel = page.getByRole('dialog', { name: '需求说明', exact: true })
  async function checkOpening(host, detail = false) {
    await host.getByRole('button', { name: '演示说明', exact: true }).click()
    await panel.waitFor()
    const scope = await panel.evaluate(el => [...el.attributes].find(attr => attr.name.startsWith('data-v-')).name)
    await page.addStyleTag({ content: `.lucky-floating-frame[${scope}] { position: relative; }` })
    assert.equal(await panel.evaluate(el => getComputedStyle(el).position), 'fixed', 'shared frame must not override review positioning')
    const original = await panel.boundingBox()
    if (detail) {
      const header = await host.locator('.bill-detail-form__header').boundingBox()
      assert.ok(original.y >= header.y + header.height, 'the default panel starts below the detail header')
    } else assert.equal(original.y, 96)
    if (detail) assert.equal(original.x, 24)
    else assert.equal(original.x + original.width, 1847 - 24)
    const header = panel.locator('.lucky-floating-frame__header')
    const box = await header.boundingBox()
    await page.mouse.move(box.x + 70, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(detail ? 380 : 90, 850, { steps: 8 })
    await page.mouse.up()
    assert.ok(Math.abs((await panel.boundingBox()).x - original.x) > 100)
    await panel.getByRole('button', { name: '关闭需求说明' }).click()
    await panel.waitFor({ state: 'hidden' })
    await host.getByRole('button', { name: '演示说明', exact: true }).click()
    await panel.waitFor()
    assert.deepEqual(await panel.boundingBox(), original, 'reopening resets to the page default rather than the dragged position')
    await panel.getByRole('button', { name: '关闭需求说明' }).click()
  }
  await checkOpening(page.locator('.bill-detail-preview'), true)
  await page.locator('.bill-detail-preview').getByRole('button', { name: '返回列表', exact: true }).click()
  await checkOpening(page.locator('#pattern-list.pattern-frame--preview'))
  for (const width of [1280, 1600, 1920, 2560]) {
    await page.setViewportSize({ width, height: 1080 })
    await page.goto(baseUrl + '/?review=pre-review-agent&record=row-4#pattern-detail')
    await panel.waitFor()
    const detail = page.locator('.bill-detail-preview')
    for (const name of ['提交预览件', '保存草稿', 'AI 质检', '发送邮件', '复制链接', '提示帮助']) {
      await detail.getByRole('button', { name, exact: true }).click({ trial: true, timeout: 2500 })
    }
  }
  console.log('PASS: page defaults, drag/reset and unobstructed detail actions at four widths')
} finally { await browser.close() }
