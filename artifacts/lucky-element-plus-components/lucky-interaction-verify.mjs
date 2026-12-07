import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1346, height: 1100 } });
const errors = [];
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push(String(err)));
await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });

const select = page.locator('#component-select .el-select').nth(2);
const siblingSelects = page.locator('#component-select .el-select');
const siblingBefore = await siblingSelects.allInnerTexts();
await select.click();
await page.waitForTimeout(250);
const visiblePoppers = page.locator('.el-select__popper:visible');
const popperCount = await visiblePoppers.count();
const popperClass = popperCount ? await visiblePoppers.first().getAttribute('class') : null;
const dropdown = visiblePoppers.first().locator('.el-select-dropdown__item');
const optionCount = await dropdown.count();
const optionTexts = await dropdown.allInnerTexts();
const optionVisible = optionCount ? await dropdown.first().isVisible() : false;
if (optionVisible) await dropdown.first().click();
await page.waitForTimeout(200);
const selectedText = (await select.innerText()).trim();
const siblingAfter = await siblingSelects.allInnerTexts();
const selectsStayIndependent = siblingAfter.every((text, index) => index === 2 || text === siblingBefore[index]);

const primaryBefore = await page.locator('.lucky-tabs--primary .el-tabs__item.is-active').first().innerText();
await page.locator('.lucky-tabs--primary .el-tabs__item').nth(1).click();
await page.waitForTimeout(150);
const primaryAfter = await page.locator('.lucky-tabs--primary .el-tabs__item.is-active').first().innerText();

const secondaryBefore = await page.locator('.lucky-tabs--secondary .el-tabs__item.is-active').first().innerText();
await page.locator('.lucky-tabs--secondary .el-tabs__item').nth(2).click();
await page.waitForTimeout(150);
const secondaryAfter = await page.locator('.lucky-tabs--secondary .el-tabs__item.is-active').first().innerText();

const statusException = page.locator('#patterns .lucky-filter-group .el-radio-button').filter({ hasText: '异常' }).first();
await statusException.click();
await page.waitForTimeout(150);
const statusSwitch = {
  activeText: (await page.locator('#patterns .lucky-filter-group .el-radio-button.is-active').innerText()).replace(/\s+/g, ' ').trim(),
  activeCount: await page.locator('#patterns .lucky-filter-group .el-radio-button.is-active').count(),
};

const multiSelect = page.locator('input[aria-label="多选紧凑态"]')
  .locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " el-select ")][1]');
await multiSelect.click();
const multiOptions = page.locator('.el-select__popper:visible .el-select-dropdown__item');
await multiOptions.first().click();
await multiOptions.nth(1).click();
const multiTags = multiSelect.locator('.el-tag.is-closable');
const multiBeforeClose = await multiTags.allInnerTexts();
await multiTags.nth(1).locator('.el-tag__close').click();
const multiAfterClose = await multiSelect.locator('.el-tag.is-closable').allInnerTexts();

const patternCompany = page.locator('.pattern-filter-company');
await patternCompany.hover();
await page.waitForTimeout(180);
const companyClear = patternCompany.locator('.el-select__clear');
const companyClearVisible = await companyClear.isVisible().catch(() => false);
const companyValueBeforeClear = (await patternCompany.innerText()).trim();
if (companyClearVisible) await companyClear.click();
await page.waitForTimeout(180);
const companyValueAfterClear = (await patternCompany.innerText()).trim();
const companyCleared = await patternCompany.evaluate(el => ({
  active: el.classList.contains('pattern-filter--active'),
  placeholder: el.querySelector('.el-select__placeholder')?.innerText.trim(),
  valueText: el.querySelector('.pattern-filter-value')?.innerText.trim() ?? '',
}));

const patternDate = page.locator('.pattern-filter-date-field');
await patternDate.hover();
await page.waitForTimeout(180);
const dateClear = patternDate.locator('.el-range__close-icon');
const dateClearVisible = await dateClear.isVisible().catch(() => false);
const dateCaretOpacity = await patternDate.locator('.pattern-filter-date-caret').evaluate(el => getComputedStyle(el).opacity);
if (dateClearVisible) await dateClear.click();
await page.waitForTimeout(180);
const dateCleared = await patternDate.evaluate(el => ({
  active: el.classList.contains('pattern-filter-date-field--active'),
  placeholder: el.querySelector('.el-range-input')?.getAttribute('placeholder'),
}));

await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = 'auto';
});
const sidebarTargets = ['overview', 'foundation', 'selection', 'forms', 'feedback', 'navigation', 'overlays', 'patterns'];
const sidebarActive = {};
for (const target of sidebarTargets) {
  await page.locator(`.site-nav a[href="#${target}"]`).click();
  await page.waitForTimeout(80);
  sidebarActive[target] = await page.locator('.site-nav a.active').getAttribute('href');
}

await page.goto('http://127.0.0.1:4174/#overlays', { waitUntil: 'networkidle' });
await page.waitForTimeout(250);
const deepLinkRestore = await page.evaluate(() => ({
  active: document.querySelector('.site-nav a.active')?.getAttribute('href'),
  scrollY,
  sectionTop: document.getElementById('overlays')?.getBoundingClientRect().top,
}));

