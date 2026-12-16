// 量「铺满」：在几种屏幕比例下进物候架，读出页面矩形、转轮画面矩形，并在成图上扫描颜色分段（找出有没有边带、接缝）
// 用法：node tools/scan_fit.js
const { chromium } = require('playwright');
const T0 = Date.now(), D = 864e5;
const CARDS = [1, 2, 3, 4, 5, 6].map(i => ({ id: i, kind: 'postcard', to: 'me', from: 'rushi', msg: '信 ' + i + '：巷口的灯亮了，我就知道你回来了。', signed: true, ts: T0 - i * D, sentAt: T0 - i * D, status: 'received' }));
const CASES = [
  ['手机实机 420×907', 420, 907, 3], ['手机 393×873', 393, 873, 3], ['安卓 360×800', 360, 800, 3], ['安卓长屏 360×780', 360, 780, 3],
  ['折叠屏实机比例 512×574', 512, 574, 2.5], ['折叠屏展开 883×736', 883, 736, 2.5],
  ['电脑实机页面 1920×1048', 1920, 1048, 1], ['电脑 1180×840', 1180, 840, 1]
];
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const [name, w, h, dpr] of CASES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 900, hasTouch: w < 900 });
    await ctx.addInitScript(d => { localStorage.setItem('rushi.card.v1', JSON.stringify({ v: 1, seq: 9, cards: d })); ['rushi.rack.v1', 'rushi.rack.seen.v1', 'rushi.lamp.mail.v1'].forEach(k => localStorage.removeItem(k)); }, CARDS);
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:8001/box.html?spin=0&idb=0&cb=' + Date.now());
    await page.waitForTimeout(2500);
    await page.evaluate(() => { armHold(); fireHold(); unfoldFace = 2; });
    await page.waitForTimeout(4000);
    const r = await page.evaluate(() => {
      const R = pageRect(), hs = window.__hostSize(), st = window.__rackDebug.state(), cv = document.getElementById('cv'), g = cv.getContext('2d');
      const k = cv.width / innerWidth;                       // 设备像素 / CSS 像素
      // 沿几条扫描线找颜色分段：把相邻像素色差很小的合成一段，输出每段的起止（CSS px）与颜色
      function runs(x0, y0, x1, y1, n) {
        const out = []; let prev = null, start = 0;
        for (let i = 0; i < n; i++) {
          const x = Math.round((x0 + (x1 - x0) * i / (n - 1)) * k), y = Math.round((y0 + (y1 - y0) * i / (n - 1)) * k);
          const d = g.getImageData(Math.min(cv.width - 1, Math.max(0, x)), Math.min(cv.height - 1, Math.max(0, y)), 1, 1).data;
          const c = [d[0], d[1], d[2]];
          if (prev && Math.abs(c[0] - prev[0]) + Math.abs(c[1] - prev[1]) + Math.abs(c[2] - prev[2]) <= 3) continue;   // 同色续段
          if (prev) out.push([start, i, prev]); prev = c; start = i;
        }
        out.push([start, n - 1, prev]);
        return out.filter(s => s[1] - s[0] >= 2).map(s => [Math.round(s[0]), Math.round(s[1]), s[2].join(',')]);   // 起止按 CSS px
      }
      const H = innerHeight, Wd = innerWidth;
      // 只取「没有卡片、没有辐条」的干净行：y=30%（左上空白带）与 y=12%
      return { inner: [Wd, H], page: R, host: { W: hs.W, H: hs.H, CVW: hs.CVW, CVH: hs.CVH }, map: st.map, n: st.n[0], dialTop: st.dialTop,
        row30: runs(0, Math.round(H * .30), Wd - 1, Math.round(H * .30), 240), row12: runs(0, Math.round(H * .12), Wd - 1, Math.round(H * .12), 240) };
    });
    const W = r.inner[0], H = r.inner[1], P = r.page, pc = x => (x / W * 100).toFixed(1) + '%';
    console.log('=== ' + name + '（宽/高 ' + (W / H).toFixed(3) + '）');
    console.log('  页面矩形: x ' + P.x + '…' + (P.x + P.w) + '（左空 ' + pc(P.x) + '·右空 ' + pc(W - P.x - P.w) + '）  y ' + P.y + '…' + (P.y + P.h) + '（上空 ' + (P.y / H * 100).toFixed(1) + '%·下空 ' + ((H - P.y - P.h) / H * 100).toFixed(1) + '%）');
    const m = r.map, s = m.s, dwCss = 390 * s * (W / 1024), dhCss = 844 * s * (H / (r.host.CVH / 1) ) ;
    const paperW = 1024, paperH = m.php;                     // 纸 px
    const leftCss = m.x0 / paperW * W, rightCss = W - (m.x0 + 390 * s) / paperW * W;
    console.log('  转轮画面: 宽 ' + (390 * s / paperW * 100).toFixed(1) + '% 屏宽 · 左边空 ' + leftCss.toFixed(1) + 'px（' + (leftCss / W * 100).toFixed(1) + '%）· 右边空 ' + rightCss.toFixed(1) + 'px（' + (rightCss / W * 100).toFixed(1) + '%）· 上下各空 ' + (m.y0 / paperH * H).toFixed(1) + 'px · 整幅上移 lift=' + m.lift);
    console.log('  30% 高那条线上（CSS px·颜色 rgb）: ' + r.row30.map(x => '[' + x[0] + '–' + x[1] + ' ' + x[2] + ']').join(' '));
    if (errs.length) console.log('  PAGEERR ' + JSON.stringify(errs.slice(0, 2)));
    await ctx.close();
  }
  await browser.close();
})();
