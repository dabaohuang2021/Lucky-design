import { chromium } from 'playwright';
import fs from 'node:fs';

const tokensJson = JSON.parse(fs.readFileSync(new URL('../lucky-homepage/tokens.json', import.meta.url), 'utf8'));
const neutralRegular = tokensJson.registry.find((token) => token.id === 'color.neutral.regular').value;
const neutralSecondary = tokensJson.registry.find((token) => token.id === 'color.neutral.secondary').value;
const neutralPlaceholder = tokensJson.registry.find((token) => token.id === 'color.neutral.placeholder').value;
const dangerDark = tokensJson.registry.find((token) => token.id === 'color.status.danger.text').value;
const neutralRegularRgb = `rgb(${neutralRegular.slice(1).match(/../g).map((value) => parseInt(value, 16)).join(', ')})`;
const neutralSecondaryRgb = `rgb(${neutralSecondary.slice(1).match(/../g).map((value) => parseInt(value, 16)).join(', ')})`;
const neutralPlaceholderRgb = `rgb(${neutralPlaceholder.slice(1).match(/../g).map((value) => parseInt(value, 16)).join(', ')})`;
const dangerPrimary = tokensJson.registry.find((token) => token.id === 'color.palette.danger.primary').value;
const dangerPrimaryRgb = `rgb(${dangerPrimary.slice(1).match(/../g).map((value) => parseInt(value, 16)).join(', ')})`;
const dangerDarkRgb = `rgb(${dangerDark.slice(1).match(/../g).map((value) => parseInt(value, 16)).join(', ')})`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1346, height: 1100 } });
const consoleErrors = [];
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', (err) => consoleErrors.push(String(err)));
await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });

const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const styleOf = (locator) => locator.evaluate((el) => {
  const s = getComputedStyle(el);
  return {
    height: parseFloat(s.height),
    width: parseFloat(s.width),
    padding: s.padding,
    radius: s.borderRadius,
    fontSize: s.fontSize,
    fontWeight: s.fontWeight,
    lineHeight: s.lineHeight,
    color: s.color,
    backgroundColor: s.backgroundColor,
    boxShadow: s.boxShadow,
  };
});

const pagination = page.locator('.el-pagination').first();
const pageSizeText = (await pagination.locator('.el-select__selected-item').last().innerText()).trim();
expect(pageSizeText === '20条/页', 'Pagination must render Chinese locale text 20条/页');

const paginationSizeSelect = page.locator('.demo-pagination-controls .el-pagination .el-select').first();
const paginationButton = pagination.locator('.btn-next');
const paginationButtonStyle = await styleOf(paginationButton);
expect(paginationButtonStyle.height === 32 && paginationButtonStyle.width === 32 && paginationButtonStyle.fontSize === '14px', 'Pagination must default to 32x32 / 14px');
expect(paginationButtonStyle.radius === '4px', 'Pagination buttons must use r4');

// Pagination size Select is teleported; verify its theme, option density, and typography.
await paginationSizeSelect.click();
await page.waitForTimeout(120);
const paginationPopper = page.locator('.el-select__popper:visible').last();
const paginationPopperClass = await paginationPopper.getAttribute('class');
const paginationOption = paginationPopper.locator('.el-select-dropdown__item').first();
const paginationOptionStyle = await styleOf(paginationOption);
expect(Boolean(paginationPopperClass?.split(/\s+/).includes('lucky-theme')), 'Pagination size Select popper must inherit .lucky-theme');
expect(paginationOptionStyle.height === 32 && paginationOptionStyle.fontSize === '14px' && paginationOptionStyle.lineHeight === '32px', 'Pagination size options must use 32px / T4');
await page.keyboard.press('Escape');
await page.waitForTimeout(180);

