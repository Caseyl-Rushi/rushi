// 性能：正式物候架每帧画多久（手机 390×844 · dpr2）——十张卡 / 一百二十张卡（挂位均分·可见弧上卡很密）
// 用法：node tools/perf_rack_face.js
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const total of [10, 120, 1000]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const T0 = Date.now(), D = 864e5;
    await ctx.addInitScript(d => {
      const cards = [], DAY = 864e5;
      for (let i = 1; i <= d.total; i++) cards.push({ id: i, kind: 'postcard', to: 'me', from: 'rushi', msg: '第 ' + i + ' 封：巷口的灯亮了，我就知道你回来了。檐下的燕子回来了。', signed: true, ts: d.T0 - i * DAY, sentAt: d.T0 - i * DAY, status: 'received' });
      localStorage.setItem('rushi.card.v1', JSON.stringify({ v: 1, seq: d.total, cards: cards }));
      ['rushi.rack.v1', 'rushi.rack.seen.v1', 'rushi.lamp.mail.v1'].forEach(k => localStorage.removeItem(k));
    }, { total, T0 });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:8001/box.html?spin=0&idb=0&cb=' + Date.now());
    await page.waitForTimeout(2500);
    await page.evaluate(() => { armHold(); fireHold(); unfoldFace = 2; });
    await page.waitForTimeout(4500);
    const r = await page.evaluate(() => {
      const f = FaceRack, d = window.__rackDebug, N = 150; let tot = 0, mx = 0, warm = 0;
      for (let i = 0; i < 20; i++) { d.setRot(-50 + i * .3); const t0 = performance.now(); f.draw(f.__g, { t: t0, pagePh: f.paper.h, pageWc: 881 }); warm += performance.now() - t0; }   // 先转一圈把小图都画出来（只算一次的成本） */
      const c0 = d.cache();
      const cold = [0, 0, 0].map(function () { d.cacheClear(); const t1 = performance.now(); f.draw(f.__g, { t: t1, pagePh: f.paper.h, pageWc: 881 }); return +(performance.now() - t1).toFixed(1); });   /* 冷首帧：小图全丢了之后的第一帧（进面首帧的真实成本） */
      for (let i = 0; i < N; i++) { d.setRot(-50 + i * .12); const t0 = performance.now(); f.draw(f.__g, { t: t0, pagePh: f.paper.h, pageWc: 881 }); const dt = performance.now() - t0; tot += dt; if (dt > mx) mx = dt; }
      return { n: d.state().n[0], step: +d.step().toFixed(2), order: d.order().length, warmAvg: +(warm / 20).toFixed(2), cold: cold, avg: +(tot / N).toFixed(3), max: +mx.toFixed(2), cache: d.cache(), cache0: c0, grid: d.gridBad() };
    });
    console.log('卡 ' + total + ' 张: ' + JSON.stringify(r) + (errs.length ? ' PAGEERR ' + JSON.stringify(errs.slice(0, 2)) : ''));
    await ctx.close();
  }
  await browser.close();
})();
