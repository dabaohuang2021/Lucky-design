import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const consoleErrors = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => consoleErrors.push(String(error)))

const failures = []
const expect = (condition, message) => {
  if (!condition) failures.push(message)
}
const totalText = () =>
  page.locator('#patterns .el-pagination__total').innerText().catch(() => '')
const waitForQuery = async () => {
  await page.waitForFunction(() => {
    const shell = document.querySelector('#patterns .pattern-table-shell')
    return shell?.getAttribute('aria-busy') !== 'true'
  })
}
const selectDemoState = async (label) => {
  await page.locator('.pattern-demo-state-select').click()
  await page
    .locator('.el-select__popper:visible .el-select-dropdown__item')
    .filter({ hasText: label })
    .click()
  await page.waitForTimeout(180)
}

await page.goto('http://127.0.0.1:4174/#patterns', { waitUntil: 'networkidle' })
// Prevent decorative smooth scrolling from moving click targets during the flow.
await page.addStyleTag({ content: 'html { scroll-behavior: auto; }' })
await page.locator('#patterns').scrollIntoViewIfNeeded()
await page.waitForTimeout(250)

expect((await totalText()).includes('33'), 'Initial bill-receive view must expose 33 records')
expect(await page.locator('#patterns .el-table__body tbody tr:visible').count() === 20, 'Initial page must render 20 rows')
expect(await page.locator('#patterns .el-table__header th:visible').count() === 25, 'Initial bill-receive view must retain 25 columns')
expect(await page.locator('#patterns .lucky-filter-group .el-radio-button:visible').count() === 8, 'Initial status filter must expose 8 single-choice items')
expect(await page.locator('#patterns .pattern-filter-company').count() === 1, 'Carrier filters must use one control for both default and selected states')
expect(
  (await page.locator('#patterns .el-table__header th.el-table-fixed-column--left:visible').count()) === 5,
  'The table must expose no more than five left-fixed columns',
)

const mailTag = page.locator('#patterns .lucky-tag--outline.lucky-tag--success:visible').filter({ hasText: '邮件' }).first()
const fileTag = page.locator('#patterns .lucky-tag--outline.lucky-tag--pending:visible').filter({ hasText: '文件' }).first()
const tagStyle = (locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element)
    return `${style.color}|${style.backgroundColor}|${style.borderColor}`
  })
const mailTagStyle = await tagStyle(mailTag)
const fileTagStyle = await tagStyle(fileTag)
const mailBadge = page.locator('#patterns .pattern-mail-count__value:visible').first()
expect(await mailBadge.evaluate((element) => {
  const badge = element.getBoundingClientRect()
  const tag = element.closest('.pattern-mail-count').querySelector('.el-tag').getBoundingClientRect()
  let parent = element.parentElement
  while (parent) {
    const style = getComputedStyle(parent)
    const box = parent.getBoundingClientRect()
    if (['hidden', 'auto', 'scroll', 'clip'].includes(style.overflowY) && (badge.top < box.top || badge.bottom > box.bottom)) return false
    if (['hidden', 'auto', 'scroll', 'clip'].includes(style.overflowX) && (badge.left < box.left || badge.right > box.right)) return false
    parent = parent.parentElement
  }
  return Math.abs(badge.x + badge.width / 2 - tag.right) < 1 && Math.abs(badge.y + badge.height / 2 - tag.top) < 1
}), 'Mail badges must overlap the tag corner without clipping at any ancestor')
expect(await mailBadge.evaluate((element) => element.classList.contains('el-badge__content')), 'Mail counts must reuse the Element Plus badge wrapper')
expect(mailTagStyle !== fileTagStyle, 'Mail and file order types must use distinct outline tag styles')
await fileTag.hover()
await page.waitForTimeout(80)
expect((await tagStyle(fileTag)) === fileTagStyle, 'Order-type tags must remain stable on hover')