// Tooltip trigger: wait for the matching teleported tooltip rather than assuming animation timing.
const tooltipField = page.locator('.demo-field').filter({ hasText: '文字提示' }).first();
const tooltipTrigger = tooltipField.getByRole('button', { name: '悬停查看说明' });
await tooltipTrigger.scrollIntoViewIfNeeded();
await tooltipTrigger.hover();
const tooltip = page.locator('.el-tooltip:visible').filter({ hasText: '任务将在创建后 5 分钟内同步' });
await tooltip.waitFor({ state: 'visible', timeout: 3000 });
const tooltipCount = await tooltip.count();
const tooltipClass = tooltipCount ? await tooltip.first().getAttribute('class') : null;
const tooltipStyle = tooltipCount ? await styleOf(tooltip.first()) : null;
expect(tooltipCount === 1, 'Tooltip must appear on hover');
expect(Boolean(tooltipClass?.split(/\s+/).includes('lucky-theme')), 'Tooltip must inherit .lucky-theme');
expect(tooltipStyle?.fontSize === '14px' && tooltipStyle?.lineHeight === '22px', 'Tooltip must use T4 14/22');
await page.mouse.move(0, 0);

// Popover via reference slot.
const popoverField = page.locator('.demo-field').filter({ hasText: '浮层卡片' }).first();
const popoverTrigger = popoverField.getByRole('button', { name: '查看规则' });
await popoverTrigger.hover();
await page.waitForTimeout(350);
const popover = page.locator('.el-popover:visible').first();
const popoverCount = await page.locator('.el-popover:visible').count();
const popoverClass = popoverCount ? await popover.getAttribute('class') : null;
const popoverStyle = popoverCount ? await styleOf(popover) : null;
const popoverTitleStyle = popoverCount ? await styleOf(popover.locator('.el-popover__title')) : null;
expect(popoverCount === 1, 'Popover must appear on hover using #reference');
expect(Boolean(popoverClass?.split(/\s+/).includes('lucky-theme')), 'Popover must inherit .lucky-theme');
expect(popoverStyle?.padding === '16px' && popoverStyle?.radius === '8px', 'Popover must use 16px padding and r8');
expect(popoverStyle?.fontSize === '14px' && popoverStyle?.lineHeight === '22px', 'Popover body must use T4 14/22');
expect(popoverTitleStyle?.fontSize === '16px' && popoverTitleStyle?.lineHeight === '24px' && popoverTitleStyle?.fontWeight === '500', 'Popover title must use H6 16/24/500');
await page.mouse.move(0, 0);

// Dialog open, theme, mask, close via footer button.
await page.getByRole('button', { name: '打开配置弹窗' }).click();
await page.waitForTimeout(250);
const dialog = page.locator('.el-dialog:visible').first();
const dialogCount = await page.locator('.el-dialog:visible').count();
const dialogStyle = dialogCount ? await styleOf(dialog) : null;
const dialogClass = dialogCount ? await dialog.getAttribute('class') : null;
const dialogOverlay = page.locator('.el-overlay:visible').first();
const overlayBg = await dialogOverlay.evaluate((el) => getComputedStyle(el).backgroundColor);
const dialogLabelDisplay = await dialog.locator('.el-form-item--label-top > .el-form-item__label').first().evaluate((el) => getComputedStyle(el).display);
const dialogClose = dialog.locator('.el-dialog__headerbtn');
const dialogCloseIcon = dialogClose.locator('.el-dialog__close');
const dialogCloseRest = await styleOf(dialogCloseIcon);
await dialogClose.hover();
await page.waitForTimeout(220);
const dialogCloseHover = await styleOf(dialogCloseIcon);
await dialog.locator('.el-dialog__title').click()
await page.keyboard.press('Tab')
await page.waitForTimeout(80)
const dialogCloseFocus = await dialogClose.evaluate((el) => {
  const s = getComputedStyle(el);
  return { focusVisible: el.matches(':focus-visible'), outlineColor: s.outlineColor, outlineWidth: s.outlineWidth };
});
const dialogFooterGap = await dialog.locator('.el-dialog__footer .el-button').evaluateAll((buttons) => {
  if (buttons.length < 2) return null;
  return buttons[1].getBoundingClientRect().left - buttons[0].getBoundingClientRect().right;
});
expect(dialogCount === 1, 'Dialog must open');
expect(Boolean(dialogClass?.split(/\s+/).includes('lucky-theme')), 'Dialog must inherit .lucky-theme');
expect(dialogStyle?.radius === '8px' && dialogStyle?.padding === '20px 24px', 'Dialog must use r8 and 20/24 padding');
expect(overlayBg === 'rgba(0, 0, 0, 0.48)', 'Dialog overlay must be rgba(0, 0, 0, 0.48)');
expect(dialogCloseRest?.color === neutralSecondaryRgb && dialogCloseRest?.fontSize === '16px', 'Dialog close icon must rest at neutral secondary / 16px');
expect(dialogCloseHover?.color === 'rgb(87, 69, 255)', 'Dialog close icon must use brand primary on hover');
expect(dialogCloseFocus.focusVisible && dialogCloseFocus.outlineColor === 'rgb(186, 179, 255)' && dialogCloseFocus.outlineWidth === '2px', 'Dialog close button must expose a brand focus ring');
expect(dialogLabelDisplay === 'block', 'Dialog top labels must keep their top-aligned block layout');
expect(dialogFooterGap === 16, 'Dialog footer button gap must be 16px');
await page.getByRole('button', { name: '取消' }).click();
await page.waitForTimeout(220);
expect(await page.locator('.el-dialog:visible').count() === 0, 'Dialog must close via cancel');
await page.getByRole('button', { name: '打开配置弹窗' }).click();
await page.waitForTimeout(180);
await page.keyboard.press('Escape');
await page.waitForTimeout(220);
expect(await page.locator('.el-dialog:visible').count() === 0, 'Dialog must close via Escape');

