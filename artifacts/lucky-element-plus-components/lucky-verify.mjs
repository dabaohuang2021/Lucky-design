import { chromium } from 'playwright';
import fs from 'node:fs';

const tokenDocument = JSON.parse(
  fs.readFileSync(new URL('../lucky-homepage/tokens.json', import.meta.url), 'utf8'),
);
const tokenValue = (id) => tokenDocument.registry.find((token) => token.id === id)?.value;
const hexToRgb = (hex) =>
  `rgb(${hex.slice(1).match(/../g).map((value) => parseInt(value, 16)).join(', ')})`;
const neutralRegularRgb = hexToRgb(tokenValue('color.neutral.regular'));
const neutralPlaceholderRgb = hexToRgb(tokenValue('color.neutral.placeholder'));
const dangerDarkRgb = hexToRgb(tokenValue('color.status.danger.text'));
const statusTagRgb = {
  success: hexToRgb(tokenValue('color.status.success.deep')),
  warning: hexToRgb(tokenValue('color.status.warning.text')),
  danger: hexToRgb(tokenValue('color.status.danger.text')),
  info: hexToRgb(tokenValue('color.status.info.deep')),
  pending: hexToRgb(tokenValue('color.status.pending.text')),
};

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1346, height: 1100 }, deviceScaleFactor: 1 });
const consoleErrors = [];
page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', err => consoleErrors.push(String(err)));
await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
await page.locator('#patterns .lucky-filter-group .el-radio-button').nth(4).click();
const multiSelect = page.locator('input[aria-label="多选紧凑态"]')
  .locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " el-select ")][1]');
await multiSelect.click();
const multiOptions = page.locator('.el-select__popper:visible .el-select-dropdown__item');
await multiOptions.first().click();
await multiOptions.nth(1).click();
const multiTagClose = multiSelect.locator('.el-tag.is-closable .el-tag__close').first();
await multiTagClose.hover();
const multiTagCloseHover = await multiTagClose.evaluate(el => {
  const s = getComputedStyle(el);
  return {
    width: parseFloat(s.width),
    height: parseFloat(s.height),
    radius: s.borderRadius,
    color: s.color,
    background: s.backgroundColor,
  };
});
await page.waitForTimeout(150);
// Status switching now filters real rows. Return to the aggregate view before
// capturing the static visual baseline (pagination and representative cells).
await page.locator('#patterns .lucky-filter-group .el-radio-button').filter({ hasText: '全部' }).first().click();
await page.waitForTimeout(150);

