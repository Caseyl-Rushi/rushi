// 演示开关检查：?rackMix=1（每三张一张横卡）与 ?rackLand=1（全横卡）在正式页面里的实际形状分布；不带开关应全是竖卡
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const q of ['', '?rackMix=1', '?rackLand=1']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const T0 = Date.now(), D = 864e5;
    const cards = [1, 2, 3, 4, 5, 6, 7].map(i => ({ id: i, kind: 'postcard', to: 'me', from: 'rushi', msg: '信 ' + i, signed: true, ts: T0 - i * D, sentAt: T0 - i * D, status: 'received' }));
    await ctx.addInitScript(d => { localStorage.setItem('rushi.card.v1', JSON.stringify({ v: 1, seq: 9, cards: d })); ['rushi.rack.v1', 'rushi.rack.seen.v1', 'rushi.lamp.mail.v1'].forEach(k => localStorage.removeItem(k)); }, cards);
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:8001/box.html' + q + (q ? '&' : '?') + 'spin=0&idb=0&cb=' + Date.now());
    await page.waitForTimeout(2500);
    await page.evaluate(() => { armHold(); fireHold(); unfoldFace = 2; });
    await page.waitForTimeout(4500);
    const r = await page.evaluate(() => { const d = window.__rackDebug, n = d.state().n[0], a = []; for (let k = 0; k < n; k++) a.push(d.shape(k) === 'landscape' ? '横' : '竖'); return { shapes: a.join(''), grid: d.gridBad() }; });
    console.log((q || '(不带开关)') + '  ' + r.shapes + '  格子 ' + JSON.stringify(r.grid) + (errs.length ? ' PAGEERR ' + JSON.stringify(errs.slice(0, 2)) : ''));
    await ctx.close();
  }
  await browser.close();
})();