// Basic component geometry and semantics.
const checkbox = page.locator('.el-checkbox__inner').first();
const checkboxStyle = await styleOf(checkbox);
expect(checkboxStyle.width === 16 && checkboxStyle.height === 16 && checkboxStyle.radius === '2px', 'Checkbox must be 16x16 / r2');

const formItem = page.locator('#forms .el-form-item--label-right').first();
await formItem.scrollIntoViewIfNeeded();
const formAlignment = await formItem.evaluate((el) => {
  const label = el.querySelector('.el-form-item__label');
  const input = el.querySelector('.el-input__wrapper');
  const labelRange = document.createRange();
  labelRange.selectNodeContents(label);
  const labelText = labelRange.getBoundingClientRect();
  const inputRect = input.getBoundingClientRect();
  return {
    labelCenter: labelText.top + labelText.height / 2,
    inputCenter: inputRect.top + inputRect.height / 2,
    alignItems: getComputedStyle(label).alignItems,
  };
});
expect(formAlignment.alignItems === 'center', 'Horizontal form labels must center within the control row');
expect(Math.abs(formAlignment.labelCenter - formAlignment.inputCenter) <= 1, 'Horizontal label text and input must share the same vertical center');
expect(await formItem.evaluate((el) => getComputedStyle(el).marginBottom) === '20px', 'FormItem spacing must use the 20px Lucky token');

const errorItem = page.locator('#forms .el-form-item.is-error').first();
const errorLayout = await errorItem.evaluate((el) => {
  const errorElement = el.querySelector('.el-form-item__error');
  const error = errorElement.getBoundingClientRect();
  const next = el.nextElementSibling.getBoundingClientRect();
  return {
    errorBottom: error.bottom,
    nextTop: next.top,
    marginBottom: getComputedStyle(el).marginBottom,
    color: getComputedStyle(errorElement).color,
  };
});
expect(errorLayout.errorBottom <= errorLayout.nextTop, 'Validation error must not overlap the next form row');
expect(errorLayout.marginBottom === '24px', 'Error FormItem spacing must use the 24px Lucky token');
expect(errorLayout.color === dangerDarkRgb, `Validation error must use danger Dark ${dangerDark}`);

const badgeLarge = page.locator('.lucky-badge--large').first();
const badgeSmall = page.locator('.lucky-badge--small').first();
const badgeLargeStyle = await styleOf(badgeLarge);
const badgeSmallStyle = await styleOf(badgeSmall);
expect(badgeLargeStyle.height === 20 && badgeLargeStyle.radius === '12px', 'Large badge must be 20px high / r12');
expect(badgeSmallStyle.radius === '4px', 'Small badge must use r4');
expect(badgeLargeStyle.backgroundColor === dangerPrimaryRgb && badgeSmallStyle.backgroundColor === dangerPrimaryRgb, 'Numeric badges must use danger Primary background');