const results = await page.evaluate(() => {
  const style = el => el ? getComputedStyle(el) : null;
  const px = v => v ? parseFloat(v) : null;
  const findField = label => [...document.querySelectorAll('.demo-field')]
    .find(field => field.querySelector('.demo-label')?.textContent.includes(label));
  const buttonSizes = findField('Button · 40 / 32 / 28')?.querySelectorAll('.el-button') ?? [];
  const buttons = [...buttonSizes].slice(0, 8).map(el => {
    const s = style(el);
    return { height: px(s.height), radius: px(s.borderRadius), fontWeight: s.fontWeight, fontSize: s.fontSize, lineHeight: s.lineHeight, text: el.textContent.trim() };
  });
  const inputField = findField('Input · 40 / 32 / 28');
  const inputs = [...(inputField?.querySelectorAll('.el-input__wrapper') ?? [])].slice(0, 3).map(el => {
    const s = style(el);
    const innerStyle = style(el.querySelector('.el-input__inner'));
    return { height: px(s.height), radius: px(s.borderRadius), fontSize: innerStyle?.fontSize, lineHeight: px(innerStyle?.lineHeight) };
  });
  const selectField = findField('Select · 40 / 32 / 28');
  const selects = [...(selectField?.querySelectorAll('.el-select__wrapper') ?? [])].slice(0, 4).map(el => {
    const s = style(el);
    return { height: px(s.height), radius: px(s.borderRadius), paddingLeft: px(s.paddingLeft), paddingRight: px(s.paddingRight), fontSize: s.fontSize, lineHeight: px(s.lineHeight) };
  });
  const defaultSelects = [...document.querySelectorAll('.lucky-theme .el-select:not(.el-select--large):not(.el-select--small) > .el-select__wrapper')].map(el => {
    const s = style(el);
    return { height: px(s.height), fontSize: px(s.fontSize), lineHeight: px(s.lineHeight) };
  });
  const compactSelects = [...(selectField?.querySelectorAll('.el-select--small .el-select__wrapper') ?? [])].slice(0, 4).map(el => {
    const s = style(el);
    return { height: px(s.height), radius: px(s.borderRadius), paddingLeft: px(s.paddingLeft), paddingRight: px(s.paddingRight), fontSize: px(s.fontSize), lineHeight: px(s.lineHeight) };
  });
  const patternSelects = [...document.querySelectorAll('#patterns .demo-toolbar--filters > .el-select > .el-select__wrapper')].map(el => {
    const s = style(el);
    return { height: px(s.height), radius: px(s.borderRadius), fontSize: px(s.fontSize), lineHeight: px(s.lineHeight) };
  });
  const patternDatePicker = (() => {
    const el = document.querySelector('#patterns .pattern-filter-date-field');
    const input = el?.querySelector('.el-range-input');
    if (!el || !input) return null;
    const outer = style(el);
    const inner = style(input);
    const caret = style(el.querySelector('.pattern-filter-date-caret'));
    const clear = style(el.querySelector('.el-range__close-icon'));
    return {
      height: px(outer.height),
      radius: px(outer.borderRadius),
      fontSize: px(inner.fontSize),
      lineHeight: px(inner.lineHeight),
      caretOpacity: px(caret?.opacity),
      clearVisibility: clear?.visibility,
    };
  })();
  const statusFilters = [...document.querySelectorAll('#patterns .lucky-filter-group .el-radio-button__inner')].map(el => {
    const s = style(el);
    const active = el.closest('.el-radio-button')?.classList.contains('is-active');
    const indicator = active ? getComputedStyle(el, '::after') : null;
    const label = el.querySelector('.lucky-status-filter__label');
    const count = el.querySelector('.lucky-status-filter__count');
    const countStyle = count ? style(count) : null;
    return {
      height: px(s.height),
      radius: px(s.borderRadius),
      fontSize: px(s.fontSize),
      lineHeight: px(s.lineHeight),
      fontWeight: s.fontWeight,
      color: s.color,
      paddingLeft: px(s.paddingLeft),
      paddingBottom: px(s.paddingBottom),
      boxShadow: s.boxShadow,
      labelGap: label && count ? count.getBoundingClientRect().left - label.getBoundingClientRect().right : null,
      indicatorLeft: indicator ? px(indicator.left) : null,
      indicatorRight: indicator ? px(indicator.right) : null,
      indicatorHeight: indicator ? px(indicator.height) : null,
      count: countStyle ? {
        height: px(countStyle.height),
        minWidth: px(countStyle.minWidth),
        paddingLeft: px(countStyle.paddingLeft),
        paddingRight: px(countStyle.paddingRight),
        radius: px(countStyle.borderRadius),
        fontSize: px(countStyle.fontSize),
        lineHeight: px(countStyle.lineHeight),
        fontWeight: countStyle.fontWeight,
        color: countStyle.color,
        background: countStyle.backgroundColor,
      } : null,
      active,
    };
  });
  const statusGroup = document.querySelector('#patterns .lucky-filter-group');
  const statusGroupStyle = style(statusGroup);
  const statusGroupMetrics = statusGroup ? {
    left: statusGroup.getBoundingClientRect().left,
    gap: px(statusGroupStyle.columnGap),
  } : null;
  const multiSelectTag = (() => {
    const input = document.querySelector('input[aria-label="多选紧凑态"]');
    const tag = input?.closest('.el-select')?.querySelector('.el-tag.is-closable');
    if (!tag) return null;
    const s = style(tag);
    const close = tag.querySelector('.el-tag__close');
    return {
      height: px(s.height),
      radius: px(s.borderRadius),
      paddingLeft: px(s.paddingLeft),
      paddingRight: px(s.paddingRight),
      fontSize: px(s.fontSize),
      lineHeight: px(s.lineHeight),
      color: s.color,
      background: s.backgroundColor,
      borderColor: s.borderColor,
      closeVisible: Boolean(close && close.getBoundingClientRect().width > 0),
    };
  })();
  const patternAlignment = (() => {
    const tab = document.querySelector('#patterns .lucky-tabs');
    const filters = document.querySelector('#patterns .demo-toolbar--filters');
    const filterContent = filters?.firstElementChild;
    const checks = document.querySelector('#patterns .pattern-check-group');
    const search = document.querySelector('#patterns .pattern-filter-search');
    const actions = document.querySelector('#patterns .demo-filter-actions');
    const table = document.querySelector('#patterns .demo-list .el-table');
    if (!tab || !filters || !filterContent || !checks || !search || !actions || !table || !statusGroup) return null;
    const edges = el => {
      const box = el.getBoundingClientRect();
      return { left: box.left, right: box.right };
    };
    return {
      tab: edges(tab),
      filterBand: edges(filters),
      filterContent: edges(filterContent),
      checks: edges(checks),
      search: edges(search),
      actions: edges(actions),
      status: edges(statusGroup),
      table: edges(table),
      checksInFilters: filters.contains(checks),
      actionsInFilters: filters.contains(actions),
      checksAfterSearch: Boolean(search.compareDocumentPosition(checks) & Node.DOCUMENT_POSITION_FOLLOWING),
      filterPaddingLeft: getComputedStyle(filters).paddingLeft,
      filterPaddingRight: getComputedStyle(filters).paddingRight,
    };
  })();
  const patternDividers = (() => {
    const primary = document.querySelector('#patterns .lucky-tabs--primary .el-tabs__nav-wrap');
    const secondary = document.querySelector('#patterns .demo-status-filter');
    if (!primary || !secondary) return null;
    const primaryRule = getComputedStyle(primary, '::after');
    const secondaryRule = style(secondary);
    return {
      primaryHeight: px(primaryRule.height),
      primaryColor: primaryRule.backgroundColor,
      secondaryTopWidth: px(secondaryRule.borderTopWidth),
      secondaryBottomWidth: px(secondaryRule.borderBottomWidth),
      secondaryBottomColor: secondaryRule.borderBottomColor,
    };
  })();
  const statusFilterDivider = (() => {
    const group = document.querySelector('#patterns .lucky-filter-group');
    if (!group) return null;
    const s = style(group);
    const divider = getComputedStyle(group, '::after');
    return {
      divided: group.classList.contains('lucky-filter-group--divided'),
      fullBleed: group.classList.contains('lucky-filter-group--full-bleed'),
      width: group.getBoundingClientRect().width,
      borderBottomWidth: px(s.borderBottomWidth),
      borderBottomColor: s.borderBottomColor,
      paddingBottom: px(s.paddingBottom),
      dividerBackground: divider.backgroundColor,
      dividerLeft: px(divider.left),
      dividerRight: px(divider.right),
      dividerHeight: px(divider.height),
    };
  })();
  const selectPlaceholderColor = style(document.querySelector('#patterns .pattern-filter-select .el-select__placeholder'))?.color;
  const searchPlaceholderColor = (() => {
    const input = document.querySelector('#patterns .pattern-filter-search input');
    return input ? getComputedStyle(input, '::placeholder').color : null;
  })();
  const capsules = [...document.querySelectorAll('#patterns .lucky-capsule')].map(el => {
    const s = style(el);
    return { height: px(s.height), radius: px(s.borderRadius), fontSize: px(s.fontSize) };
  });
  const capsuleDetails = (() => {
    const describeCapsule = el => {
      if (!el) return null;
      const s = style(el);
      const svg = el.querySelector('svg');
      return {
        text: el.textContent.trim(),
        height: px(s.height),
        radius: px(s.borderRadius),
        paddingLeft: px(s.paddingLeft),
        paddingRight: px(s.paddingRight),
        iconWidth: svg ? svg.getBoundingClientRect().width : null,
      };
    };
    return {
      outline: describeCapsule([...document.querySelectorAll('#patterns .lucky-capsule--outline')]
        .find(el => el.textContent.trim() === '邮件')),
      dashed: describeCapsule([...document.querySelectorAll('#patterns .lucky-capsule--dashed')]
        .find(el => el.textContent.trim() === '标签')),
    };
  })();
  const foundationFilterSelects = [...document.querySelectorAll('.filter-surface .demo-toolbar--filters > .el-select')].map(el => {
    const wrapper = el.querySelector('.el-select__wrapper');
    const s = style(wrapper);
    return {
      text: el.innerText.trim(),
      height: px(s.height),
      radius: px(s.borderRadius),
      paddingLeft: px(s.paddingLeft),
      paddingRight: px(s.paddingRight),
      fontSize: s.fontSize,
      lineHeight: px(s.lineHeight),
      width: el.getBoundingClientRect().width,
    };
  });
  const pagination = (() => {
    const root = document.querySelector('#patterns .el-pagination');
    if (!root) return null;
    const total = root.querySelector('.el-pagination__total');
    const sizes = root.querySelector('.el-pagination__sizes');
    const sizeSelect = root.querySelector('.el-pagination__sizes .el-select__wrapper');
    const prev = root.querySelector('.btn-prev');
    const pager = root.querySelector('.el-pager');
    const pages = [...root.querySelectorAll('.el-pager li')];
    const next = root.querySelector('.btn-next');
    const gap = (before, after) => before && after
      ? after.getBoundingClientRect().left - before.getBoundingClientRect().right
      : null;
    const totalStyle = style(total);
    const sizeStyle = style(sizeSelect);
    return {
      totalText: total?.textContent.trim(),
      totalFontSize: totalStyle?.fontSize,
      totalLineHeight: px(totalStyle?.lineHeight),
      totalGap: gap(total, sizes),
      groupGap: gap(sizes, prev),
      prevGap: gap(prev, pages[0]),
      pageGap: gap(pages[0], pages[1]),
      nextGap: gap(pages.at(-1), next),
      pageSizeWidth: sizes?.getBoundingClientRect().width,
      pageSizePaddingLeft: px(sizeStyle?.paddingLeft),
      pageSizePaddingRight: px(sizeStyle?.paddingRight),
      pageSizeRadius: px(sizeStyle?.borderRadius),
      controlRadii: [prev, ...pages, next].map(el => px(style(el).borderRadius)),
      pagerWidth: pager?.getBoundingClientRect().width,
    };
  })();
  const primaryTabs = [...document.querySelectorAll('#patterns .lucky-tabs--primary .el-tabs__item')].map(el => {
    const s = style(el);
    const indicator = el.classList.contains('is-active') ? getComputedStyle(el, '::after') : null;
    return { text: el.textContent.trim(), height: px(s.height), fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, paddingLeft: px(s.paddingLeft), paddingRight: px(s.paddingRight), paddingBottom: px(s.paddingBottom), indicatorLeft: indicator ? px(indicator.left) : null, indicatorRight: indicator ? px(indicator.right) : null };
  });
  const secondaryTabs = [...document.querySelectorAll('.lucky-tabs--secondary .el-tabs__item')].slice(0,3).map(el => {
    const s = style(el);
    return { text: el.textContent.trim(), height: px(s.height), fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, paddingLeft: px(s.paddingLeft), paddingRight: px(s.paddingRight), paddingBottom: px(s.paddingBottom), active: el.classList.contains('is-active') };
  });
  const checkboxes = [...document.querySelectorAll('.el-checkbox')].slice(0,5).map(el => {
    const box = el.querySelector('.el-checkbox__inner');
    const bs = style(box);
    return { label: el.textContent.trim(), boxWidth: px(bs.width), boxHeight: px(bs.height), radius: px(bs.borderRadius), fontWeight: style(el.querySelector('.el-checkbox__label')).fontWeight };
  });
  const tags = [...document.querySelectorAll('.el-tag')].slice(0,14).map(el => {
    const s = style(el);
    return { text: el.textContent.trim(), height: px(s.height), radius: px(s.borderRadius), fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, bg: s.backgroundColor, border: s.borderColor, color: s.color };
  });
  const searchInput = document.querySelector('.demo-toolbar--filters .el-input__wrapper');
  const searchInputStyle = style(searchInput);
  const searchInputInnerStyle = style(searchInput?.querySelector('.el-input__inner'));
  const filterActionGroup = document.querySelector('.filter-surface .demo-filter-actions');
  const filterActions = [...(filterActionGroup?.querySelectorAll('.el-button') ?? [])].map(el => {
    const s = style(el);
    return { height: px(s.height), fontSize: px(s.fontSize), lineHeight: px(s.lineHeight) };
  });
  const createTask = [...document.querySelectorAll('.demo-top-actions > .el-button')][0];
  const createTaskStyle = style(createTask);
  const filterGap = filterActionGroup ? px(style(filterActionGroup).columnGap) : null;
  const buttonRowGaps = [...document.querySelectorAll('.demo-button-row')].map(row => {
    const buttons = row.querySelectorAll(':scope > .el-button');
    return buttons.length > 1 ? buttons[1].getBoundingClientRect().left - buttons[0].getBoundingClientRect().right : null;
  });
  const dangerButton = document.querySelector('.demo-button-row .el-button--danger');
  const formError = document.querySelector('#forms .el-form-item__error');
  const dangerTag = document.querySelector('.lucky-tag--danger');
  const statusTagColors = Object.fromEntries(
    ['success', 'warning', 'danger', 'info', 'pending'].map((status) => {
      const tag = document.querySelector(`.lucky-tag--${status}`);
      return [status, tag ? style(tag).color : null];
    }),
  );
  const warningText = document.querySelector('#patterns .pattern-cell-warning');
  const dangerProbe = document.createElement('span');
  dangerProbe.style.color = 'var(--el-color-danger)';
  document.querySelector('.lucky-theme')?.append(dangerProbe);
  const messageDangerColor = dangerProbe ? getComputedStyle(dangerProbe).color : null;
  dangerProbe.remove();
  const badgeLarge = document.querySelector('.lucky-badge--large');
  const badgeSmall = document.querySelector('.lucky-badge--small');
  return {
    viewport: { width: innerWidth, height: innerHeight },
    document: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth },
    buttons, inputs, selects, defaultSelects, compactSelects, patternSelects, patternDatePicker, statusFilters, statusGroupMetrics, multiSelectTag, patternAlignment, patternDividers, statusFilterDivider, selectPlaceholderColor, searchPlaceholderColor, capsules, capsuleDetails, foundationFilterSelects, pagination, primaryTabs, secondaryTabs, checkboxes, tags,
    searchInput: searchInputStyle ? { height: px(searchInputStyle.height), fontSize: px(searchInputStyle.fontSize), lineHeight: px(searchInputStyle.lineHeight) } : null,
    searchInputInner: searchInputInnerStyle ? { fontSize: px(searchInputInnerStyle.fontSize), lineHeight: px(searchInputInnerStyle.lineHeight) } : null,
    filterActions,
    createTask: createTaskStyle ? { height: px(createTaskStyle.height), fontSize: px(createTaskStyle.fontSize), lineHeight: px(createTaskStyle.lineHeight) } : null,
    filterGap,
    buttonRowGaps,
    statusColors: {
      dangerButton: dangerButton ? style(dangerButton).backgroundColor : null,
      formError: formError ? style(formError).color : null,
      dangerTag: dangerTag ? style(dangerTag).color : null,
      statusTags: statusTagColors,
      warningText: warningText ? style(warningText).color : null,
      messageDanger: messageDangerColor,
      badgeLarge: badgeLarge ? style(badgeLarge).backgroundColor : null,
      badgeSmall: badgeSmall ? style(badgeSmall).backgroundColor : null,
    },
  };
});

