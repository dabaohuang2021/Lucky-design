import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch()
const base = process.env.REVIEW_BASE_URL ?? 'http://127.0.0.1:4175'
const currentBill = 'COSU69273·10507'
const alternateMain = 'COSU69274·10508'
const siblingBill = 'COSU69275·10509'
const submittedBill = 'COSU69294·10528'

const openList = async page => {
  const list = page.locator('#pattern-list')
  if (new URL(page.url()).searchParams.get('review') === 'list') {
    await page.getByRole('button', { name: '关闭需求说明', exact: true }).click()
  } else {
    await list.getByRole('button', { name: '视口预览', exact: true }).click()
  }
  return list
}

try {
  for (const demo of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(base + (demo ? '/?review=list#patterns' : '/#patterns'))
    const list = await openList(page)
    const bill = name => list.getByRole('button', { name, exact: true })
    const detail = page.locator('.bill-detail-preview')
    const type = detail.getByRole('radiogroup', { name: '单据类型' })
    const dialog = page.getByRole('dialog', { name: '合单拆单', exact: true })
    const rows = dialog.locator('tbody tr')
    const confirm = dialog.getByRole('group', { name: '确认合单拆单' })
    const closeDetail = () => detail.getByRole('button', { name: '返回列表', exact: true }).click()
    const openConversion = async () => {
      await type.getByText('拆单', { exact: true }).click()
      await dialog.waitFor()
      await rows.first().waitFor()
    }
    const roleText = index => rows.nth(index).locator('td').first().innerText()
    const choose = async (index, value) => {
      const select = rows.nth(index).locator('td').first().locator('.el-select')
      await select.click()
      const id = await select.getByRole('combobox').getAttribute('aria-controls')
      await page.locator('#' + id).getByRole('option', { name: value, exact: true }).click()
    }
    const review = async () => {
      await dialog.getByRole('button', { name: '确定', exact: true }).click()
      await confirm.waitFor()
      return confirm.innerText()
    }
    const expectError = async message => {
      await dialog.getByRole('alert').getByText(message, { exact: true }).waitFor()
      await dialog.getByRole('button', { name: '确定', exact: true }).click()
      assert.equal(await confirm.isVisible(), false)
    }
    const verify = async (number, kind, related) => {
      assert.equal(await bill(number).locator('..').locator('.el-tag').innerText(), kind)
      const relatedText = await bill(number).evaluate(el => el.closest('tr').querySelector('.pattern-related-bill')?.textContent ?? '')
      assert.ok(relatedText.includes(related), `${number} related ${related}`)
    }

    await bill(currentBill).click()
    assert.equal(await type.getByRole('radio', { name: '合单', exact: true }).isChecked(), true)
    assert.equal(await type.getByRole('radio', { name: '拆单', exact: true }).isDisabled(), false)
    for (const label of ['单据类型', '付款方式', '显示费用', '货物申报类型']) {
      const group = detail.getByRole('radiogroup', { name: label, exact: true })
      const boxes = await group.locator('.el-radio').evaluateAll(elements => elements.map(element => {
        const rect = element.getBoundingClientRect()
        return { x: rect.x, width: rect.width }
      }))
      const gaps = boxes.slice(1).map((box, index) => Math.round(box.x - (boxes[index].x + boxes[index].width)))
      assert.ok(gaps.length > 0, `${label} 至少有两个选项`)
      assert.ok(gaps.every(gap => gap === 24), `${label} 选项间距应为 24px：${gaps.join(', ')}`)
    }
    const checkboxGroup = detail.locator('.bill-detail-display-options')
    const checkboxBoxes = await checkboxGroup.locator('.el-checkbox').evaluateAll(elements => elements.map(element => {
      const rect = element.getBoundingClientRect()
      return { x: rect.x, width: rect.width }
    }))
    const checkboxGaps = checkboxBoxes.slice(1).map((box, index) => Math.round(box.x - (checkboxBoxes[index].x + checkboxBoxes[index].width)))
    assert.ok(checkboxGaps.length > 0, '提单展示信息至少有两个选项')
    assert.ok(checkboxGaps.every(gap => gap === 24), `提单展示信息选项间距应为 24px：${checkboxGaps.join(', ')}`)
    await openConversion()

    assert.equal(await rows.count(), 3)
    assert.equal(await dialog.locator('.bill-merged-split-table.lucky-table').count(), 1)
    assert.equal(await dialog.getByRole('combobox').count(), 3)
    assert.equal(await dialog.locator('input[type="radio"]').count(), 0)
    assert.match(await roleText(0), /设为主单/)
    assert.match(await roleText(1), /设为子单/)
    assert.match(await roleText(2), /设为子单/)

    const carrier = rows.nth(0).locator('.pattern-cell-stack small').last()
    assert.equal(await carrier.innerText(), 'COSCO')
    assert.equal(await carrier.evaluate(el => getComputedStyle(el).color), 'rgb(116, 119, 127)', '船公司使用次要文字色 #74777F')

    await dialog.getByRole('button', { name: '预览原始邮件：' + alternateMain, exact: true }).click()
    const mail = page.getByRole('dialog', { name: '邮件详情', exact: true })
    await mail.waitFor()
    assert.match(await mail.getByRole('article', { name: '委托正文' }).innerText(), new RegExp(alternateMain))
    await mail.getByRole('button', { name: '关闭', exact: true }).click()
    await mail.waitFor({ state: 'hidden' })
    assert.equal(await dialog.isVisible(), true)
    assert.match(await roleText(1), /设为子单/)

    await choose(0, '设为子单')
    await expectError('请指定一个合单单号作为主单。')
    await choose(1, '设为主单')
    assert.match(await roleText(1), /设为主单/)
    assert.equal(await dialog.getByRole('alert').count(), 0)
    const summary = await review()
    assert.ok(summary.includes('主单：' + alternateMain))
    assert.ok(summary.includes('子单：' + currentBill + '、' + siblingBill))
    await confirm.getByRole('button', { name: '取消', exact: true }).click()
    await confirm.waitFor({ state: 'hidden' })
    assert.equal(await dialog.isVisible(), true)
    assert.match(await roleText(1), /设为主单/)

    await dialog.getByRole('button', { name: '取消', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await type.getByRole('radio', { name: '合单', exact: true }).isChecked(), true)

    await openConversion()
    await choose(1, '设为主单')
    await expectError('一个拆单组只能有一个主单。')
    await choose(0, '设为子单')
    const finalSummary = await review()
    assert.ok(finalSummary.includes('主单：' + alternateMain))
    assert.ok(finalSummary.includes('子单：' + currentBill + '、' + siblingBill))
    await confirm.getByRole('button', { name: '确定', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await type.getByRole('radio', { name: '拆单', exact: true }).isChecked(), true)
    await closeDetail()

    await verify(currentBill, '子单', alternateMain)
    await verify(alternateMain, '主单', '2个')
    await verify(siblingBill, '子单', alternateMain)

    await bill(currentBill).click()
    assert.equal(await type.getByRole('radio', { name: '拆单', exact: true }).isChecked(), true)
    assert.equal(await detail.locator('.bill-detail-summary__items .el-tag').first().innerText(), '子单')
    await closeDetail()
    assert.deepEqual(errors, [])
    await page.close()
  }

  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.goto(base + '/?review=list#patterns')
  const list = await openList(page)
  await list.getByRole('button', { name: currentBill, exact: true }).click()
  const detail = page.locator('.bill-detail-preview')
  const type = detail.getByRole('radiogroup', { name: '单据类型' })
  const unknownBill = 'COSU99999·00000'
  await detail.getByRole('textbox', { name: '合单单号', exact: true }).fill([currentBill, alternateMain, siblingBill, unknownBill].join('\n'))
  await type.getByText('拆单', { exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '合单拆单', exact: true })
  await dialog.waitFor()
  const rows = dialog.locator('tbody tr')
  assert.equal(await rows.count(), 4)
  assert.match(await rows.nth(3).innerText(), /暂无独立内容/)
  assert.equal(await rows.nth(3).getByRole('combobox').count(), 0)
  await dialog.getByRole('button', { name: '确定', exact: true }).click()
  await dialog.getByRole('alert').getByText('存在暂无独立内容的合单单号，请先补齐对应委托后再转换为拆单。', { exact: true }).waitFor()
  assert.equal(await dialog.getByRole('group', { name: '确认合单拆单' }).isVisible(), false)
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await type.getByRole('radio', { name: '合单', exact: true }).isChecked(), true)

  await detail.getByRole('textbox', { name: '合单单号', exact: true }).fill([currentBill, submittedBill].join('\n'))
  await type.getByText('拆单', { exact: true }).click()
  const lockedDialog = page.getByRole('dialog', { name: '合单拆单', exact: true })
  await lockedDialog.waitFor()
  const lockedRows = lockedDialog.locator('tbody tr')
  assert.equal(await lockedRows.count(), 2)
  assert.match(await lockedRows.nth(1).innerText(), /关系已锁定/)
  assert.equal(await lockedRows.nth(1).getByRole('combobox').isDisabled(), true)
  await lockedDialog.getByRole('button', { name: '确定', exact: true }).click()
  const lockedConfirm = lockedDialog.getByRole('group', { name: '确认合单拆单' })
  await lockedConfirm.waitFor()
  await lockedConfirm.getByRole('button', { name: '确定', exact: true }).click()
  await lockedDialog.getByRole('alert').getByText('存在已提交船公司的委托，当前合单不可转换为拆单。', { exact: true }).waitFor()
  await lockedConfirm.waitFor({ state: 'hidden' })
  await lockedDialog.getByRole('button', { name: '取消', exact: true }).click()
  await page.close()

  console.log('PASS: merge-to-split dropdown roles, standard radio spacing, original mail preview, carrier color, validation, cancellation, list/detail parity, missing-content and locked-submit guards in both versions')
} finally {
  await browser.close()
}