const selectedRow = page.locator('#patterns .el-table__body tr.current-row:visible').first()
const selectedCell = selectedRow.locator('td').nth(2)
const selectedBackground = await selectedCell.evaluate((element) => getComputedStyle(element).backgroundColor)
await selectedRow.hover()
await page.waitForTimeout(80)
expect(
  (await selectedCell.evaluate((element) => getComputedStyle(element).backgroundColor)) === selectedBackground,
  'Hovering a selected row must not replace its selected background',
)

const firstHeader = page.locator('#patterns .el-table__header th:visible').first()
const firstHeaderBeforeResize = await firstHeader.boundingBox()
await page.mouse.move(
  (firstHeaderBeforeResize?.x ?? 0) + (firstHeaderBeforeResize?.width ?? 0) - 3,
  (firstHeaderBeforeResize?.y ?? 0) + (firstHeaderBeforeResize?.height ?? 0) / 2,
)
await page.mouse.down()
await page.mouse.move(
  (firstHeaderBeforeResize?.x ?? 0) + (firstHeaderBeforeResize?.width ?? 0) - 43,
  (firstHeaderBeforeResize?.y ?? 0) + (firstHeaderBeforeResize?.height ?? 0) / 2,
  { steps: 8 },
)
await page.mouse.up()
await page.waitForTimeout(200)
expect(
  Math.round((await firstHeader.boundingBox())?.width ?? 0) < Math.round(firstHeaderBeforeResize?.width ?? 0),
  'Dragging a header divider must resize the column',
)

await page.locator('#patterns [aria-label="表头设置"]:visible').click()
await page.waitForTimeout(200)
const columnSettings = page.locator('.pattern-column-settings-popper:visible')
expect(await columnSettings.isVisible(), 'The operation-column settings icon must open header settings')
const settingsRows = columnSettings.locator('.pattern-column-settings__section').first().locator('.pattern-column-settings__row')
expect((await settingsRows.count()) === 24, 'Header settings must list every draggable business column')
for (const [part, height] of [['header', 40], ['row', 32], ['footer', 48]]) {
  const box = await columnSettings.locator(`.pattern-column-settings__${part}`).first().boundingBox()
  expect(Math.round(box?.height ?? 0) === height, `Header settings ${part} must be ${height}px high`)
}
const pinSize = await columnSettings.locator('.pattern-column-settings__fixed').first().evaluate((element) => ({
  target: element.offsetWidth, icon: getComputedStyle(element.querySelector('svg')).width,
}))
expect(pinSize.target === 24 && pinSize.icon === '16px', 'Pins must use 16px icons in 24px targets')
await columnSettings.getByRole('button', { name: '固定工单异常', exact: true }).click()
expect(await columnSettings.getByRole('button', { name: '固定提单号', exact: true }).count() === 1, 'A sixth pin must replace the oldest fixed field')
await columnSettings.getByRole('button', { name: '取消固定工单异常', exact: true }).click()
expect(await columnSettings.locator('button[aria-pressed="true"]').count() === 4, 'Unpin must release a fixed slot without auto-filling it')
await columnSettings.getByRole('button', { name: '重置默认', exact: true }).click()
await settingsRows.nth(0).dragTo(settingsRows.nth(2))
await columnSettings.getByRole('button', { name: '确定', exact: true }).click()
await page.waitForTimeout(200)
expect(
  (await page.locator('#patterns .el-table__header th:visible').nth(0).innerText()).includes('截单时间'),
  'Dragging in header settings must reorder table columns',
)
expect(
  (await page.locator('#patterns .el-table__header th.el-table-fixed-column--left:visible').count()) === 5,
  'Reordered columns must keep at most five left-fixed columns',
)
await page.locator('#patterns [aria-label="表头设置"]:visible').click()
await page.waitForTimeout(200)
await page.locator('.pattern-column-settings-popper:visible').getByRole('button', { name: '重置默认', exact: true }).click()
await page.locator('.pattern-column-settings-popper:visible').getByRole('button', { name: '确定', exact: true }).click()
await page.waitForTimeout(200)
expect(
  (await page.locator('#patterns .el-table__header th:visible').nth(0).innerText()).includes('提单号'),
  'Reset must restore the documented column order',
)
expect(
  Math.round((await page.locator('#patterns .el-table__header th:visible').first().boundingBox())?.width ?? 0) === 224,
  'Reset must restore the documented column width',
)