// Select interaction + teleported popper scope
const compactSelect = page.locator('#component-select .el-select').nth(2);
await compactSelect.click();
await page.waitForTimeout(200);
const popper = page.locator('.el-select__popper:visible');
const popperCount = await popper.count();
const popperClass = popperCount ? await popper.first().getAttribute('class') : null;
const visibleOptions = popper.first().locator('.el-select-dropdown__item');
const optionVisible = await visibleOptions.first().isVisible().catch(() => false);
const optionMetrics = optionVisible
  ? await visibleOptions.first().evaluate(el => {
      const s = getComputedStyle(el);
      return {
        height: parseFloat(s.height),
        paddingLeft: parseFloat(s.paddingLeft),
        paddingRight: parseFloat(s.paddingRight),
        fontSize: s.fontSize,
        lineHeight: s.lineHeight,
      };
    })
  : null;
await visibleOptions.first().click().catch(() => {});
const selectedText = await compactSelect.innerText().catch(() => '');
await page.keyboard.press('Escape');
await page.waitForTimeout(100);

// Foundation filters must reuse the list-page filter-chip behavior.
const foundationFilter = page.locator('.filter-surface .demo-toolbar--filters > .el-select').first();
const foundationWidthBefore = (await foundationFilter.boundingBox())?.width ?? 0;
await foundationFilter.click();
await page.waitForTimeout(150);
await page.locator('.el-select__popper:visible .el-select-dropdown__item')
  .filter({ hasText: '迅捷国际货运' })
  .click();
