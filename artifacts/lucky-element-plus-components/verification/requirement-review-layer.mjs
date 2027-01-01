import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  await page.goto(`${process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'}/#patterns`, { waitUntil: 'networkidle' })
  await page.locator('#pattern-list .pattern-bill-cell .pattern-cell-action:visible').first().click()
  const detail = page.locator('.bill-detail-preview')
  await detail.getByRole('tab', { name: /预览件记录/ }).click()
  await detail.locator('.bill-preview-records__actions:visible').first().getByRole('button', { name: '联系客户' }).click()
  const reply = page.locator('.bill-reply-dialog.el-dialog:visible')
  await reply.waitFor()
  const assertCloseHover = async (button) => {
    const hoverSurface = () => button.evaluate(el => {
      const style = getComputedStyle(el, '::before')
      return { background: style.backgroundColor, width: style.width, height: style.height, radius: style.borderRadius }
    })
    await button.hover()
    assert.deepEqual(await hoverSurface(), {
      background: 'rgb(245, 247, 250)', width: '24px', height: '24px', radius: '4px',
    })
    const offset = await button.evaluate(el => {
      const bounds = el.getBoundingClientRect()
      const icon = el.querySelector('svg').getBoundingClientRect()
      const surface = getComputedStyle(el, '::before')
      return {
        x: icon.left + icon.width / 2 - (bounds.left + parseFloat(surface.left)),
        y: icon.top + icon.height / 2 - (bounds.top + parseFloat(surface.top)),
      }
    })
    assert.ok(Math.abs(offset.x) <= 0.5 && Math.abs(offset.y) <= 0.5,
      `close icon must be centered on its hover surface (offset ${offset.x}px, ${offset.y}px)`)
  }
  const replyGeometry = await reply.evaluate(el => {
    const shell = el.getBoundingClientRect()
    const title = el.querySelector('.el-dialog__title')
    const range = document.createRange()
    range.selectNodeContents(title)
    const text = range.getBoundingClientRect()
    const body = el.querySelector('.el-dialog__body').getBoundingClientRect()
    return { titleCenter: text.top + text.height / 2 - shell.top, bodyTop: Math.round(body.top - shell.top) }
  })
  const reference = await reply.evaluate(el => {
    const shell = getComputedStyle(el)
    const title = getComputedStyle(el.querySelector('.el-dialog__title'))
    const close = getComputedStyle(el.querySelector('.el-dialog__close'))
    return { padding: shell.padding, border: shell.borderColor, radius: shell.borderRadius, shadow: shell.boxShadow, titleSize: title.fontSize, titleLine: title.lineHeight, titleWeight: title.fontWeight, titleColor: title.color, closeColor: close.color }
  })
  const replyClose = reply.getByRole('button', { name: '关闭此对话框' })
  await assertCloseHover(replyClose)
  await replyClose.click()
  await reply.waitFor({ state: 'hidden' })
  const guideTrigger = detail.getByRole('button', { name: '填写引导', exact: true })
  await guideTrigger.click()
  const guide = detail.locator('.bill-port-rules:visible')
  await guide.waitFor()
  const guideStyles = await guide.evaluate(el => {
    const shell = getComputedStyle(el)
    const title = getComputedStyle(el.querySelector('header h2'))
    const close = getComputedStyle(el.querySelector('header button'))
    return { padding: shell.padding, border: shell.borderColor, radius: shell.borderRadius, shadow: shell.boxShadow, titleSize: title.fontSize, titleLine: title.lineHeight, titleWeight: title.fontWeight, titleColor: title.color, closeColor: close.color }
  })
  assert.deepEqual(guideStyles, reference, 'port guide frame follows reply dialog tokens')
  const guideGeometry = await guide.evaluate(el => {
    const shell = el.getBoundingClientRect()
    const title = el.querySelector('header h2')
    const range = document.createRange()
    range.selectNodeContents(title)
    const text = range.getBoundingClientRect()
    const body = el.querySelector('.bill-port-rules__body')
    return {
      titleCenter: text.top + text.height / 2 - shell.top,
      bodyTop: Math.round(body.getBoundingClientRect().top - shell.top),
      bodyOverflow: getComputedStyle(body).overflowY,
      groupTitles: [...body.querySelectorAll('h3')].map(title => title.textContent.trim()),
      cardBackgrounds: [...body.querySelectorAll('.bill-port-rules__card')].map(card => getComputedStyle(card).backgroundColor),
      customsHeadings: [...body.querySelectorAll('.bill-port-rules__group:last-child h4')].map(title => title.textContent.trim()),
      markedHeadings: [...body.querySelectorAll('h4')].filter(title => title.querySelector('svg')).map(title => title.textContent.trim()),
      frameBackground: getComputedStyle(el).backgroundColor,
    }
  })
  assert.ok(Math.abs(guideGeometry.titleCenter - replyGeometry.titleCenter) <= 2, 'guide title aligns with reply dialog')
  assert.equal(guideGeometry.bodyTop, replyGeometry.bodyTop)
  assert.equal(guideGeometry.bodyOverflow, 'auto')
  assert.deepEqual(guideGeometry.groupTitles, ['客户备注', '海关规则'])
  assert.equal(guideGeometry.cardBackgrounds.length, 2)
  assert.deepEqual(guideGeometry.customsHeadings, ['截单与单证', '货物及相关方信息', '表单填写提醒'])
  assert.deepEqual(guideGeometry.markedHeadings, ['截单与单证', '货物及相关方信息'])
  assert.ok(guideGeometry.cardBackgrounds.every(color => color !== 'rgba(0, 0, 0, 0)' && color !== guideGeometry.frameBackground))
  await guideTrigger.press('Escape')
  await guide.waitFor({ state: 'hidden' })
  assert.ok(await detail.isVisible(), 'closing the guide with Escape keeps the preview open')
  await guideTrigger.click()
  const guideClose = guide.getByRole('button', { name: '关闭填写引导' })
  await assertCloseHover(guideClose)
  await guideClose.click()
  await guide.waitFor({ state: 'hidden' })
  await detail.getByRole('button', { name: '演示说明' }).click()
  const panel = page.getByRole('dialog', { name: '需求说明' })
  await panel.waitFor()
  const reviewStyles = await panel.evaluate(el => {
    const shell = getComputedStyle(el)
    const title = getComputedStyle(el.querySelector('.lucky-floating-frame__header h2'))
    const close = getComputedStyle(el.querySelector('.lucky-floating-frame__close'))
    return { padding: shell.padding, border: shell.borderColor, radius: shell.borderRadius, shadow: shell.boxShadow, titleSize: title.fontSize, titleLine: title.lineHeight, titleWeight: title.fontWeight, titleColor: title.color, closeColor: close.color }
  })
  assert.deepEqual(reviewStyles, reference, 'review frame follows reply dialog tokens')
  await assertCloseHover(panel.getByRole('button', { name: '关闭需求说明' }))
  await panel.getByRole('button', { name: '客户多次提交补料资料', exact: true }).click()
  const reviewGeometry = await panel.evaluate(el => {
    const shell = el.getBoundingClientRect()
    const title = el.querySelector('.review-panel__title-back')
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT)
    let node
    while ((node = walker.nextNode())) if (node.textContent?.trim()) break
    const range = document.createRange()
    range.selectNodeContents(node)
    const text = range.getBoundingClientRect()
    const titleBox = title.getBoundingClientRect()
    const body = el.querySelector('.review-panel__body').getBoundingClientRect()
    const close = el.querySelector('.lucky-floating-frame__close').getBoundingClientRect()
    return { titleCenter: text.top + text.height / 2 - shell.top, bodyTop: Math.round(body.top - shell.top), titleRight: titleBox.right, closeLeft: close.left }
  })
  assert.ok(Math.abs(reviewGeometry.titleCenter - replyGeometry.titleCenter) <= 2, 'title aligns with reply dialog')
  assert.equal(reviewGeometry.bodyTop, replyGeometry.bodyTop, 'content starts at the same vertical position as reply dialog')
  assert.ok(reviewGeometry.titleRight <= reviewGeometry.closeLeft, 'title does not overlap close action')
  const box = await panel.boundingBox()
  await page.mouse.move(box.x + 40, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(box.x - 650, box.y + 380, { steps: 10 })
  await page.mouse.up()
  const moved = await panel.boundingBox()
  assert.ok(moved.x < box.x && moved.y > box.y)
  assert.equal(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('.review-panel'), { x: moved.x + 30, y: moved.y + 100 }), true)
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.waitForFunction(() => { const r = document.querySelector('.review-panel')?.getBoundingClientRect(); return r && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth })
  assert.ok(await panel.getByRole('button', { name: '关闭需求说明' }).isVisible())
  console.log('PASS: reply, port guide and review frame styles; review stacking after drag')
} finally { await browser.close() }
