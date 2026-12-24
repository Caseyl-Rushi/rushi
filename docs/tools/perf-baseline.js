/* ═══════════════════════════════════════════════════════════
   perf-baseline.js — 性能基线采样（2026-10-25）
   用途：打开 box.html，采冷启动、3s 帧率、JS 堆、输入到首帧；
        输出 JSON，供《工程度量总表》P0-3 填基线。
   用法：
     node web/tools/perf-baseline.js [width] [height]
     默认 1440×900；手机比例用 390 844。
   说明：headless 桌面 CPU 只是基线，不是真机结论；真机数据要另跑。
   ═══════════════════════════════════════════════════════════ */
const http = require('http');
const { spawn } = require('child_process');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9337;
const W = +(process.argv[2] || 1440);
const H = +(process.argv[3] || 900);
const URL = 'file:///A:/%E5%A6%82%E6%98%AFAI/shamayin/nuwa-2.0/web/box.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function getJSON(path) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej);
  });
}
(async () => {
  const proc = spawn(EDGE, ['--headless=new','--no-first-run','--run-all-compositor-stages-before-draw',`--user-data-dir=${process.env.TEMP}\\ep_perf_${Date.now()%100000}`,`--remote-debugging-port=${PORT}`,'about:blank'], { stdio: 'ignore' });
  await sleep(2200);
  try {
    const page = (await getJSON('/json/list')).find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let idc = 0; const pending = new Map();
    const send = (method, params = {}) => new Promise((res, rej) => { const id = ++idc; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
    ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id).res(m.result); pending.delete(m.id); } };
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
    const t0 = Date.now();
    await send('Page.navigate', { url: URL });
    await sleep(2600);
    await send('Runtime.evaluate', { expression: `window.__perf = null`, returnByValue: true });
    const r = await send('Runtime.evaluate', {
      expression: `(async () => {
        const nav = performance.getEntriesByType('navigation')[0] || {};
        const mem = performance.memory ? {
          used: performance.memory.usedJSHeapSize,
          total: performance.memory.totalJSHeapSize
        } : null;
        const fps = await new Promise(res => {
          let n = 0; const t0 = performance.now();
          function f(t) {
            n++;
            if (t - t0 < 3000) requestAnimationFrame(f);
            else res({ frames: n, ms: t - t0, fps: n * 1000 / (t - t0) });
          }
          requestAnimationFrame(f);
        });
        const input = await new Promise(res => {
          const cv = document.getElementById('cv');
          const t0 = performance.now();
          const ev = new MouseEvent('mousedown', { clientX: innerWidth / 2, clientY: innerHeight / 2, bubbles: true });
          cv.dispatchEvent(ev);
          requestAnimationFrame(() => {
            const dt = performance.now() - t0;
            window.dispatchEvent(new MouseEvent('mouseup', { clientX: innerWidth / 2, clientY: innerHeight / 2, bubbles: true }));
            res({ ms: dt });
          });
        });
        return {
          viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
          nav: {
            dcl: nav.domContentLoadedEventEnd || null,
            load: nav.loadEventEnd || null,
            transfer: nav.transferSize || null
          },
          fps,
          memory: mem,
          input,
          errs: (window.__errs || []).slice(0, 5)
        };
      })()`,
      awaitPromise: true,
      returnByValue: true
    });
    const out = r.result.value;
    out.wallMs = Date.now() - t0;
    out.note = 'headless 桌面基线；真机另跑；input 为 mousedown→下一帧的代理值';
    console.log(JSON.stringify(out, null, 2));
  } finally {
    try {
      const ver = await getJSON('/json/version');
      const bws = new WebSocket(ver.webSocketDebuggerUrl);
      await new Promise(res => { bws.onopen = res; bws.onerror = res; setTimeout(res, 1500); });
      bws.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
      await sleep(900);
    } catch (e) {}
    try { proc.kill('taskkill'); } catch (e) {}
    proc.kill(); process.exit(0);
  }
})().catch(e => { console.error('PERF FAIL:', e.message); process.exit(1); });
