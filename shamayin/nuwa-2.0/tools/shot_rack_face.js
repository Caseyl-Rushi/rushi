// 出图：正式页面里的物候架转轮（手机 390×844 dpr2 · 电脑宽窗 1180×840 dpr1）·真实时间走完过场再截
// 用法：node tools/shot_rack_face.js
const { chromium } = require('playwright');
const path = require('path');
const DAY = 864e5, T0 = Date.now();
const MSG = ['巷口的灯亮了，我就知道你回来了。', '檐下的燕子回来了，还是去年那一窝。', '今天的雨落了一整天，巷口的灯比平时早亮了。', '风把纸吹起了一角，我替你压好了。', '我把窗台上的那盆薄荷搬进来了，它长得很好。', '不急，等你有空再回。', '灯还亮着，路还长，慢慢走。', '麦田金黄的时候，记得回来看一眼。', '你来啦。这面墙是你的写字台。'];
function seed(data) {            /* 在页面脚本之前运行：数据用参数传进去（函数会被序列化，闭包里的变量带不过去） */
  localStorage.setItem('rushi.card.v1', JSON.stringify({ v: 1, seq: 12, cards: data.cards }));
  data.kill.forEach(k => localStorage.removeItem(k));
}
const CARDS = (() => {
  const cards = [];
  for (let i = 1; i <= 9; i++) cards.push({ id: i, kind: 'postcard', to: 'me', from: 'rushi', msg: MSG[i - 1], signed: true, ts: T0 - i * 14 * DAY, sentAt: T0 - i * 14 * DAY, status: 'received', shape: (i % 3 === 0 ? 'landscape' : 'portrait') });   /* 每三张里有一张横卡 */
  for (let i = 10; i <= 12; i++) cards.push({ id: i, kind: 'postcard', to: 'rushi', from: 'me', msg: '寄出的第 ' + i + ' 张', signed: true, ts: T0 - i * 3 * DAY, sentAt: T0 - i * 3 * DAY, status: 'sent' });
  return cards;
})();
const DATA = { cards: CARDS, kill: ['rushi.rack.v1', 'rushi.rack.seen.v1', 'rushi.lamp.mail.v1', 'rushi.card.folded'] };
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const out = path.resolve('docs/设计决策/样张');
  for (const [nm, w, h, dpr] of [['phone', 390, 844, 2], ['pc', 1180, 840, 1]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await ctx.addInitScript(seed, DATA);
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:8001/box.html?spin=0&idb=0&cb=' + Date.now());
    await page.waitForTimeout(2500);
    await page.evaluate(() => { try { armHold(); fireHold(); unfoldFace = 2; } catch (e) { return String(e); } });
    await page.waitForTimeout(4500);
    const st = await page.evaluate(() => { try { const s = window.__rackDebug.state(); return { mode: mode, view: viewFace, n: s.n, front: s.front, grid: window.__rackDebug.gridBad(), errs: (window.__errs || []).length }; } catch (e) { return 'ERR ' + e; } });
    await page.screenshot({ path: path.join(out, 'rack-face-' + nm + '.png') });
    const land = await page.evaluate(() => { const d = window.__rackDebug; for (let k = 0; k < d.state().n[0]; k++) { d.setRot(-50 + k * 12.413793103448283); if (d.state().mainShape === 'landscape') break; } return new Promise(r => setTimeout(() => { const s = d.state(); r({ main: s.main, mainShape: s.mainShape, size: d.cardSize(s.main), grid: d.gridBad() }); }, 600)); });   /* 转到一张横卡在主卡位 */
    await page.screenshot({ path: path.join(out, 'rack-face-land-' + nm + '.png') });
    console.log(nm + ' 横卡在主卡位: ' + JSON.stringify(land));
    console.log(nm + ' ' + JSON.stringify(st) + ' pageerrs ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  await browser.close();
})();
