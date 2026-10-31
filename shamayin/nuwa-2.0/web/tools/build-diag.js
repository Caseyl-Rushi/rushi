/* build-diag.js — 真机诊断版 v2: 错误上屏 + 常驻状态条(消除「没问题时不显示」盲区)
   v2 设计(Casey 22:54 反馈「是不是没问题就不显示」=盲区):
   ①最早注入 error/unhandledrejection → 红条(同 v1)
   ②DOMContentLoaded 后常驻深色状态条, 每秒刷新: rAF 心跳/星表/星绘制/mode/errs —— 打开必可见
   ③rAF 心跳 3s==0 → 状态条变红「渲染未启动」
   ④诊断条带「关闭」不可用(保持最简), 点击三下可隐藏(防挡画面)
   输出: box-diag.html */
const fs = require('fs');
const path = require('path');
const root = __dirname + '/..';
let html = fs.readFileSync(path.join(root, 'box-standalone.html'), 'utf8');
const probe = `<script>
/* ══ 真机诊断层 v2(最早注入·build-diag) ══ */
(function () {
  try { window.__DIAG_PROBE_RAN = 1; window.__DIAG_PROBE_T = Date.now(); } catch (e) {}
  var box, bar, t0 = Date.now(), beats = 0, taps = 0, hidden = false;
  function mk(tag, css) { var d = document.createElement(tag); d.style.cssText = css; return d; }
  function boot() {
    try { window.__DIAG_BOOT_CALLED = 1; } catch (e) {}
    if (hidden) return;
    box = mk('div', 'position:fixed;left:0;right:0;top:0;z-index:99999;font:12px/1.5 monospace;color:#fff;background:rgba(20,22,26,.92);padding:8px 10px;white-space:pre-wrap;word-break:break-all;max-height:60%;overflow:auto;border-bottom:2px solid rgba(255,255,255,.15)');
    bar = mk('div', '');
    box.id = '__diagBox';   /* v2 补: 曾漏 id 致检测与手动隐藏都失效 */
    box.appendChild(bar);
    document.body.appendChild(box);
    try { window.__DIAG_BOX_MOUNTED = 1; } catch (e) {}
    box.addEventListener('click', function () { if (++taps >= 3) box.style.display = 'none'; });
    try {
      var cv = document.getElementById('cv');
      if (!cv) return fatal('#cv 不存在');
      var g = cv.getContext && cv.getContext('2d');
      if (!g) return fatal('canvas 2d context 不可用');
    } catch (e) { fatal(e.message); }
    (function tick() { beats++; requestAnimationFrame(tick); })();
    setInterval(paint, 1000);
    paint();
  }
  function fatal(m) { show('[' + tag('FATAL') + '] ' + m); }
  function tag(k) { return k + ' ' + new Date().toTimeString().slice(0, 8); }
  function show(t) { if (!box) { try { boot(); } catch (e) {} } if (box) { box.style.background = 'rgba(180,30,30,.95)'; bar.textContent = t; } }
  function paint() {
    if (!box || hidden) return;
    var rows = ['[诊断] 已加载 ' + ((Date.now() - t0) / 1000 | 0) + 's · 点按三次可隐藏'];
    rows.push('rAF 心跳: ' + beats + ' 帧' + (beats === 0 ? '  ←←← 渲染循环未启动!' : ''));
    try {
      rows.push('星表: ' + (typeof RUSHI_SKY !== 'undefined' ? RUSHI_SKY.length + ' 颗' : (typeof RUSHI_STARS !== 'undefined' ? '原始 ' + RUSHI_STARS.length : '未加载!!')));
    } catch (e) { rows.push('星表读取失败: ' + e.message); }
    try { rows.push('sA 星光: ' + (typeof tdStarA === 'function' ? (+tdStarA()).toFixed(2) : '函数缺失')); } catch (e) { rows.push('sA 异常: ' + e.message); }
    try { rows.push('[wx] ' + (window.__RS_WX ?
        (window.__RS_WX.manual ? '手动 ' + WX.name : '真源 ' + WX.name + (window.__RS_WX.last ? '(码' + (window.__RS_WX.last.code != null ? window.__RS_WX.last.code : '?') + ') ' + window.__RS_WX.last.temp + '°C' : ' (未拉到·回落本地)'))
      : '真源模块未载') +
      ' · star=' + (WX.cur && WX.cur.star != null ? WX.cur.star.toFixed(2) : '?') +
      ' · rise/set=' + (typeof SUNRISE_H !== 'undefined' ? SUNRISE_H.toFixed(1) + '/' + SUNSET_H.toFixed(1) : '?'));
    } catch (e) { rows.push('[wx] 读取异常: ' + e.message); }
    try { rows.push('星绘制/帧: ' + (window.__skyDrawn || 0) + ' · mode: ' + (typeof mode !== 'undefined' ? mode : '?') + ' · ambient: ' + (typeof ambient !== 'undefined' ? (+ambient).toFixed(2) : '?')); } catch (e) {}
    try { var E = window.__errs || []; rows.push('业务错误: ' + E.length + (E.length ? ' · 末条: ' + String(E[E.length - 1]).slice(0, 200) : '')); } catch (e) {}
    try { rows.push('canvas: ' + (document.getElementById('cv') ? document.getElementById('cv').width + 'x' + document.getElementById('cv').height : '缺') + ' · innerW/H: ' + innerWidth + 'x' + innerHeight + ' · DPR: ' + (window.devicePixelRatio || 1)); } catch (e) {}
    rows.push('UA: ' + (navigator.userAgent || '').slice(0, 110));
    var bad = beats === 0;
    box.style.background = bad ? 'rgba(180,30,30,.95)' : 'rgba(20,22,26,.92)';
    bar.textContent = rows.join('\\n');
  }
  window.addEventListener('error', function (e) {
    show(tag('ERROR') + ' ' + (e.message || '') + '\\n  at ' + (e.filename || '').split('/').pop() + ':' + (e.lineno || 0) + (e.error && e.error.stack ? '\\n' + String(e.error.stack).slice(0, 600) : ''));
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    show(tag('REJECT') + ' ' + (e.reason && (e.reason.message || e.reason) || 'unknown'));
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
</script>
`;
/* 注入到 <head> 尾部(比一切业务脚本早) */
html = html.replace('</head>', probe + '</head>');
html = html.replace('<title>六面体 · 真机单文件版</title>', '<title>六面体 · 真机诊断版</title>');
const out = path.join(root, 'box-diag.html');
fs.writeFileSync(out, html);
console.log('输出:', out, (fs.statSync(out).size / 1024).toFixed(0) + 'KB');