await page.keyboard.press('Control+K');
await page.waitForTimeout(80);
const searchInput = page.locator('#site-search-input');
const globalSearchOpen = await page.locator('.site-search-dialog').isVisible();
await searchInput.fill('Ag');
await page.waitForTimeout(80);
const searchActiveInitial = await searchInput.getAttribute('aria-activedescendant');
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(40);
const searchActiveAfterDown = await searchInput.getAttribute('aria-activedescendant');
await page.keyboard.press('ArrowUp');
await page.waitForTimeout(40);
const searchActiveAfterUp = await searchInput.getAttribute('aria-activedescendant');
await searchInput.fill('LuckySelect');
await page.waitForTimeout(80);
await page.keyboard.press('Enter');
await page.waitForTimeout(120);
const searchJump = await page.evaluate(() => ({
  hash: window.location.hash,
  highlighted: document.getElementById('component-select')?.classList.contains('search-target-highlight') ?? false,
  focused: document.activeElement?.id,
  scrollY,
}));
await page.waitForTimeout(1700);
const searchHighlightCleared = await page.locator('#component-select.search-target-highlight').count() === 0;

await page.keyboard.press('Meta+K');
await page.waitForTimeout(80);
const metaSearchOpen = await page.locator('.site-search-dialog').isVisible();
await page.keyboard.press('Escape');
await page.waitForTimeout(80);
const escapeSearchClosed = await page.locator('.site-search-dialog').count() === 0;

await page.evaluate(() => {
  window.__copyMode = 'success';
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async () => {
        if (window.__copyMode === 'failure') throw new Error('clipboard denied')
      },
    },
  })
})
await page.getByRole('button', { name: '查看版本详情', exact: true }).click();
const copyVersionButton = page.locator('.site-version-copy');
await copyVersionButton.click();
await page.waitForTimeout(80);
const copySuccessAnnouncement = await page.locator('.visually-hidden[role="status"]').innerText();
await page.evaluate(() => { window.__copyMode = 'failure' })
await copyVersionButton.click();
await page.waitForTimeout(80);
const copyFailureAnnouncement = await page.locator('.visually-hidden[role="status"]').innerText();

const checks = {
  popperCount,
  popperClass,
  hasLuckyScope: popperClass?.split(/\s+/).includes('lucky-theme') ?? false,
  optionCount,
  optionTexts,
  optionVisible,
  selectedText,
  selectsStayIndependent,
  primaryBefore,
  primaryAfter,
  secondaryBefore,
  secondaryAfter,
  statusSwitch,
  multiTagRemoval: {
    before: multiBeforeClose,
    after: multiAfterClose,
  },
  companyClearVisible,
  companyValueBeforeClear,
  companyValueAfterClear,
  companyCleared,
  dateClearVisible,
  dateCaretOpacity,
  dateCleared,
  sidebarActive,
  deepLinkRestore,
  search: {
    globalSearchOpen,
    searchActiveInitial,
    searchActiveAfterDown,
    searchActiveAfterUp,
    searchJump,
    searchHighlightCleared,
    metaSearchOpen,
    escapeSearchClosed,
  },
  copyFeedback: {
    success: copySuccessAnnouncement,
    failure: copyFailureAnnouncement,
  },
  consoleErrors: errors,
};
console.log(JSON.stringify(checks, null, 2));
await browser.close();

const failures = [];
if (popperCount !== 1) failures.push('Expected exactly one visible Select popper');
if (!checks.hasLuckyScope) failures.push('Select popper must inherit .lucky-theme');
if (!optionVisible || optionCount === 0) failures.push('Select options must be visible');
if (!selectedText) failures.push('Select must display the chosen option');
if (!selectsStayIndependent) failures.push('Independent Select examples must not share one model');
if (primaryBefore === primaryAfter) failures.push('Primary Tabs must switch');
if (secondaryBefore === secondaryAfter) failures.push('Secondary Tabs must switch');
if (statusSwitch.activeCount !== 1 || !statusSwitch.activeText.startsWith('异常')) failures.push('Status filters must switch as a single-choice group');
if (multiBeforeClose.length !== 2 || multiAfterClose.length !== 1 || multiAfterClose[0] !== '选项 A') failures.push('Multi-select Tags must retain a working quick-remove action');
if (!companyClearVisible) failures.push('Selected multi-select filters must expose a clear icon on hover');
if (companyCleared.active || companyCleared.placeholder !== '船公司' || companyCleared.valueText) failures.push('Multi-select clear action must restore the filter name only');
if (!dateClearVisible || dateCaretOpacity !== '0') failures.push('Date range hover must replace the caret with a clear icon');
if (dateCleared.active || dateCleared.placeholder !== '创建时间') failures.push('Date range clear action must restore the default filter display');
if (sidebarTargets.some(target => sidebarActive[target] !== `#${target}`)) failures.push('Every sidebar link must highlight its own section after navigation');
if (deepLinkRestore.active !== '#overlays' || deepLinkRestore.scrollY <= 0 || deepLinkRestore.sectionTop < 0 || deepLinkRestore.sectionTop > 100) failures.push('Direct hash navigation must restore the target section and sidebar state');
if (!globalSearchOpen) failures.push('Ctrl+K must open the global search dialog');
if (searchActiveInitial === searchActiveAfterDown || searchActiveAfterDown === searchActiveAfterUp) failures.push('ArrowUp / ArrowDown must move the active search result');
if (searchJump.hash !== '#component-select' || !searchJump.highlighted || searchJump.focused !== 'component-select') failures.push('Search result selection must focus, navigate to and highlight its target');
if (!searchHighlightCleared) failures.push('Search target highlight must clear after the temporary feedback period');
if (!metaSearchOpen || !escapeSearchClosed) failures.push('Meta+K must open search and Escape must close it');
if (!copySuccessAnnouncement.includes('已复制版本号')) failures.push('Copy success must be announced through the live region');
if (copyFailureAnnouncement !== '复制失败，请手动选择内容') failures.push('Copy failure must be announced through the live region');
if (errors.length) failures.push('Console must not report errors');
if (failures.length) {
  console.error('FAILED:', failures.join('; '));
  process.exitCode = 1;
}