const currentRowBeforeOperation = await page
  .locator('#patterns .el-table__body tr.current-row:visible')
  .innerText()
await page.locator('#patterns .pattern-operation-more:visible').nth(1).click()
await page.waitForTimeout(150)
const rowMenuItems = await page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item').allInnerTexts()
const currentRowAfterOperation = await page
  .locator('#patterns .el-table__body tr.current-row:visible')
  .innerText()
expect(
  rowMenuItems.join('|') === '查看详情|复制提单号|添加备注',
  'Row operation menu must expose detail, copy and note actions',
)
expect(
  currentRowBeforeOperation === currentRowAfterOperation,
  'Opening the row action menu must not change row selection',
)
await page.keyboard.press('Escape')

const search = page.locator('#patterns .pattern-filter-search input')
await search.fill('COSU65073')
await page.waitForTimeout(120)
expect((await totalText()).includes('33'), 'Editing a filter draft must not change the applied result')
expect(
  (await page.locator('#patterns .lucky-split-button__main').innerText()).includes('点击查询'),
  'Editing a filter draft must change the query button label',
)
const queryButtonGroup = page.locator('#patterns .lucky-split-button')
expect(
  (await queryButtonGroup.getAttribute('class')).includes('pattern-query-button--attention'),
  'Editing a filter draft must enable the query attention treatment',
)
await page.locator('#patterns .lucky-split-button [aria-label="更多查询操作"]').click()
await page.waitForTimeout(160)
expect(
  await page.locator('#patterns .lucky-split-button__arrow.is-open').isVisible(),
  'Opening the query menu must rotate the split-button arrow to the open state',
)
const queryMenu = page.locator('.pattern-query-groups:visible')
const queryMenuBox = await queryMenu.boundingBox()
expect(
  Math.round(queryMenuBox?.width ?? 0) === 276,
  'The query-condition menu must retain the 276px design width',
)
const queryMenuItemBox = await page
  .locator('.pattern-query-save-item:visible')
  .boundingBox()
expect(
  Math.round(queryMenuItemBox?.width ?? 0) === 260,
  'The query-condition menu rows must retain the 260px design width',
)
const queryMenuItems = await page.locator('.pattern-query-groups:visible .el-dropdown-menu__item').allInnerTexts()
expect(
  !queryMenuItems.some((text) => text.includes('管理查询条件')),
  'The query-condition menu must not expose the removed management action',
)
const saveIconBox = await page
  .locator('.pattern-query-save-item:visible svg')
  .boundingBox()
const saveLabelBox = await page
  .locator('.pattern-query-save-label:visible')
  .boundingBox()
expect(
  Math.round((saveLabelBox?.x ?? 0) - ((saveIconBox?.x ?? 0) + (saveIconBox?.width ?? 0))) === 8,
  'Query menu icons and labels must keep the documented 8px gap',
)
await page
  .locator('.el-dropdown-menu:visible .el-dropdown-menu__item')
  .filter({ hasText: '保存为新条件组' })
  .click()