await page.waitForTimeout(100);
const selectedFoundationFilter = await foundationFilter.evaluate(el => {
  const wrapper = el.querySelector('.el-select__wrapper');
  const style = getComputedStyle(wrapper);
  const placeholder = el.querySelector('.el-select__placeholder');
  return {
    text: el.innerText.trim(),
    active: el.classList.contains('pattern-filter--active'),
    width: el.getBoundingClientRect().width,
    background: style.backgroundColor,
    color: placeholder ? getComputedStyle(placeholder).color : null,
  };
});

// Tab switching
await page.locator('.lucky-tabs--secondary .el-tabs__item').nth(2).click();
await page.waitForTimeout(100);
const secondaryActive = await page.locator('.lucky-tabs--secondary .el-tabs__item.is-active').first().innerText();

await page.locator('#patterns .lucky-date-picker').click();
await page.waitForTimeout(150);
const datePopper = page.locator('.el-picker__popper:visible').first();
const datePopperClass = await datePopper.getAttribute('class');
const dateIconStroke = await page.locator('#patterns .lucky-date-picker .el-range__icon svg').evaluate(el => getComputedStyle(el).strokeWidth);
await page.keyboard.press('Escape');

const tableScrollWrap = page.locator('#patterns .demo-list .el-scrollbar__wrap').first();
await tableScrollWrap.evaluate(el => {
  el.scrollLeft = 900;
  el.dispatchEvent(new Event('scroll', { bubbles: true }));
});
await page.waitForTimeout(150);
const tableLayering = await page.evaluate(() => {
  const table = document.querySelector('#patterns .demo-list .el-table');
  const left = table?.querySelector('tbody td.el-table-fixed-column--left.is-last-column');
  const right = table?.querySelector('tbody td.el-table-fixed-column--right.is-first-column');
  const firstLeft = table?.querySelector('tbody td.el-table-fixed-column--left');
  const middle = table?.querySelector('tbody td:not(.el-table-fixed-column--left):not(.el-table-fixed-column--right)');
  const metric = el => {
    const s = getComputedStyle(el);
    const before = getComputedStyle(el, '::before');
    return {
      zIndex: Number(s.zIndex),
      backgroundColor: s.backgroundColor,
      boxShadow: s.boxShadow,
      beforeBoxShadow: before.boxShadow,
    };
  };
  const hitTarget = el => {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      insideFixedColumn: Boolean(hit?.closest('td.el-table-fixed-column--left, td.el-table-fixed-column--right')),
      insideExpectedCell: hit?.closest('td') === el,
    };
  };
  return {
    state: table?.className,
    hasLuckyTableClass: Boolean(table?.classList.contains('lucky-table')),
    firstLeft: firstLeft ? { ...metric(firstLeft), hit: hitTarget(firstLeft) } : null,
    left: left ? metric(left) : null,
    right: right ? metric(right) : null,
    middle: middle ? metric(middle) : null,
    leftHit: hitTarget(left),
    rightHit: hitTarget(right),
  };
});