const emptyDescription = page.locator('.el-empty__description p').first();
const emptyStyle = await styleOf(emptyDescription);
expect(emptyStyle.fontSize === '14px' && emptyStyle.lineHeight === '22px', 'Empty description must use T4 14/22');

const pageContract = await page.evaluate(() => {
  const style = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const s = getComputedStyle(el);
    return {
      fontSize: s.fontSize,
      lineHeight: s.lineHeight,
      fontWeight: s.fontWeight,
      borderRadius: s.borderRadius,
    };
  };
  return {
    heroTitle: style('.hero-copy h1'),
    sectionTitle: style('.section-heading h2'),
    componentTitle: style('.component-heading h3'),
    demoLabel: style('.demo-label'),
    foundationCard: style('.foundation-card'),
    demoCard: style('.demo-card'),
    patternFrame: style('.pattern-frame'),
    header: style('.site-header'),
    sidebar: style('.site-sidebar'),
  };
});
expect(pageContract.heroTitle?.fontSize === '32px' && pageContract.heroTitle?.lineHeight === '40px' && pageContract.heroTitle?.fontWeight === '500', 'Workbench introduction must use H3 32/40/500');
expect(pageContract.sectionTitle?.fontSize === '24px' && pageContract.sectionTitle?.lineHeight === '32px' && pageContract.sectionTitle?.fontWeight === '500', 'Workbench section title must use H4 24/32/500');
expect(pageContract.componentTitle?.fontSize === '20px' && pageContract.componentTitle?.lineHeight === '28px' && pageContract.componentTitle?.fontWeight === '500', 'Workbench component title must use H5 20/28/500');
expect(pageContract.demoLabel?.fontSize === '14px' && pageContract.demoLabel?.lineHeight === '22px' && pageContract.demoLabel?.fontWeight === '500', 'Workbench card label must use H7 14/22/500');
expect([pageContract.foundationCard, pageContract.patternFrame].every((x) => x?.borderRadius === '8px') && pageContract.demoCard?.borderRadius === '0px', 'Foundations and patterns retain r8 while component specimens use flat separators');
expect(pageContract.header?.borderRadius === '0px' && pageContract.sidebar?.borderRadius === '0px', 'Page shell must not inherit card radius');
expect(pageContract.header?.fontSize === '16px', 'Page shell inherits the global T3 16px font size');

const neutralScale = await page.evaluate(({ regularValue, placeholderValue }) => {
  const regular = [...document.querySelectorAll('.neutral-step')]
    .find((el) => el.querySelector('code')?.textContent.trim() === regularValue);
  const placeholder = [...document.querySelectorAll('.neutral-step')]
    .find((el) => el.querySelector('code')?.textContent.trim() === placeholderValue);
  return {
    regular: regular ? getComputedStyle(regular.querySelector('.neutral-step__swatch')).backgroundColor : null,
    placeholder: placeholder ? getComputedStyle(placeholder.querySelector('.neutral-step__swatch')).backgroundColor : null,
  };
}, { regularValue: neutralRegular, placeholderValue: neutralPlaceholder });
expect(neutralScale.regular === neutralRegularRgb && neutralScale.placeholder === neutralPlaceholderRgb, 'Neutral scale must expose the confirmed regular and placeholder values');

const navSyncFailures = []
for (const [id, label] of [
  ['foundation', '02'],
  ['selection', '03'],
  ['forms', '04'],
  ['feedback', '05'],
  ['navigation', '06'],
  ['overlays', '07'],
  ['patterns', '08'],
]) {
  await page.evaluate((sectionId) => {
    const section = document.getElementById(sectionId)
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - 56, behavior: 'instant' })
  }, id)
  await page.waitForTimeout(220)
  const active = await page.locator('.site-sidebar .site-nav a.active').first().innerText()
  if (!active.trim().startsWith(label)) navSyncFailures.push(`${id} -> ${active.trim()}`)
}
expect(navSyncFailures.length === 0, `Sidebar active item must follow scroll position. ${navSyncFailures.join('; ')}`)