await page.waitForTimeout(160)
const groupDialog = page.locator('.el-dialog:visible').filter({ hasText: '命名条件组' })
expect(await groupDialog.isVisible(), 'Saving a condition group must open the naming dialog')
const groupDialogBox = await groupDialog.boundingBox()
expect(
  Math.round(groupDialogBox?.width ?? 0) === 480 && Math.round(groupDialogBox?.height ?? 0) === 154,
  'The naming dialog must match the 480 × 154 design frame',
)
expect(
  (await groupDialog.locator('.el-dialog__footer').evaluate((element) => getComputedStyle(element).borderTopWidth)) === '0px',
  'The naming dialog footer must not render a divider',
)
expect(
  (await groupDialog.locator('.el-dialog__title').innerText()).trim() === '命名条件组',
  'The naming dialog must use the approved title',
)
expect(
  (await groupDialog.locator('input[aria-label="条件组名称"]').getAttribute('placeholder')) === '请输入',
  'The naming dialog input must use the approved placeholder',
)
await groupDialog.locator('input[aria-label="条件组名称"]').fill('提单号查询')
await groupDialog.getByRole('button', { name: '确定', exact: true }).click()
await page.waitForTimeout(300)
expect(
  (await page.locator('#patterns .pattern-notice').count()) === 0,
  'Pattern page must not render inline notice banners',
)
await page.locator('#patterns .lucky-split-button [aria-label="更多查询操作"]').click()
await page.waitForTimeout(160)
expect(
  await page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item').filter({ hasText: '提单号查询' }).isVisible(),
  'A saved condition group must appear in the query dropdown',
)
await page.keyboard.press('Escape')

await page.locator('#patterns .lucky-split-button > .el-button').first().click()
await waitForQuery()
expect((await totalText()).includes('1'), 'Query must apply the snapshot and update the total')
expect(
  (await page.locator('#patterns .lucky-split-button__main').innerText()).trim() === '查询',
  'Applying a query must restore the standard query label',
)
expect(
  (await page.locator('#patterns .el-table__body tbody tr:visible').first().innerText()).includes('COSU65073'),
  'Query must update the visible rows',
)
await search.fill('NO_MATCH')
await page.waitForTimeout(120)
await page.locator('#patterns .lucky-split-button [aria-label="更多查询操作"]').click()
await page
  .locator('.el-dropdown-menu:visible .el-dropdown-menu__item')
  .filter({ hasText: '提单号查询' })
  .click()
await waitForQuery()
expect((await totalText()).includes('1'), 'Loading a saved condition group must apply its query snapshot')
expect((await search.inputValue()) === 'COSU65073', 'Loading a saved condition group must restore its filter values')

await page.locator('#patterns .demo-filter-actions .el-button').filter({ hasText: '重置' }).click()
await page.waitForTimeout(120)
expect((await totalText()).includes('1'), 'Reset must change the draft without silently applying it')
expect(
  (await page.locator('#patterns .lucky-split-button__main').innerText()).includes('点击查询'),
  'Reset must keep the query button in an unapplied state until submitted',
)
await page.locator('#patterns .lucky-split-button > .el-button').first().click()
await waitForQuery()
expect((await totalText()).includes('33'), 'Reset followed by query must restore the approved default result')

const pagerNext = page.locator('#patterns .el-pagination button.btn-next')
await pagerNext.click()
await page.waitForTimeout(120)
expect(
  (await page.locator('#patterns .el-pager li.is-active').innerText()).trim() === '2',
  'Pagination must navigate to the second page',
)
const exceptionStatus = page
  .locator('#patterns .lucky-filter-group .el-radio-button')
  .filter({ hasText: '异常' })
  .first()
