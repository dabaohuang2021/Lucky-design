import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const base = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
  const page = await browser.newPage({ viewport: { width: 1760, height: 1100 } })
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  page.setDefaultTimeout(10000)

  await page.goto(base + '/?review=pre-review-agent#patterns')
  const review = page.getByRole('dialog', { name: '需求说明', exact: true })
  if (await review.isVisible().catch(() => false)) {
    await review.getByRole('button', { name: '关闭需求说明' }).click()
  }

  const list = page.locator('#pattern-list')
  const detail = page.locator('#pattern-detail')
  const guide = detail.locator('.bill-port-rules')
  const showGuide = async () => {
    if (!(await guide.isVisible().catch(() => false))) await detail.getByRole('button', { name: '填写引导', exact: true }).click()
    await guide.waitFor()
    return guide
  }
  const hideGuide = async () => {
    if (await guide.isVisible().catch(() => false)) await guide.getByRole('button', { name: '关闭填写引导' }).click()
    await guide.waitFor({ state: 'hidden' })
  }
  const agent = list.getByRole('button', { name: 'Agent 助手', exact: true })
  const assistant = page.getByRole('complementary', { name: 'Agent 助手', exact: true })
  await agent.click()
  await assistant.getByRole('button', { name: '最新通过预审', exact: true }).click()

  const firstReady = assistant.locator('.pre-review-assistant__list > li').first()
  await firstReady.locator('.pre-review-assistant__priority').filter({ hasText: '资料齐全，浏览整单后即可提交' }).waitFor()
  const readyBill = await firstReady.locator('strong').innerText()
  await firstReady.getByRole('button').click()

  assert.equal(await detail.locator('.bill-detail-form__body > .pre-review-briefing').count(), 0, 'pre-review does not insert a new form section')
  await page.waitForTimeout(200)
  assert.equal(await guide.isVisible().catch(() => false), false, 'a ready ticket does not auto-open the fill guide')
  await showGuide()
  const briefing = guide.locator('.pre-review-briefing')
  await briefing.getByText('来自 Agent · 最新通过预审', { exact: true }).waitFor()
  await briefing.getByText('预审未发现待处理项。请浏览整单，再决定是否提交。', { exact: true }).waitFor()
  await briefing.getByLabel('系统已处理').getByText('已完成', { exact: true }).waitFor()
  await briefing.getByText(/从客户补充邮件提取并回填货描/).waitFor()
  assert.equal(await guide.locator('.bill-port-rules__group').count(), 2, 'existing fill rules remain in the same floating window')
  await hideGuide()
  await detail.getByRole('button', { name: '提交船公司', exact: true }).click()
  await showGuide()
  await guide.getByText('已模拟提交 · 未发送船公司', { exact: true }).waitFor()
  await hideGuide()
  await detail.getByRole('button', { name: '返回列表', exact: true }).click()

  await assistant.getByRole('button', { name: '最新通过预审', pressed: true }).waitFor()
  const session = assistant.getByRole('region', { name: '本次会话提效记录' })
  await session.waitFor()
  const sessionText = (await session.innerText()).replace(/\s+/g, ' ')
  assert.match(sessionText, /助手打开 1 票/)
  assert.match(sessionText, /保存或提交 1 票/)
  assert.match(sessionText, /重新判定 1 票/)
  assert.equal(await assistant.getByText(readyBill, { exact: true }).count(), 0, 'submitted result leaves the ready queue')

  await assistant.getByRole('button', { name: '即将截单', exact: true }).click()
  const firstCutoff = assistant.locator('.pre-review-assistant__list > li').first()
  await firstCutoff.getByText('建议查看', { exact: true }).waitFor()
  assert.equal(await firstCutoff.locator('.pre-review-assistant__row-identity > .pre-review-assistant__recommended + strong').count(), 1, 'recommended tag sits before the bill number')
  const conflictResult = assistant.locator('.pre-review-assistant__list > li').filter({ hasText: 'COSU69287·10521' })
  await conflictResult.getByRole('button').click()

  await guide.waitFor()
  await briefing.getByText('来自 Agent · 即将截单', { exact: true }).waitFor()
  const initialHeadline = await briefing.locator('strong').first().innerText()
  const initialCount = Number(initialHeadline.match(/\d+/)?.[0])
  assert.ok(initialCount >= 2, 'the conflict sample exposes multiple remaining issues')
  assert.ok(await briefing.locator('li').count() >= 3, 'issues are grouped by form module')
  await briefing.getByRole('button', { name: /^定位问题：/ }).first().click()
  await detail.locator('.review-location-highlight').waitFor()
  await guide.waitFor({ state: 'hidden' })

  await detail.getByRole('textbox', { name: '发货人', exact: true }).fill('LUCKY LOGISTICS CO., LTD.')
  await page.waitForTimeout(200)
  assert.equal(await guide.isVisible().catch(() => false), false, 'editing after a manual close does not reopen the fill guide')
  await showGuide()
  await page.waitForFunction(({ selector, before }) => {
    const text = document.querySelector(selector + ' strong')?.textContent ?? ''
    const count = Number(text.match(/\d+/)?.[0])
    return Number.isFinite(count) && count < before
  }, { selector: '#pattern-detail .bill-port-rules .pre-review-briefing', before: initialCount })
  assert.match(await briefing.locator('strong').first().innerText(), /还有 \d+ 项需要你处理/)

  await page.goto(base + '/?review=pre-review-agent&record=row-8#pattern-detail')
  await detail.locator('.bill-detail-preview').waitFor()
  await guide.waitFor()
  assert.equal(await detail.locator('.bill-detail-error-count').getAttribute('aria-label'), '10 项错误')
  assert.equal(await briefing.locator('.pre-review-briefing__summary strong').innerText(), '还有 10 项需要你处理')
  const modules = await briefing.locator('.pre-review-briefing__items > li h4').evaluateAll(nodes => nodes.map(node => node.firstChild?.textContent?.trim() ?? ''))
  assert.deepEqual(modules, ['文件信息', '相关方', '申报与条款', '费用与用箱', '箱号列表', '模板导入'])
  await briefing.locator('.pre-review-briefing__items > li').filter({ hasText: '模板导入' })
    .getByRole('button', { name: '查看异常：模板导入', exact: true }).click()
  await guide.waitFor({ state: 'hidden' })
  await detail.locator('.bill-template-issues > summary.review-location-highlight').waitFor()

  const baseline = await browser.newContext({ viewport: { width: 1760, height: 1100 } })
  const baselinePage = await baseline.newPage()
  await baselinePage.goto(base + '/?record=row-15#pattern-detail')
  await baselinePage.locator('#pattern-detail .bill-detail-workspace').waitFor()
  assert.equal(await baselinePage.locator('.pre-review-briefing').count(), 0, 'baseline detail does not load the proposal briefing')
  assert.equal(await baselinePage.locator('.bill-detail-port-rules__count').count(), 0, 'baseline fill-rule entry has no pre-review badge')
  assert.equal(await baselinePage.getByRole('button', { name: 'Agent 助手', exact: true }).count(), 0, 'baseline list does not load the proposal assistant')
  await baseline.close()

  assert.deepEqual(pageErrors, [])
  console.log('PASS: proposal-only detail briefing, grouped live issues, recommended-first reason, continuous context, session metrics and baseline isolation')
} finally {
  await browser.close()
}