// Unique DOM ids: three LuckyTabs groups must not share Element Plus generated ids
const duplicateIds = await page.evaluate(() => {
  const ids = [...document.querySelectorAll('[id]')].map((el) => el.id)
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))]
})
expect(duplicateIds.length === 0, `DOM ids must be unique; duplicated: ${duplicateIds.join(', ')}`)

// Header nav must always show the current coarse group
const headerNavFailures = []
for (const [id, label] of [['selection', '组件'], ['feedback', '组件'], ['navigation', '组件'], ['overlays', '组件']]) {
  await page.evaluate((sectionId) => {
    const section = document.getElementById(sectionId)
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - 56, behavior: 'instant' })
  }, id)
  await page.waitForTimeout(220)
  const active = await page.locator('.site-header__nav a.active').first().innerText()
  if (active.trim() !== label) headerNavFailures.push(`${id} -> ${active.trim()}`)
}
expect(headerNavFailures.length === 0, `Header nav must keep a current-location indicator. ${headerNavFailures.join('; ')}`)

// A11y: skip link, single h1, labelled Selects, focus ring
const a11y = await page.evaluate(() => {
  const skip = document.querySelector('.skip-link')
  const labels = [...document.querySelectorAll('.demo-page .el-select input[role="combobox"]')].map((el) => el.getAttribute('aria-label'))
  const nav = document.querySelector('.site-nav a')
  nav?.focus()
  const outline = nav ? getComputedStyle(nav) : null
  return {
    skip: !!skip,
    h1: [...document.querySelectorAll('h1')].map((el) => el.textContent.trim()),
    unlabelled: labels.filter((label) => !label).length,
    navOutline: outline ? `${outline.outlineStyle} ${outline.outlineWidth}` : '',
  }
})
expect(a11y.skip, 'Workbench must expose a skip link')
expect(a11y.h1.length === 1, 'Workbench must have exactly one h1')
expect(a11y.unlabelled === 0, `Every Select combobox needs an accessible name; missing ${a11y.unlabelled}`)
expect(a11y.navOutline === 'solid 2px', 'Sidebar nav needs a visible 2px focus ring')

// Pattern table must scroll inside its own container, not clip columns
const patternTable = await page.evaluate(() => {
  const table = document.querySelector('.demo-list .el-table')
  const wrapper = document.querySelector('.demo-list .el-scrollbar__wrap')
  const current = document.querySelector('.demo-list .el-table__row.current-row td')
  const headers = [...document.querySelectorAll('.demo-list .el-table__header th')]
  const split = document.querySelector('#patterns .lucky-split-button')
  const splitMain = split?.querySelector(':scope > .el-button')
  const splitTrigger = split?.querySelector(':scope > .el-dropdown > .el-button')
  return {
    isElementPlusTable: table?.classList.contains('el-table') ?? false,
    scrolls: wrapper ? wrapper.scrollWidth > wrapper.clientWidth : false,
    tableWidth: table ? Math.round(table.getBoundingClientRect().width) : 0,
    contentWidth: wrapper?.scrollWidth ?? 0,
    columnWidthSum: Math.round(headers.reduce((sum, header) => sum + header.getBoundingClientRect().width, 0)),
    columns: headers.length,
    labels: headers.map((header) => header.textContent.trim()),
    fixedLeft: document.querySelectorAll('.demo-list .el-table__header th.el-table-fixed-column--left').length,
    fixedRight: document.querySelectorAll('.demo-list .el-table__header th.el-table-fixed-column--right').length,
    currentRowBg: current ? getComputedStyle(current).backgroundColor : null,
    split: split && splitMain && splitTrigger
      ? {
          mainWidth: Math.round(splitMain.getBoundingClientRect().width),
          triggerWidth: Math.round(splitTrigger.getBoundingClientRect().width),
          height: Math.round(splitMain.getBoundingClientRect().height),
        }
      : null,
  }
})
expect(patternTable.isElementPlusTable, 'Pattern list must use Element Plus Table')
expect(patternTable.scrolls, 'Pattern table must own its horizontal scroll')
expect(Math.abs(patternTable.contentWidth - patternTable.columnWidthSum) <= 1, 'Pattern table scroll width must cover all column widths')
expect(patternTable.columns === 25, 'Pattern table must render all 25 columns from the design')
expect(patternTable.fixedLeft === 5, 'Pattern table must pin the first five columns')
expect(patternTable.fixedRight === 1, 'Pattern table must pin the single action column')
expect(patternTable.labels.slice(0, 5).join('|') === '提单号|截单时间|委托类型|标签|委托状态', 'Pattern table must keep the five design columns fixed on the left')
expect(patternTable.labels.includes('备注') && patternTable.labels.includes('反馈'), 'Pattern table must place notes and feedback in the scrolling middle region')
expect(patternTable.split?.height === 32 && patternTable.split.mainWidth === 60 && patternTable.split.triggerWidth === 32, 'Split query button must use 32px height with 60 / 32 segments')
expect(patternTable.currentRowBg === 'rgb(241, 240, 255)', 'Selected row must use brand extralight #F1F0FF')

