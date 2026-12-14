// 小样出静帧：node + playwright(channel msedge)
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const html = 'A:/如是AI/shamayin/nuwa-2.0/docs/设计决策/样张/物候架-转轮-小样-v9.html';
  const outDir = 'A:/如是AI/shamayin/nuwa-2.0/docs/设计决策/样张';
  const url = 'file:///' + html;
  const jobs = [
    ['rack-v9-phone.png', 390, 844, 2, '?still'],
    ['rack-v9-phone-debug.png', 390, 844, 2, '?still&debug'],
    ['rack-v9-phone-mirror.png', 390, 844, 2, '?still&mirror=1'],
    ['rack-v9-desktop.png', 1180, 840, 1, '?still'],
  ];
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const [name, w, h, dpr, qs] of jobs) {
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const errs = [];
    pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(url + qs);
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(outDir, name) });
    console.log(name, 'errors:', JSON.stringify(errs));
    await pg.close();
  }
  await browser.close();
  console.log('done');
})();