const overflowAction = page.getByRole('button', { name: '更多操作' }).first();
const overflowRestColor = await overflowAction.evaluate(el => getComputedStyle(el).color);
await overflowAction.hover();
await page.waitForTimeout(150);
const overflowHoverColor = await overflowAction.evaluate(el => getComputedStyle(el).color);

const queryMenuTrigger = page.locator('#patterns .lucky-split-button [aria-label="更多查询操作"]');
await queryMenuTrigger.click();
await page.waitForTimeout(180);
const dropdownPopper = page.locator('.el-dropdown__popper:visible').first();
const dropdownPopperClass = await dropdownPopper.getAttribute('class');
const dropdownItem = dropdownPopper.locator('.el-dropdown-menu__item').first();
const dropdownItemStyle = await dropdownItem.evaluate(el => {
  const s = getComputedStyle(el);
  return { color: s.color, fontSize: s.fontSize, lineHeight: s.lineHeight };
});
await page.keyboard.press('Escape');

const primaryTabFocus = page.locator('#patterns .lucky-tabs--primary .el-tabs__item').first();
await primaryTabFocus.focus();
const tabFocusStyle = await primaryTabFocus.evaluate(el => {
  const s = getComputedStyle(el);
  return { outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, outlineOffset: s.outlineOffset, boxShadow: s.boxShadow };
});

await page.screenshot({ path: 'lucky-components-verified.png', fullPage: true });

