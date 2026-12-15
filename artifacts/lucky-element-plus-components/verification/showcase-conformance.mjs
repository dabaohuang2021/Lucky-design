import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
const browser = await chromium.launch()
const baseUrl = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${baseUrl}/#pattern-detail`, { waitUntil: 'networkidle' })
  await page.locator('#pattern-detail .bill-detail-workspace').waitFor()
  const deviations = await page.evaluate(() => {
    const failures = []
    const expectStyle = (selector, property, token) => {
      for (const el of document.querySelectorAll(selector)) {
        const probe = document.createElement('div')
        probe.style[property] = `var(${token})`
        el.appendChild(probe)
        const actual = getComputedStyle(el)[property]
        const expected = getComputedStyle(probe)[property]
        probe.remove()
        if (actual !== expected) failures.push({ selector, property, actual, expected })
      }
      if (!document.querySelector(selector)) failures.push({ selector, missing: true })
    }
    expectStyle('body', 'fontSize', '--lucky-font-size-body')
    expectStyle('body', 'lineHeight', '--lucky-line-height-body')
    expectStyle('.overview-links strong', 'lineHeight', '--lucky-line-height-h6')
    expectStyle('.component-heading h3', 'lineHeight', '--lucky-line-height-h5')
    expectStyle('.demo-grid, .demo-two-col', 'columnGap', '--lucky-space-16')
    expectStyle('.demo-button-row', 'gap', '--lucky-space-16')
    expectStyle('.foundation-card', 'borderRadius', '--lucky-radius-medium')
    expectStyle('.pattern-mail-file-type > span', 'fontSize', '--lucky-font-size-caption')
    expectStyle('.pattern-mail-file-type > span', 'lineHeight', '--lucky-line-height-caption')
    expectStyle('.pattern-mail-file-type > span', 'borderRadius', '--lucky-radius-small')
    expectStyle('.bill-detail-mail__message.is-expanded', 'boxShadow', '--lucky-effect-shadow-popover')
    expectStyle('.site-header', 'boxShadow', '--lucky-effect-shadow-navigation')
    return failures
  })
  console.log(JSON.stringify({ deviations }, null, 2))
  assert.deepEqual(deviations, [])
  for (const width of [1280, 1440, 1920, 2560, 3440]) {
    await page.setViewportSize({ width, height: 1080 })
    assert.deepEqual(await page.locator('.site-main, .site-header__inner').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).paddingLeft)), ['24px', '24px'])
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}`)
    const panes = await page.locator('.bill-detail-workspace__panes').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').map(parseFloat))
    assert.ok(Math.abs(panes[0] / (panes[0] + panes[1]) - 0.4) < 0.01)
  }
  await page.setViewportSize({ width: 1440, height: 1080 })
  await page.locator('#pattern-detail').getByRole('button', { name: '预览详情', exact: true }).click()
  await page.locator('.bill-detail-preview').getByRole('tab', { name: /往来邮件\s+\d+/, exact: true }).click()
  const badges = page.locator('.bill-detail-preview .pattern-mail-file-type > span')
  assert.equal(await badges.count(), 6)
  assert.ok(await badges.evaluateAll(nodes => nodes.every(el => el.getBoundingClientRect().right <= el.parentElement.getBoundingClientRect().right + 1)))
  await mkdir('output/playwright', { recursive: true })
  await page.screenshot({ path: 'output/playwright/showcase-conformance-mail.png' })
  await page.locator('.bill-detail-preview').getByRole('tab', { name: /预览件记录\s+\d+/, exact: true }).click()
  await page.locator('.bill-detail-preview .bill-preview-records__actions:visible').first().getByRole('button', { name: '联系客户' }).click()
  const reply = page.getByRole('dialog', { name: '回复邮件', exact: true })
  await reply.waitFor()
  await reply.locator('.bill-reply-ink summary').click()
  assert.ok(await reply.locator('.bill-reply-ink > div').isVisible())
  assert.ok(await reply.locator('.bill-reply-ink > div').evaluate(el => {
    const probe = document.createElement('div')
    probe.style.boxShadow = 'var(--lucky-effect-shadow-popover)'
    el.appendChild(probe)
    const matches = getComputedStyle(el).boxShadow === getComputedStyle(probe).boxShadow
    probe.remove()
    return matches
  }))
  await reply.getByRole('button', { name: '取消', exact: true }).click()
  await page.locator('.bill-detail-preview').getByRole('button', { name: '关闭预览', exact: true }).click()
  assert.deepEqual(errors, [])
  console.log('PASS: rendered typography, radii, spacing, desktop grid and elevation conform to Lucky tokens')
} finally { await browser.close() }
