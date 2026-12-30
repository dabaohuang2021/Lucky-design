import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
const base = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
const [main, child, sibling] = ['COSU69278·10512', 'COSU69279·10513', 'COSU69289·10523']

try {
  for (const demo of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(base + (demo ? '/?review=list#patterns' : '/#patterns'))
    const list = page.locator('#pattern-list')
    if (demo) await page.getByRole('button', { name: '关闭需求说明', exact: true }).click()
    else await list.getByRole('button', { name: '视口预览', exact: true }).click()
    const bill = name => list.getByRole('button', { name, exact: true })
    const detail = page.locator('.bill-detail-preview')
    const type = detail.getByRole('radiogroup', { name: '单据类型' })
    const split = page.getByRole('dialog', { name: '拆单改单票', exact: true })
    const rows = split.locator('tbody tr')
    const confirm = split.getByRole('group', { name: '确认拆单结果' })
    const start = async () => {
      await type.getByText('单票', { exact: true }).click()
      await rows.first().waitFor()
    }
    const closeDetail = () => detail.getByRole('button', { name: '返回列表', exact: true }).click()
    const choose = async (index, col, value) => {
      const select = rows.nth(index).locator('td').nth(col).locator('.el-select')
      await select.click()
      const id = await select.getByRole('combobox').getAttribute('aria-controls')
      await page.locator('#' + id).getByRole('option', { name: value, exact: true }).click()
    }
    const review = async () => {
      await split.getByRole('button', { name: '确定', exact: true }).click()
      await confirm.waitFor()
      return confirm.innerText()
    }
    const commit = () => confirm.getByRole('button', { name: '确定', exact: true }).click()
    const expectError = async (message) => {
      const error = split.getByRole('alert').getByText(message, { exact: true })
      await error.waitFor()
      assert.equal(await error.evaluate(el => getComputedStyle(el).color), 'rgb(255, 87, 51)', 'Use the standard danger primary for validation messages')
      await split.getByRole('button', { name: '确定', exact: true }).click()
      assert.equal(await confirm.isVisible(), false)
    }
    const verify = async (number, kind, related = '') => {
      assert.equal(await bill(number).locator('..').locator('.el-tag').innerText(), kind)
      const result = await bill(number).evaluate(el => el.closest('tr').querySelector('.pattern-related-bill > span:last-child')?.textContent ?? '')
      assert.equal(result, related)
      await bill(number).click()
      assert.equal(await type.getByRole('radio', { name: kind === '单票' ? '单票' : '拆单', exact: true }).isChecked(), true)
      await closeDetail()
    }

    await bill('COSU69273·10507').click()
    assert.equal(await type.getByRole('radio', { name: '拆单', exact: true }).isDisabled(), true)
    assert.equal(await split.count(), 0)
    await closeDetail()

    const tagStyle = tag => tag.evaluate(el => {
      const { backgroundColor, borderColor, color, fontSize, paddingInline } = getComputedStyle(el)
      return [backgroundColor, borderColor, color, fontSize, paddingInline]
    })
    const listTagStyle = await tagStyle(bill(main).locator('..').locator('.el-tag'))
    const headerStyle = cell => cell.evaluate(el => {
      const { backgroundColor, color, fontSize, fontWeight, height } = getComputedStyle(el)
      return [backgroundColor, color, fontSize, fontWeight, height]
    })
    const listHeaderStyle = await headerStyle(list.getByRole('columnheader', { name: '提单号', exact: true }))
    await bill(demo ? main : child).click()
    await start()
    assert.equal(await rows.count(), 3)
    const shortcuts = split.locator('.bill-merged-split-shortcuts')
    const currentOnly = shortcuts.getByRole('button', { name: '仅当前单据转为单票', exact: true })
    const wholeGroup = shortcuts.getByRole('button', { name: '整个拆单组改为单票', exact: true })
    const shortcutStyle = button => button.evaluate(el => {
      const { backgroundColor, borderColor, color } = getComputedStyle(el)
      return [backgroundColor, borderColor, color, el.getAttribute('aria-pressed')]
    })
    assert.deepEqual(await shortcutStyle(currentOnly), await shortcutStyle(wholeGroup))
    const left = await currentOnly.boundingBox()
    const right = await wholeGroup.boundingBox()
    assert.equal(Math.round(right.x - left.x - left.width), 8)
    assert.equal(await split.getByRole('status').count(), 0)
    assert.equal(await split.getByText('已提交船公司的委托不可修改关系。', { exact: false }).count(), 0)
    assert.equal(await rows.first().evaluate(row => getComputedStyle(row.cells[3]).backgroundColor === getComputedStyle(row.cells[2]).backgroundColor), true)
    assert.equal(await split.getByRole('columnheader', { name: '当前关系', exact: true }).count(), 0)
    const identityTags = rows.locator('td:nth-child(2) small + .el-tag')
    assert.deepEqual(await identityTags.allTextContents(), ['主单', '子单', '子单'])
    assert.deepEqual(await tagStyle(identityTags.first()), listTagStyle)
    assert.equal(await rows.first().locator('td').first().evaluate(cell => getComputedStyle(cell).fontSize), '14px')
    assert.equal(await split.locator('.bill-merged-split-table.lucky-table').count(), 1)
    assert.deepEqual(await headerStyle(split.getByRole('columnheader', { name: '提单号', exact: true })), listHeaderStyle)
    await split.getByRole('button', { name: '预览原始邮件：' + child, exact: true }).click()
    const mail = page.getByRole('dialog', { name: '邮件详情', exact: true })
    assert.match(await mail.getByRole('article', { name: '委托正文' }).innerText(), new RegExp(child))
    await mail.getByRole('button', { name: '关闭', exact: true }).click()
    await mail.waitFor({ state: 'hidden' })
    const summary = await review()
    if (demo) assert.ok(summary.includes('转为单票：' + [main, child, sibling].join('、')))
    else {
      assert.ok(summary.includes('转为单票：' + child))
      assert.ok(summary.includes('保留拆单：' + main + '（主单）、' + sibling + '（子单）'))
    }
    await page.keyboard.press('Escape')
    await confirm.waitFor({ state: 'hidden' })
    assert.equal(await split.isVisible(), true)
    await split.getByRole('button', { name: '取消', exact: true }).click()
    assert.equal(await type.getByRole('radio', { name: '拆单', exact: true }).isChecked(), true)
    await start()
    if (demo) {
      await currentOnly.click()
      assert.deepEqual(await rows.locator('td:first-child').allTextContents(), ['转为单票', '保留拆单', '保留拆单'])
      assert.equal(await rows.nth(0).locator('td').nth(3).getByRole('combobox').count(), 0)
      for (const i of [1, 2]) {
        assert.equal(await rows.nth(i).locator('td').nth(3).getByRole('combobox').isEnabled(), true)
      }
      await expectError('保留拆单时，请指定一个主单。')
      await wholeGroup.click()
      await choose(1, 0, '保留拆单')
      await expectError('保留拆单时，请指定一个主单。')
      await choose(1, 3, '主单')
      await expectError('保留拆单时，请指定至少一个子单。')
      await choose(2, 0, '保留拆单')
      await choose(2, 3, '主单')
      await expectError('一个拆单组只能有一个主单。')
      await choose(2, 3, '子单')
      assert.ok((await review()).includes('保留拆单：' + child + '（主单）、' + sibling + '（子单）'))
    } else {
      await choose(0, 0, '转为单票')
      assert.ok((await review()).includes('转为单票：' + [main, child, sibling].join('、')))
      await confirm.getByRole('button', { name: '取消', exact: true }).click()
      await confirm.waitFor({ state: 'hidden' })
      await currentOnly.click()
      assert.deepEqual(await rows.locator('td:first-child').allTextContents(), ['保留拆单', '转为单票', '保留拆单'])
      await wholeGroup.click()
      assert.deepEqual(await rows.locator('td:first-child').allTextContents(), ['转为单票', '转为单票', '转为单票'])
      await wholeGroup.click()
      await shortcuts.getByText('快捷处理', { exact: true }).hover()
      await wholeGroup.evaluate(async el => { await Promise.all(el.getAnimations().map(animation => animation.finished.catch(() => {}))) })
      assert.deepEqual(await shortcutStyle(currentOnly), await shortcutStyle(wholeGroup))
      await currentOnly.click()
      await review()
    }
    await commit()
    await split.waitFor({ state: 'hidden' })
    await closeDetail()
    await verify(main, demo ? '单票' : '主单', demo ? '' : sibling)
    await verify(child, demo ? '主单' : '单票', demo ? sibling : '')
    await verify(sibling, '子单', demo ? child : main)
    await bill(sibling).click()
    await start()
    await currentOnly.click()
    assert.deepEqual(await rows.locator('td:first-child').allTextContents(), ['保留拆单', '转为单票'])
    await expectError('保留拆单时，请指定至少一个子单。')
    await wholeGroup.click()
    assert.ok((await review()).includes('转为单票：' + (demo ? child : main) + '、' + sibling))
    await commit()
    await split.waitFor({ state: 'hidden' })
    await closeDetail()
    for (const number of [main, child, sibling]) await verify(number, '单票')
    assert.deepEqual(errors, [])
    await page.close()
  }
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.goto(base + '/?review=list#patterns')
  await page.getByRole('button', { name: '关闭需求说明', exact: true }).click()
  const list = page.locator('#pattern-list')
  await list.locator('.el-pagination__sizes .el-select').click()
  await page.getByRole('option', { name: '50条/页', exact: true }).click()
  const submittedBill = 'COSU69294·10528'
  await list.getByRole('button', { name: 'COSU69295·10529', exact: true }).click()
  const detail = page.locator('.bill-detail-preview')
  await detail.getByRole('radiogroup', { name: '单据类型' }).getByText('单票', { exact: true }).click()
  const split = page.getByRole('dialog', { name: '拆单改单票', exact: true })
  const locked = split.getByRole('combobox', { name: '处理方式 ' + submittedBill, exact: true })
  await locked.waitFor()
  assert.equal(await locked.isDisabled(), true)
  await split.getByRole('button', { name: '整个拆单组改为单票', exact: true }).click()
  await split.getByRole('alert').getByText('方案会改变已提交船公司的委托关系，请调整后重试。', { exact: true }).waitFor()
  await split.getByRole('button', { name: '确定', exact: true }).click()
  assert.equal(await split.getByRole('group', { name: '确认拆单结果' }).isVisible(), false)
  assert.equal(await detail.getByRole('radio', { name: '拆单', exact: true }).isChecked(), true)
  await page.close()
  console.log('PASS: split group defaults, reassignment, validation, original mail, cancellation and list/detail parity in both versions')
} finally { await browser.close() }