const statusDividerBefore = await page.locator('#patterns .lucky-filter-group').boundingBox()
await exceptionStatus.click()
await page.waitForTimeout(160)
expect(
  (await page.locator('#patterns .el-pager li.is-active').innerText()).trim() === '1',
  'Status filtering must reset pagination to page 1',
)
const statusDividerAfter = await page.locator('#patterns .lucky-filter-group').boundingBox()
expect(
  Math.abs((statusDividerAfter?.y ?? 0) + (statusDividerAfter?.height ?? 0) -
    ((statusDividerBefore?.y ?? 0) + (statusDividerBefore?.height ?? 0))) < 1,
  'Expanding second-level status filters must not move the parent divider',
)
const exceptionChildren = page.locator('#patterns .lucky-status-filter__children .el-radio-button')
expect((await exceptionChildren.count()) === 5, 'Exception status must expose all five design states')
expect(
  await exceptionChildren.locator('input:checked').count() === 0 && (await totalText()).includes('6'),
  'Entering a parent status must leave child filters unselected and show all parent records',
)
await exceptionChildren.filter({ hasText: '草稿异常' }).click()
await page.waitForTimeout(120)
const draftExceptionLabels = await page.locator('#patterns .el-table__body tr:visible .pattern-status-cell').allTextContents()
expect(
  draftExceptionLabels.length > 0 && draftExceptionLabels.every((label) => label.trim() === '草稿异常'),
  'Draft-exception filtering must render matching concrete status labels',
)
const activeExceptionChild = page
  .locator('#patterns .lucky-status-filter__children .el-radio-button.is-active')
  .first()
const exceptionChildCount = Number(
  (await activeExceptionChild.innerText()).match(/（(\d+)）/)?.[1] ?? '',
)
expect(
  Number.isFinite(exceptionChildCount) && (await totalText()).includes(String(exceptionChildCount)),
  'Status filtering must update the total to the active second-level status count',
)
await exceptionChildren.filter({ hasText: '草稿异常' }).click()
await page.waitForTimeout(120)
expect(
  await exceptionChildren.locator('input:checked').count() === 0 && (await totalText()).includes('6'),
  'Clicking the selected child again must clear it and restore all parent records',
)
await exceptionChildren.filter({ hasText: '草稿异常' }).click()
await exceptionChildren.filter({ hasText: 'COPY件异常' }).click()
expect(
  await exceptionChildren.locator('input:checked').count() === 1 &&
    (await exceptionChildren.filter({ hasText: 'COPY件异常' }).getAttribute('class')).includes('is-active'),
  'Choosing a different child must replace the previous selection',
)
await page.locator('#patterns .lucky-filter-group .el-radio-button').filter({ hasText: '全部' }).first().click()
await page.waitForTimeout(120)
expect(
  (await page.locator('#patterns .lucky-status-filter__children').count()) === 0,
  'Selecting all must collapse the second-level status filters',
)

await page.locator('#patterns .el-pagination .el-select').click()
await page.locator('.el-select__popper:visible .el-select-dropdown__item').filter({ hasText: '50条/页' }).click()
await page.waitForTimeout(180)
expect(
  (await page.locator('#patterns .el-pager li.is-active').innerText()).trim() === '1',
  'Changing page size must reset pagination to page 1',
)
expect(
  (await page.locator('#patterns .el-table__body tbody tr:visible').count()) === 33,
  'Page-size changes must update the visible row count',
)
const billNumbers = await page.locator('#patterns .el-table__body tbody tr:visible td:first-child').allTextContents()
expect(new Set(billNumbers).size === 33, 'Sample bill numbers must be unique across the data set')
expect(await page.locator('#patterns .pattern-mail-count__value').allTextContents().then((values) => values.some((value) => value.trim() === '99+')), 'Sample data must cover capped multi-digit mail counts')

await page.locator('#patterns .lucky-tabs--primary .el-tabs__item').filter({ hasText: 'VGM提交' }).click()
await page.waitForTimeout(220)
expect(
  (await page.locator('#patterns .el-table__header th:visible').count()) === 17,
  'VGM view must render the documented 17-column layout',
)
expect((await totalText()).includes('26'), 'VGM view must use its own data set')
expect(
  (await page.locator('#patterns .el-table__header th:visible').nth(0).innerText()).includes('委托工单'),
  'VGM view must move 委托工单 to the first fixed column',
)
expect(
  (await page.locator('#patterns .lucky-filter-group').innerText()).includes('部分提交失败'),
  'VGM view must expose its seven-state filter configuration',
)

