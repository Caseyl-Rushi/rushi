// 手机锁 A/B（12-16 锚点规则并入）：同一份数据、同一时刻，旧版（git HEAD 的 faces-rack.js）与工作区新版各画一张，逐像素比。
// 只比小六面体领地线以上的部分（那一块是宿主自己在呼吸的灯，两次截图时刻不同）。
// 另出三种屏的样张（新版权）：docs/设计决策/样张/rack-v16-{phone,fold,pc}.png
// 用法：node tools/ab_rack_phone.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');                        /* 项目根＝本目录的上一级（不手敲中文路径：敲错一个看不见的字符就找不到） */
const REPO = path.resolve(ROOT, '..', '..');                       /* git 仓库根 */
const BASE = 'http://localhost:8001/';
const OLD_JS = path.join(ROOT, 'web', 'probe', 'old-rack-1216.js'), OLD_HTML = path.join(ROOT, 'web', 'probe', 'box-old-1216.html');
(function makeOld() {   /* 旧版＝提交里的原文件（字节原样，不经 PowerShell 转码）；旧页＝box.html 加 <base> 指回 web/、脚本换成旧版 */
  const js = cp.execFileSync('git', ['-C', REPO, 'show', 'HEAD:shamayin/nuwa-2.0/web/js/faces-rack.js']);
  fs.writeFileSync(OLD_JS, js);
  let html = fs.readFileSync(path.join(ROOT, 'web', 'box.html'), 'utf8');
  if (!html.includes('<base href="../">')) html = html.replace(/<head(\s[^>]*)?>/i, m => m + '\r\n<base href="../">   <!-- 12-16 手机锁 A/B 对照页：资源都指回上一级 -->');
  if (!html.includes('old-rack-1216.js')) html = html.replace('<script src="js/faces-rack.js"></script>', '<script src="probe/old-rack-1216.js"></script>');   /* 有 <base>：路径从站点根算 */
  fs.writeFileSync(OLD_HTML, html);
  console.log('对照页就绪：旧版 js ' + js.length + ' 字节 · 旧页换脚本=' + html.includes('old-rack-1216.js') + ' base=' + html.includes('<base href="../">'));
})();
const T0 = Date.now(), D = 864e5;
const CARDS = [1, 2, 3, 4, 5, 6].map(i => ({ id: i, kind: 'postcard', to: 'me', from: 'rushi', msg: '信 ' + i + '：巷口的灯亮了，我就知道你回来了。路上慢慢走，灯会一直亮着。', signed: true, ts: T0 - i * D * 9, sentAt: T0 - i * D * 9, status: 'received' }))
  .concat([7, 8].map(i => ({ id: i, kind: 'postcard', to: 'rushi', from: 'me', msg: '回信 ' + i + '：收到了。今天风小，纸压得住。', signed: true, ts: T0 - i * D, sentAt: T0 - i * D, status: 'sent' })));
