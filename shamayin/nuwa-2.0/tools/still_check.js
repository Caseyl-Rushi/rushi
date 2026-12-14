// 静帧出图检查：宿主的 ?still&face=2（给截图/总览用的静帧模式）里，物候架必须画出轮来，不能是空轮
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const T0 = Date.now(), D = 864e5;
  const cards = [1, 2, 3, 4, 5, 6].map(i => ({ id: i, kind: 'postcard', to: 'me', from: 'rushi', msg: '信 ' + i + '：巷口的灯亮了。', signed: true, ts: T0 - i * D, sentAt: T0 - i * D, status: 'received' }));
  await ctx.addInitScript(d => { localStorage.setItem('rushi.card.v1', JSON.stringify({ v: 1, seq: 9, cards: d })); ['rushi.rack.v1', 'rushi.rack.seen.v1', 'rushi.lamp.mail.v1'].forEach(k => localStorage.removeItem(k)); }, cards);
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://localhost:8001/box.html?still&face=2&spin=0&idb=0&cb=' + Date.now());
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const f = window.FaceRack, d = window.__rackDebug; if (!f || !d) return { err: 'no face' };
    const pk = f.__pk || 1, cv = f.paperCanvas, g = f.__g, W = Math.floor(cv.width / 8), H = Math.floor(cv.height / 8);
    const px = g.getImageData(0, 0, cv.width, cv.height).data; let ink = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * 8 * cv.width + x * 8) * 4; if (px[i] < 120 && px[i + 1] < 120) ink++; }   /* 抽样数墨点（字与印） */
    return { mode: mode, view: viewFace, n: d.state().n, canvas: [cv.width, cv.height, pk], ink: ink, grid: d.gridBad() };
  });
  console.log(JSON.stringify(r) + (errs.length ? ' PAGEERR ' + JSON.stringify(errs.slice(0, 3)) : ''));
  await page.screenshot({ path: 'A:/如是AI/shamayin/nuwa-2.0/docs/设计决策/样张/rack-face-still.png' });
  await browser.close();
})();