const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
expect(results.inputs.map(x => x.height).join(',') === '40,32,28', 'Input heights must be 40,32,28');
expect(results.selects.map(x => x.height).join(',') === '40,32,28,28', 'Select heights must be 40,32,28,28');
expect(results.compactSelects.every(x => x.height === 28 && x.paddingLeft === 8 && x.paddingRight === 8 && x.radius === 4), 'Compact Select must be 28px, r4, 8px inline padding');
expect(results.patternSelects.length === 9 && results.patternSelects.every(x => x.height === 32 && x.radius === 4 && x.fontSize === 14 && x.lineHeight === 22), 'All 9 pattern filter Selects must use the standard 32px / T4 14/22 variant');
expect(results.patternDatePicker?.height === 32 && results.patternDatePicker.radius === 4 && results.patternDatePicker.fontSize === 14 && results.patternDatePicker.lineHeight === 22 && results.patternDatePicker.caretOpacity === 1 && results.patternDatePicker.clearVisibility === 'hidden', 'Pattern DatePicker must use a 32px field with a visible caret and hover-only clear action');
expect(results.statusFilters.length === 8 && results.statusFilters.every(x => x.height === 32 && x.radius === 0 && x.fontSize === 14 && x.lineHeight === 22 && x.fontWeight === '600' && x.paddingLeft === 0 && x.paddingBottom === 10 && x.boxShadow === 'none' && x.labelGap === 8), 'Status filters must render 8 items at 32px / r0 / T4 14/22 / 600 with a 10px title-to-rule gap, 8px label-to-badge gaps and no inline padding or residual shadow');
expect(results.statusFilters.filter(x => !x.active).every(x => x.color === neutralRegularRgb), `Inactive status filters must use neutral regular ${tokenValue('color.neutral.regular')}`);
expect(results.statusFilters.filter(x => x.active).every(x => x.color === 'rgb(23, 24, 26)' && x.indicatorLeft === 0 && x.indicatorRight === 0 && x.indicatorHeight === 3), 'Active status filters must use primary text and span the full item with a 3px underline');
expect(results.statusFilters.every(x => x.count?.height === 22 && x.count?.minWidth === 19 && x.count?.paddingLeft === 6 && x.count?.paddingRight === 6 && x.count?.radius === 12 && x.count?.fontSize === 12 && x.count?.lineHeight === 20 && x.count?.fontWeight === '600' && x.count?.color === 'rgb(87, 69, 255)' && x.count?.background === 'rgb(245, 247, 250)'), 'Status count badges must match the design: 22px high, 19px minimum width, 6px inline padding, r12, T5 12/20 / 600, brand text on #F5F7FA');
expect(results.multiSelectTag?.height === 24 && results.multiSelectTag?.radius === 4 && results.multiSelectTag?.paddingLeft === 8 && results.multiSelectTag?.paddingRight === 8 && results.multiSelectTag?.fontSize === 12 && results.multiSelectTag?.lineHeight === 20 && results.multiSelectTag?.color === 'rgb(23, 24, 26)' && results.multiSelectTag?.background === 'rgb(232, 234, 238)' && results.multiSelectTag?.borderColor === 'rgba(0, 0, 0, 0)' && results.multiSelectTag?.closeVisible, 'Multi-select values must use neutral solid Tag colors while retaining the remove action');
expect(multiTagCloseHover.width === multiTagCloseHover.height && multiTagCloseHover.radius === '50%' && multiTagCloseHover.color === neutralRegularRgb && multiTagCloseHover.background === 'rgb(225, 226, 230)', 'Tag remove hover must use a circular, deeper neutral background with a lighter neutral icon');
expect(results.statusGroupMetrics?.gap === 40, 'Status filter items must use a 40px group gap');
expect(results.patternAlignment && ['tab', 'filterBand', 'status', 'table'].every(key => Math.abs(results.patternAlignment[key].left - results.patternAlignment.table.left) < 1 && Math.abs(results.patternAlignment[key].right - results.patternAlignment.table.right) < 1) && Math.abs(results.patternAlignment.filterContent.left - results.patternAlignment.table.left) < 1 && results.patternAlignment.checksInFilters && results.patternAlignment.actionsInFilters && results.patternAlignment.checksAfterSearch && Math.abs(results.patternAlignment.actions.right - results.patternAlignment.filterBand.right) < 1 && results.patternAlignment.filterPaddingLeft === '0px' && results.patternAlignment.filterPaddingRight === '0px', 'Pattern tabs, filters, status group and table must share content edges; checkbox filters must follow search inside the wrapping filter band and actions must stay right-aligned');
expect(results.patternDividers?.secondaryTopWidth === 0 && results.patternDividers?.secondaryBottomWidth === 0 && results.patternDividers?.primaryHeight === 1, 'Pattern filter container must not add page-owned dividers around the shared status filter group');
expect(results.statusFilterDivider?.divided && !results.statusFilterDivider?.fullBleed && results.statusFilterDivider?.width > 900 && results.statusFilterDivider?.paddingBottom === 0 && results.statusFilterDivider?.borderBottomWidth === 1 && results.statusFilterDivider?.borderBottomColor === 'rgb(232, 234, 238)', 'Status filtering must use a content-width divider aligned with the primary tab rule');
expect(results.selectPlaceholderColor === 'rgb(23, 24, 26)' && results.searchPlaceholderColor === neutralPlaceholderRgb, `Select placeholders must use body text color; search placeholders use neutral placeholder ${tokenValue('color.neutral.placeholder')}`);
expect(
  [
    results.statusColors.dangerButton,
    results.statusColors.formError,
    results.statusColors.dangerTag,
    results.statusColors.warningText,
    results.statusColors.messageDanger,
    results.statusColors.badgeLarge,
    results.statusColors.badgeSmall,
  ].every((color) => color === dangerDarkRgb),
  `Danger button, form error, message mapping, danger tag, warning text and numeric badges must use danger Dark ${tokenValue('color.status.danger.text')}`,
);
expect(
  Object.entries(statusTagRgb).every(([status, color]) => results.statusColors.statusTags[status] === color),
  'All status tags must use their confirmed Dark text colors',
);
expect(results.capsules.length > 0 && results.capsules.every(x => x.height === 24 && x.radius === 12 && x.fontSize === 12), 'Capsules must be 24px / r12 / T5');
expect(results.capsuleDetails.dashed?.paddingLeft === 8 && results.capsuleDetails.dashed?.paddingRight === 8 && results.capsuleDetails.dashed?.radius === 12 && results.capsuleDetails.dashed?.iconWidth === 16, 'Dashed icon capsules must use 8px inline padding, r12 and a 16px Lucide icon');
expect(results.foundationFilterSelects.length === 4 && results.foundationFilterSelects.every(x => x.height === 32 && x.radius === 4 && x.paddingLeft === 8 && x.paddingRight === 8 && x.fontSize === '14px' && x.lineHeight === 22 && !x.text.includes('请选择')), 'Foundation filters must use the same 32px / r4 / T4 14/22 filter-chip shell as list pages');
expect(selectedFoundationFilter.active && selectedFoundationFilter.text.includes('客户：迅捷国际货运') && selectedFoundationFilter.width > foundationWidthBefore && selectedFoundationFilter.background === 'rgb(241, 240, 255)' && selectedFoundationFilter.color === 'rgb(87, 69, 255)', 'Selecting a foundation filter must show name:value, expand to content width and use the active brand chip');
expect(results.pagination?.totalText === '共 33 条' && results.pagination?.totalFontSize === '14px' && results.pagination?.totalLineHeight === 22 && results.pagination?.totalGap === 8, 'Pagination total must use T4 and sit 8px before the page-size Select');
expect(results.pagination?.pageSizeWidth === 120 && results.pagination?.pageSizePaddingLeft === 8 && results.pagination?.pageSizePaddingRight === 8 && results.pagination?.pageSizeRadius === 4, 'Pagination page-size Select must be 120x32 with 8px inline padding and r4');
expect(results.pagination?.groupGap === 16 && results.pagination?.prevGap === 4 && results.pagination?.pageGap === 4 && results.pagination?.nextGap === 4 && results.pagination?.controlRadii.every(x => x === 4), 'Pagination groups must use 16px outer spacing and 4px-spaced r4 page controls');
expect(results.buttons.filter(x => x.height === 40).every(x => x.fontSize === '16px' && x.lineHeight === '24px'), '40px buttons must use T3 16/24');
expect(results.buttons.filter(x => x.height === 32).every(x => x.fontSize === '14px' && x.lineHeight === '22px'), '32px buttons must use T4 14/22');
expect(results.buttons.filter(x => x.height === 28).every(x => x.fontSize === '12px' && x.lineHeight === '20px'), '28px buttons must use T5 12/20');
expect(results.inputs.map(x => x.fontSize).join(',') === '16px,14px,12px', 'Inputs at 40/32/28 must use 16/14/12px text');
expect(results.inputs.map(x => x.lineHeight).join(',') === '24,22,20', 'Inputs at 40/32/28 must use 24/22/20px line height');
expect(results.selects.map(x => x.fontSize).join(',') === '16px,14px,12px,12px', 'Selects at 40/32/28 must use 16/14/12px text');
expect(results.selects.map(x => x.lineHeight).join(',') === '24,22,20,20', 'Selects at 40/32/28 must use 24/22/20px line height');
expect(results.defaultSelects.length > 0 && results.defaultSelects.every(x => x.height === 32 && x.fontSize === 14 && x.lineHeight === 22), 'Every Select without an explicit size must default to 32px and T4 14/22');
expect(results.primaryTabs.every(x => x.height === 40 && x.fontSize === '20px' && x.lineHeight === '28px' && x.fontWeight === '500' && x.paddingBottom === 8), 'Primary Tabs must be 40px and H5 20/28/500 with a 12px title-to-rule gap');
expect(results.primaryTabs.every((x, index) => x.paddingLeft === (index === 0 ? 0 : 20) && x.paddingRight === 20), 'Primary Tabs must align the first label to the content edge and keep 20px inline spacing');
expect(results.primaryTabs[0]?.indicatorLeft === 0 && results.primaryTabs[0]?.indicatorRight === 20, 'The first active Tab indicator must span the label without the left gutter');
expect(results.secondaryTabs.every(x => x.height === 32 && x.fontSize === '14px' && x.lineHeight === '22px' && x.paddingBottom === 6), 'Secondary Tabs must be 32px and T4 14/22 with a 10px title-to-rule gap');
expect(results.secondaryTabs.every((x, index) => x.paddingLeft === (index === 0 ? 0 : 20) && x.paddingRight === 20), 'Secondary Tabs must align the first label to the content edge and keep 20px inline spacing');
expect(results.secondaryTabs.some(x => x.active && x.fontWeight === '500'), 'Secondary active Tab must use 500 weight');
expect(results.checkboxes.every(x => x.boxWidth === 16 && x.boxHeight === 16 && x.radius === 2), 'Checkbox boxes must be 16x16 with r2');
expect(results.tags.every(x => x.height === 24 && x.radius === 4 && x.fontSize === '12px' && x.lineHeight === '20px' && x.fontWeight === '400'), 'Tags must be 24px high, r4, T5');
expect(results.searchInput?.height === 32 && results.searchInput?.lineHeight === 22 && results.searchInputInner?.fontSize === 14 && results.searchInputInner?.lineHeight === 22, 'Search input must default to 32px / T4 14/22');
expect(results.filterActions.length === 3 && results.filterActions.every(x => x.height === 32 && x.fontSize === 14 && x.lineHeight === 22), 'Query split-button segments and reset button must default to 32px / T4 14/22');
expect(results.createTask?.height === 32 && results.createTask?.fontSize === 14 && results.createTask?.lineHeight === 22, 'Create task button must default to 32px / T4 14/22');
expect(results.filterGap === 16, 'Query and reset action gap must be 16px');
expect(results.buttonRowGaps.every(gap => gap === 16), 'Button demo rows must use 16px horizontal gaps');
expect(results.document.scrollWidth === results.document.clientWidth, 'Page must not overflow horizontally');
expect(popperCount === 1 && popperClass?.split(/\s+/).includes('lucky-theme') && optionVisible, 'Select popper must be visible and inherit .lucky-theme');
expect(optionMetrics?.height === 32 && optionMetrics?.paddingLeft === 16 && optionMetrics?.paddingRight === 16 && optionMetrics?.fontSize === '14px' && optionMetrics?.lineHeight === '32px', 'Select options must be 32px high with 16px inline padding and T4 typography');
expect(selectedText.length > 0, 'Select option interaction must update the displayed value');
expect(secondaryActive.includes('执行中'), 'Secondary Tab switching must update active state');
expect(datePopperClass?.split(/\s+/).includes('lucky-theme'), 'DatePicker popper must inherit .lucky-theme');
expect(dateIconStroke === '1.75px', 'DatePicker must use the Lucide 1.75 icon stroke');
expect(tableLayering.state?.split(/\s+/).includes('is-scrolling-middle'), 'Table must enter the middle scroll state');
expect(tableLayering.hasLuckyTableClass, 'Pattern list must render through the LuckyTable Element Plus wrapper');
expect(tableLayering.firstLeft?.backgroundColor !== 'rgba(0, 0, 0, 0)' && tableLayering.left?.backgroundColor !== 'rgba(0, 0, 0, 0)' && tableLayering.right?.backgroundColor !== 'rgba(0, 0, 0, 0)', 'Fixed table columns must stay opaque above the scrolling middle region');
expect(tableLayering.firstLeft?.hit?.insideFixedColumn && tableLayering.firstLeft?.hit?.insideExpectedCell && tableLayering.leftHit?.insideFixedColumn && tableLayering.leftHit?.insideExpectedCell && tableLayering.rightHit?.insideFixedColumn && tableLayering.rightHit?.insideExpectedCell, 'Fixed columns must own hit testing across their visible area');
expect(tableLayering.left?.boxShadow === 'none' && tableLayering.right?.boxShadow === 'none', 'Fixed columns must not add a second cell-wide shadow');
expect(/\) -2px 0px 4px/.test(tableLayering.left?.beforeBoxShadow ?? ''), 'The left fixed boundary must expose only its left-facing sticky shadow');
expect(/\) 2px 0px 4px/.test(tableLayering.right?.beforeBoxShadow ?? ''), 'The right fixed boundary must expose only its right-facing sticky shadow');
expect(tableLayering.left?.zIndex > tableLayering.middle?.zIndex && tableLayering.right?.zIndex > tableLayering.middle?.zIndex, 'Fixed columns must sit above the scrolling middle column');
expect(overflowRestColor === neutralRegularRgb && overflowHoverColor === 'rgb(87, 69, 255)', `Overflow action must rest at neutral regular ${tokenValue('color.neutral.regular')} and use brand primary on hover`);
expect(dropdownPopperClass?.split(/\s+/).includes('lucky-theme') && dropdownItemStyle.color === 'rgb(23, 24, 26)' && dropdownItemStyle.fontSize === '14px' && dropdownItemStyle.lineHeight === '22px', 'Dropdown menus must inherit the Lucky theme and use primary T4 text');
expect(tabFocusStyle.outlineWidth === '2px' && tabFocusStyle.outlineColor === 'rgb(186, 179, 255)' && tabFocusStyle.outlineOffset === '-2px' && tabFocusStyle.boxShadow === 'none', 'Tabs must use the shared 2px BrandLighter inset focus ring');
expect(consoleErrors.length === 0, 'Console must not report errors');

console.log(JSON.stringify({ results, interaction: { popperCount, popperClass, optionVisible, optionMetrics, selectedText, foundationWidthBefore, selectedFoundationFilter, secondaryActive, datePopperClass, dateIconStroke, tableLayering, overflowRestColor, overflowHoverColor, dropdownPopperClass, dropdownItemStyle, tabFocusStyle }, failures, consoleErrors }, null, 2));
await browser.close();
if (failures.length) process.exitCode = 1;
