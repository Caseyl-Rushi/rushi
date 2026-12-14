// 跑一个探针页面并逐项打印（迭代用；页面与 regress.py 是同一套）
// 用法：node tools/run_probe.js "probe/xxx.html?w=390&h=844" [dpr=1] [窗宽=420] [窗高=820]
const { chromium } = require('playwright');
(async () => {
  const name = process.argv[2], dpr = +(process.argv[3] || 1), w = +(process.argv[4] || 420), h = +(process.argv[5] || 820);
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.goto('http://localhost:8001/' + name + (name.indexOf('?') >= 0 ? '&' : '?') + 'cb=' + Date.now());
  await page.waitForSelector('#PROBE_RESULT', { timeout: 480000 }).catch(() => console.log('TIMEOUT 等不到结果'));
  const t = await page.evaluate(() => { const a = document.getElementById('PROBE_RESULT'), b = document.getElementById('out'); return (a ? a.textContent : '') + '||' + (b ? b.textContent : ''); });
  const body = t.split('||')[0] || t.split('||')[1];
  const i = body.indexOf('{');
  let R = null;
  try { R = JSON.parse(body.slice(i)); } catch (e) {}
  if (!R) { console.log('RAW ' + t.slice(0, 600)); await browser.close(); return; }
  console.log('VERDICT ' + R.verdict + '   ' + R.MODE + '   failed: ' + JSON.stringify(R.failed || []));
  Object.keys(R.ok || {}).forEach(k => console.log((R.ok[k] ? 'PASS ' : 'FAIL ') + k + '   ' + (R[k + '_i'] !== undefined ? JSON.stringify(R[k + '_i']) : '')));
  if (R.fatal) console.log('FATAL ' + R.fatal);
  if (R.c0) console.log('摁住前: 活动指针 ' + JSON.stringify(R.c0.activeId) + ' 掉出=' + R.c0.pulled + ' k=' + R.c0.pulledK + ' 打开=' + R.c0.opened + ' 取消=' + R.c0.cancels + '/' + R.c0.lastCancel + ' ｜ 摁住后 200ms: 打开计数 ' + R.c1.opens + ' 取消=' + R.c1.cancels + '/' + R.c1.lastCancel + ' ｜ 最后: 打开计数 ' + (R.c2 ? R.c2.opens : '?') + ' 取消=' + (R.c2 ? R.c2.cancels : '?') + '/' + (R.c2 ? R.c2.lastCancel : ''));
  if (R.loopErr) console.log('LOOPERR ' + R.loopErr);
  if ((R.caught || []).length) console.log('CAUGHT ' + JSON.stringify(R.caught));
  console.log('px: main ' + JSON.stringify(R.pxMain) + ' above ' + JSON.stringify(R.pxAbove) + ' below ' + JSON.stringify(R.pxBelow) + ' went ' + R.went + ' viewAfterOpen ' + R.viewAfterOpen);
  await browser.close();
})();
