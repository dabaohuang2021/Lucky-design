import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1346, height: 1000 }, deviceScaleFactor: 1 });
await p.goto('http://127.0.0.1:4174/#patterns', { waitUntil: 'networkidle' });
await p.waitForTimeout(500);
const m = await p.evaluate(() => {
  const wrap = document.querySelector('.demo-list .el-scrollbar__wrap');
  const table = document.querySelector('.demo-list .el-table');
  const ths = [...document.querySelectorAll('.demo-list .el-table__header th')].map(t => Math.round(t.getBoundingClientRect().width));
  const group = document.querySelector('.lucky-filter-group');
  const items = [...group.querySelectorAll('.el-radio-button')].map(e => e.textContent.trim());
  const primary = document.querySelector('.lucky-tabs--primary .el-tabs__item.is-active');
  const secondary = document.querySelector('.lucky-tabs--secondary .el-tabs__item.is-active');
  return {
    tableWidth: table ? Math.round(table.getBoundingClientRect().width) : null,
    wrapClient: wrap ? wrap.clientWidth : null,
    wrapScroll: wrap ? wrap.scrollWidth : null,
    needsScroll: wrap ? wrap.scrollWidth > wrap.clientWidth : null,
    columns: ths, columnCount: ths.length,
    statusItems: items,
    primaryColor: primary ? getComputedStyle(primary).color : null,
    secondaryColor: secondary ? getComputedStyle(secondary).color : null,
  };
});
console.log(JSON.stringify(m, null, 2));
await b.close();
