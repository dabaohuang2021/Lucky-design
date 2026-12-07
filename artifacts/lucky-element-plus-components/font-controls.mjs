import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1346, height: 1100 } });
await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
const result = await page.evaluate(() => {
  const sample = (sel) => {
    const el = document.querySelector(sel); if (!el) return null;
    const c = getComputedStyle(el);
    return { sel, family: c.fontFamily, weight: c.fontWeight, size: c.fontSize, lineHeight: c.lineHeight, color:c.color };
  };
  const sels = [
    '.el-button', '.el-button span', '.el-input__inner', '.el-input__wrapper', '.el-select__wrapper', '.el-select__placeholder',
    '.el-checkbox__label', '.el-radio__label', '.el-switch__label', '.el-tabs__item', '.el-form-item__label', '.el-form-item__error',
    '.el-pagination', '.el-pager li', '.el-select-dropdown__item'
  ];
  return sels.map(sample).filter(Boolean);
});
console.log(JSON.stringify(result, null, 2));
await page.getByRole('button', { name: '打开配置弹窗' }).click();
await page.waitForTimeout(250);
const dialog = await page.evaluate(() => {
  const el=document.querySelector('.el-dialog:visible, .el-dialog'); if(!el) return null;
  const c=getComputedStyle(el); return {family:c.fontFamily,size:c.fontSize,lineHeight:c.lineHeight};
});
console.log('dialog', JSON.stringify(dialog));
await browser.close();