async function shot(browser, pagePath, w, h, dpr) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 900, hasTouch: w < 900 });
  await ctx.addInitScript(d => { localStorage.setItem('rushi.card.v1', JSON.stringify({ v: 1, seq: 2000, cards: d })); ['rushi.rack.v1', 'rushi.rack.seen.v1', 'rushi.lamp.mail.v1'].forEach(k => localStorage.removeItem(k)); }, CARDS);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + pagePath + '?spin=0&idb=0&cb=' + Date.now());
  await page.waitForTimeout(2500);
  await page.evaluate(() => { armHold(); fireHold(); unfoldFace = 2; });
  await page.waitForTimeout(4500);
  const r = await page.evaluate(() => { const cv = document.getElementById('cv'); return { png: cv.toDataURL('image/png'), st: window.__rackDebug.state(), errs: (window.__errs || []).slice(0, 3) }; });
  const pngFile = await page.screenshot({ type: 'png' });
  await ctx.close(); return Object.assign(r, { errs: errs.concat(r.errs), shot: pngFile });
}
async function diff(browser, a, b, cutCss, dpr) {
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  const r = await page.evaluate(async ([A, B, cut]) => {
    const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = src; }); const ia = await load(A), ib = await load(B);
    const g = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
    const da = g(ia), db = g(ib), W = Math.min(ia.width, ib.width), H = Math.min(ia.height, ib.height, Math.floor(cut));
    let n = 0, n16 = 0, n48 = 0, maxd = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * ia.width + x) * 4, j = (y * ib.width + x) * 4, d = Math.max(Math.abs(da[i] - db[j]), Math.abs(da[i + 1] - db[j + 1]), Math.abs(da[i + 2] - db[j + 2])); n++; if (d > maxd) maxd = d;
      if (d > 16) { n16++; if (d > 48) n48++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    return { w: W, h: H, n, n16, n48, pct: +(n16 / n * 100).toFixed(4), maxd, bbox: n16 ? [x0, y0, x1, y1] : null };
  }, [a.png, b.png, (cutCss - 8) * dpr]);
  await ctx.close(); return r;
}
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  let allOk = true;
  for (const [name, w, h, dpr] of [['手机 390×844', 390, 844, 2], ['安卓 360×800', 360, 800, 3], ['手机 420×907', 420, 907, 3]]) {
    const o = await shot(browser, 'probe/box-old-1216.html', w, h, dpr), nw = await shot(browser, 'box.html', w, h, dpr);
    const d = await diff(browser, o, nw, nw.st.dialTop, dpr);
    const lam = nw.st.map.lam, exact = Math.abs(lam - 1) < 1e-6;          /* λ＝1（设计比例及更窄的手机）必须 0 差异；略宽的手机（如 420×907）旧版左边留缝、新版铺满，允许不到 1 个 CSS 像素的横移 */
    const ok = exact ? d.n16 === 0 : (lam <= 1.01 && d.pct <= 1.5); allOk = allOk && ok;
    console.log((ok ? 'OK   ' : 'BAD  ') + name + ' @dpr' + dpr + '｜' + (exact ? 'λ＝1·要求 0 差异' : 'λ＝' + lam + '·略宽于设计比例·允许 <1px 横移') + '｜旧 map ' + JSON.stringify(o.st.map) + '｜新 ' + JSON.stringify({ s: nw.st.map.s, x0: nw.st.map.x0, wd: nw.st.map.wd, lam: nw.st.map.lam, N: nw.st.map.N, kH: nw.st.map.kH, lift: nw.st.map.lift }) + '｜比了 ' + d.w + '×' + d.h + '：色差>16 的 ' + d.n16 + ' 像素（' + d.pct + '%）· >48 的 ' + d.n48 + ' · 最大 ' + d.maxd + ' · 范围 ' + JSON.stringify(d.bbox) + (nw.errs.length ? '｜报错 ' + JSON.stringify(nw.errs) : ''));
  }
  const dir = path.join(ROOT, 'docs', '设计决策', '样张'); fs.mkdirSync(dir, { recursive: true });
  for (const [key, w, h, dpr] of [['phone', 390, 844, 3], ['fold', 720, 808, 2], ['pc', 1920, 1048, 1]]) {
    const nw = await shot(browser, 'box.html', w, h, dpr);
    const f = path.join(dir, 'rack-v16-' + key + '.png'); fs.writeFileSync(f, nw.shot);
    console.log('样张 ' + key + ' ' + w + '×' + h + '@' + dpr + ' → rack-v16-' + key + '.png｜map ' + JSON.stringify({ wd: nw.st.map.wd, lam: nw.st.map.lam, N: nw.st.map.N, kH: nw.st.map.kH, lift: nw.st.map.lift, anchor: nw.st.map.anchor, entry: nw.st.map.entry }) + (nw.errs.length ? '｜报错 ' + JSON.stringify(nw.errs) : ''));
  }
  await browser.close();
  /* 对照页是本工具的临时产物（每次从提交里现取）：用完收走，免得发布脚本把一份旧版脚本带上线 */
  [OLD_JS, OLD_HTML].forEach(p => { try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (e) { console.log('临时对照页没收回：' + p + ' ' + e.message); } });
  console.log(allOk ? 'A/B ALL OK' : 'A/B FAILED'); process.exit(allOk ? 0 : 1);
})();