await selectDemoState('空结果')
expect(
  (await page.locator('#patterns .pattern-notice').count()) === 0,
  'Empty results must not add an inline notice banner',
)
expect(
  (await page.locator('#patterns .pattern-empty-state').innerText()).includes('当前条件下暂无结果'),
  'Empty-state demo must explain that no results match',
)
expect((await totalText()).includes('0'), 'Empty-state demo must update the pagination total')
await page.getByRole('button', { name: '恢复默认条件并查询' }).click()
await waitForQuery()
expect(!(await totalText()).includes('0'), 'Empty-state recovery must restore a non-empty result')

await selectDemoState('请求错误')
expect(
  await page.locator('#patterns .pattern-result-state--error').isVisible(),
  'Error-state demo must show a retryable error summary',
)
expect(
  await page.locator('#patterns .el-table__body tbody tr:visible').count() > 0,
  'Error-state demo must preserve the previously loaded rows',
)
await page.locator('#patterns .pattern-result-state--error').getByRole('button', { name: '重试' }).click()
await waitForQuery()
expect(
  (await page.locator('#patterns .pattern-result-state--error').count()) === 0,
  'Retry must exit the error state',
)

await selectDemoState('无权限')
expect(
  (await page.locator('#patterns .pattern-empty-state').innerText()).includes('暂无查看权限'),
  'Permission-state demo must explain the missing permission',
)
expect(
  (await page.locator('#patterns .demo-pagination-bar').count()) === 0,
  'Permission state must hide unavailable pagination actions',
)
await page.getByRole('button', { name: '退出状态演示' }).click()
await page.waitForTimeout(120)

await selectDemoState('查询加载')
expect(
  await page.locator('#patterns .pattern-table-loading').isVisible(),
  'Loading-state demo must preserve the table and show local progress',
)
await page.waitForTimeout(1000)
expect(
  (await page.locator('#patterns .pattern-table-loading').count()) === 0,
  'Loading-state demo must clear after completion',
)

await page.locator('#patterns .pattern-cell-action:visible').first().click()
await page.waitForTimeout(180)
expect(
  await page.locator('.bill-detail-preview').isVisible(),
  'Bill link must open the unified detail preview',
)
await page.locator('.bill-detail-preview').getByRole('button', { name: '返回列表', exact: true }).click()
await page.locator('#pattern-list.pattern-frame--preview').waitFor()
await page.locator('#pattern-list').getByRole('button', { name: '关闭预览', exact: true }).click()
await page.waitForTimeout(120)

await page.getByRole('button', { name: '设置查询条件' }).click()
await page.waitForTimeout(160)
const settingsDialog = page.locator('.el-dialog:visible').filter({ hasText: '设置查询条件' })
expect(await settingsDialog.isVisible(), 'Query settings must open in a dialog')
expect(
  (await settingsDialog.locator('.el-checkbox').count()) === 14,
  'Query settings must render all 14 conditions',
)
const handlerSetting = settingsDialog.locator('.el-checkbox').filter({ hasText: '处理人' })
await handlerSetting.click()
await settingsDialog.getByRole('button', { name: '确定', exact: true }).click()
await page.waitForTimeout(160)
expect(
  (await page.locator('#patterns select[aria-label="处理人"], #patterns input[aria-label="处理人"]').count()) === 0,
  'Saved query settings must hide an unchecked filter',
)
await page.getByRole('button', { name: '设置查询条件' }).click()
const reopenedSettingsDialog = page.locator('.el-dialog:visible').filter({ hasText: '设置查询条件' })
await reopenedSettingsDialog.locator('.el-checkbox').filter({ hasText: '处理人' }).click()
await reopenedSettingsDialog.getByRole('button', { name: '确定', exact: true }).click()
await page.waitForTimeout(120)

expect(consoleErrors.length === 0, `Console must not report errors: ${consoleErrors.join('; ')}`)
console.log(JSON.stringify({ failures, consoleErrors }, null, 2))
await browser.close()
if (failures.length) process.exitCode = 1
