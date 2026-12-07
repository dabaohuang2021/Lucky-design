import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1669, height: 1315 } })
const issues = []
const check = (condition, message) => { if (!condition) issues.push(message) }

try {
  await page.goto('http://127.0.0.1:4174/#patterns', { waitUntil: 'networkidle' })
  await page.addStyleTag({ content: 'html { scroll-behavior: auto; }' })
  const firstRow = page.locator('#patterns .el-table__body tbody tr').first()
  await firstRow.getByRole('button', { name: '更多操作' }).click()
  const menu = page.locator('.el-dropdown__popper:visible')
  const items = menu.locator('.el-dropdown-menu__item')
  await items.first().waitFor({ state: 'visible' })
  await page.waitForTimeout(200)
  const labels = (await items.allInnerTexts()).map((label) => label.trim())
  check(labels.join('|') === '查看详情|复制提单号|添加备注', 'Row menu commands remain intact')
  for (const item of await items.all()) {
    const metrics = await item.evaluate((element) => {
      const icon = element.querySelector('svg').getBoundingClientRect()
      const textRange = document.createRange()
      const textNode = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
      textRange.selectNodeContents(textNode)
      const text = textRange.getBoundingClientRect()
      const itemRect = element.getBoundingClientRect()
      return { gap: text.left - icon.right, height: itemRect.height, fits: text.right <= itemRect.right - 15 }
    })
    check(metrics.gap >= 7.5 && metrics.gap <= 8.5, 'Row menu icon and label use the 8px spacing token')
    check(metrics.height >= 32 && metrics.fits, 'Row menu label fits inside its 32px item')
  }
  await page.keyboard.press('Escape')

  await firstRow.getByRole('button', { name: '修改标签：需关注', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '修改标签' })
  const input = dialog.getByRole('combobox', { name: '标签内容' })
  await input.fill('测试标签')
  await page.getByRole('option', { name: '测试标签', exact: true }).click()
  await input.fill('客户加急')
  await input.press('Enter')
  await input.press('Escape')
  await dialog.getByRole('button', { name: '保存标签' }).click()
  const tagButton = firstRow.getByRole('button', { name: '修改标签：需关注、测试标签、客户加急', exact: true })
  await tagButton.waitFor()
  const segments = tagButton.locator('.pattern-editable-tags__item')
  check((await segments.count()) === 3, 'Selected table tags retain three distinct text phrases')
  const layout = await tagButton.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    fullHeight: element.scrollHeight,
    phrases: [...element.querySelectorAll('.pattern-editable-tags__item')].map((part) => ({
      height: part.getBoundingClientRect().height,
      text: part.textContent.trim(),
    })),
  }))
  check(layout.height <= 44.5, 'Tag column stays within two 22px text lines')
  check(layout.phrases.every((part) => part.height <= 22.5), 'No tag phrase is split across lines')
  check(layout.fullHeight > layout.height + 1, 'Overflow is detectable for a tooltip')
  await tagButton.hover()
  await page.waitForTimeout(300)
  check(await page.getByRole('tooltip').filter({ hasText: '需关注、测试标签、客户加急' }).isVisible().catch(() => false), 'Overflow reveals all tags in a tooltip')
  await tagButton.click()
  const editDialog = page.getByRole('dialog', { name: '修改标签' })
  for (let index = 0; index < 3; index += 1) await editDialog.locator('.el-tag__close').first().click()
  const longTag = '需要完整核对委托材料的超长标签'
  const editInput = editDialog.getByRole('combobox', { name: '标签内容' })
  await editInput.fill(longTag)
  await editInput.press('Enter')
  await editInput.press('Escape')
  await editDialog.getByRole('button', { name: '保存标签' }).click()
  const longTagButton = firstRow.getByRole('button', { name: `修改标签：${longTag}`, exact: true })
  const longTagLayout = await longTagButton.evaluate((element) => ({
    hiddenWidth: element.scrollWidth > element.clientWidth + 1,
    hiddenHeight: element.scrollHeight > element.clientHeight + 1,
  }))
  check(longTagLayout.hiddenWidth, 'A long tag phrase is horizontally clipped in the narrow column')
  await longTagButton.hover()
  await page.waitForTimeout(300)
  check(await page.getByRole('tooltip').filter({ hasText: longTag }).isVisible().catch(() => false), 'A long clipped tag still exposes its complete text')

  if (issues.length) throw new Error(issues.join('\n'))
  console.log('Row menu spacing and multi-tag display: passed')
} finally {
  await browser.close()
}
