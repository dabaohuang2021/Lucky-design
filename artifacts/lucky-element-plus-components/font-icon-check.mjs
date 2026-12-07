import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1346, height: 1100 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const result = await page.evaluate(() => {
  const s = el => el ? getComputedStyle(el) : null;
  const num = el => { const c=s(el); return {text:el.textContent.trim(), family:c.fontFamily, weight:c.fontWeight, tabular:c.fontVariantNumeric}; };
  const all = [...document.querySelectorAll('.demo-page *')];
  const mono = all.filter(el => /SF Mono|Menlo|Monaco|Consolas|monospace/i.test(s(el).fontFamily) && el.children.length === 0 && el.textContent.trim()).map(el => ({tag:el.tagName, cls:el.className, text:el.textContent.trim().slice(0,30), family:s(el).fontFamily}));
  const badFont = all.filter(el => el.children.length === 0 && el.textContent.trim() && !/Helvetica Neue|Barlow/.test(s(el).fontFamily)).map(el => ({tag:el.tagName, cls:el.className, text:el.textContent.trim().slice(0,30), family:s(el).fontFamily}));
  const selectCaret = document.querySelector('.el-select__caret svg');
  const pagNext = document.querySelector('.el-pagination .btn-next svg');
  const empty = document.querySelector('.el-empty__image svg');
  const nav = document.querySelector('.site-nav a i svg');
  return {
    barlowLoaded: [...document.fonts].some(f => f.family.replace(/["']/g,'') === 'Barlow' && f.status === 'loaded'),
    fonts: [...new Set([...document.fonts].map(f => `${f.family.replace(/["']/g,'')}:${f.weight}:${f.status}`))],
    version: num(document.querySelector('.site-header__meta .type-numeric')),
    count17: num(document.querySelector('.value-list article > span')),
    control: num(document.querySelector('.control-samples b')),
    typeScale: num(document.querySelector('.type-scale-row span')),
    componentIndex: num(document.querySelector('.component-index')),
    controlRamp: num(document.querySelector('.control-ramp__label')),
    ids: num(document.querySelector('.el-table .el-button.is-link')),
    monoResidue: mono,
    badFont,
    icons: {
      select: !!selectCaret && getComputedStyle(selectCaret).strokeWidth,
      pagination: !!pagNext && getComputedStyle(pagNext).strokeWidth,
      empty: !!empty && getComputedStyle(empty).strokeWidth,
      nav: !!nav && getComputedStyle(nav).strokeWidth,
      pageSvgCount: document.querySelectorAll('.demo-page svg').length,
    },
    overflow: {scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth}
  };
});
console.log(JSON.stringify({result, errors}, null, 2));
await page.screenshot({path:'lucky-typography-icons-verified.png', fullPage:true});
await browser.close();
if (!result.barlowLoaded) process.exitCode=1;
if (result.monoResidue.length) process.exitCode=1;
if (result.badFont.length) process.exitCode=1;
if (!result.icons.select || !result.icons.pagination || !result.icons.empty || !result.icons.nav) process.exitCode=1;
if (result.overflow.scrollWidth !== result.overflow.clientWidth) process.exitCode=1;
if (errors.length) process.exitCode=1;