const fixedColumnScroll = await page.evaluate(async () => {
  const wrapper = document.querySelector('.demo-list .el-scrollbar__wrap')
  const headers = [...document.querySelectorAll('.demo-list .el-table__header th')]
  const left = headers[0]?.getBoundingClientRect()
  const middle = headers[5]?.getBoundingClientRect()
  const right = headers.at(-1)?.getBoundingClientRect()
  if (!wrapper || !left || !middle || !right) return null
  const before = { left: left.left, middle: middle.left, right: right.right }
  wrapper.scrollLeft = wrapper.scrollWidth
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const after = {
    left: headers[0].getBoundingClientRect().left,
    middle: headers[5].getBoundingClientRect().left,
    right: headers.at(-1).getBoundingClientRect().right,
  }
  wrapper.scrollLeft = 0
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  return { leftDelta: Math.round(after.left - before.left), middleDelta: Math.round(after.middle - before.middle), rightDelta: Math.round(after.right - before.right) }
})
expect(fixedColumnScroll?.leftDelta === 0, 'Left fixed columns must not move during horizontal scroll')
expect(fixedColumnScroll?.rightDelta === 0, 'Right action column must not move during horizontal scroll')
expect(fixedColumnScroll?.middleDelta < 0, 'Middle columns must move during horizontal scroll')

await page.locator('#patterns .lucky-split-button__trigger').click()
await page.waitForTimeout(150)
const splitMenuItems = await page.locator('.el-dropdown-menu__item:visible').count()
await page.keyboard.press('Escape')
expect(splitMenuItems >= 2, 'Split query button must open an Element Plus dropdown menu')

const documentMetrics = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
expect(documentMetrics.scrollWidth <= documentMetrics.width, 'Page must not overflow horizontally at 1346px');
expect(consoleErrors.length === 0, 'Console must not report errors');

await page.screenshot({ path: 'lucky-components-verified.png', fullPage: true });

console.log(JSON.stringify({
  pageSizeText,
  paginationButtonStyle,
  paginationOptionStyle,
  paginationPopperClass,
  tooltip: { count: tooltipCount, className: tooltipClass, style: tooltipStyle },
  popover: { count: popoverCount, className: popoverClass, style: popoverStyle, titleStyle: popoverTitleStyle },
  dialog: { count: dialogCount, className: dialogClass, style: dialogStyle, overlayBg, labelDisplay: dialogLabelDisplay, footerGap: dialogFooterGap },
  dialogClose: { rest: dialogCloseRest, hover: dialogCloseHover, focus: dialogCloseFocus },
  formAlignment,
  errorLayout,
  checkboxStyle,
  badgeLargeStyle,
  badgeSmallStyle,
  emptyStyle,
  pageContract,
  navSyncFailures,
  documentMetrics,
  failures,
  consoleErrors,
}, null, 2));

await browser.close();
if (failures.length) process.exitCode = 1;
