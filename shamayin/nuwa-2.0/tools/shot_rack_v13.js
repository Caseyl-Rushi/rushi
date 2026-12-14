// 出图：手机(dpr2) + 电脑宽窗 1180×840
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const file = 'file:///' + path.resolve('docs/设计决策/样张/物候架-转轮-可拨-v13.html').replace(/\\/g, '/');
  const errs = [];
  for (const [name, w, h, dpr] of [['phone', 390, 844, 2], ['desktop', 1180, 840, 1]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage(); page.on('pageerror', e => errs.push(name + ' ' + e.message));
    await page.goto(file); await page.waitForTimeout(600);
    await page.screenshot({ path: path.resolve('docs/设计决策/样张/rack-v13-' + name + '.png') });
    await ctx.close();
  }
  console.log('done errors:', JSON.stringify(errs));
  await browser.close();
})();

