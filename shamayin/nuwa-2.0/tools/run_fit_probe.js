// 跑铺满探针：手机竖屏两种设定 + 把框内窗口故意做窄（看是否出现 Casey 截图上那两条边）
// 用法：node tools/run_fit_probe.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const [name, w, h, dpr] of [['手机 420×907', 420, 907, 3], ['手机 390×844', 390, 844, 3], ['窄窗 356×768', 356, 768, 3]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:8001/probe/probe-fit-1215.html?w=' + w + '&h=' + h + '&cb=' + Date.now());
    await page.waitForFunction(() => document.title === 'done', null, { timeout: 20000 }).catch(() => {});
    const txt = await page.evaluate(() => document.getElementById('out').textContent);
    console.log('=== ' + name);
    console.log(txt.length > 1500 ? txt.slice(0, 1500) + ' …' : txt);
    if (errs.length) console.log('PAGEERR ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  await browser.close();
})();
