/* build-diag.js — 真机诊断版: 在 standalone 基础上加「错误上屏」——黑屏也能看见崩在哪
   策略: ①最早注入 window.onerror + unhandledrejection 收集, 把错误渲染成页面顶部红条
        ②canvas 初始化失败单独报(2d context / DPR / resize)
        ③渲染循环若 3 秒内 0 帧, 上屏「渲染未启动」
   输出: box-diag.html */
const fs = require('fs');
const path = require('path');
const root = __dirname + '/..';
let html = fs.readFileSync(path.join(root, 'box-standalone.html'), 'utf8');
const probe = `<script>
/* ══ 真机诊断层(最早注入·build-diag) ══ */
(function () {
  var box = document.createElement('div');
  box.id = '__diagBox';
  box.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;font:12px/1.5 monospace;color:#fff;background:rgba(180,30,30,.94);padding:8px 10px;white-space:pre-wrap;word-break:break-all;display:none;max-height:45%;overflow:auto';
  function show(t) { try { box.textContent = t; box.style.display = 'block'; } catch (e) {} }
  function fmt(tag, a, b, c) {
    var s = '[' + tag + '] ' + (a || '');
    if (b) s += '\\n  at ' + b + ':' + (c || 0);
    return s;
  }
  window.addEventListener('error', function (e) {
    show(fmt('ERROR', e.message, e.filename, e.lineno) + (e.error && e.error.stack ? '\\n' + String(e.error.stack).slice(0, 600) : ''));
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    show('[REJECT] ' + (e.reason && (e.reason.message || e.reason) || 'unknown'));
  });
  document.addEventListener('DOMContentLoaded', function () {
    document.body.appendChild(box);
    try {
      var cv = document.getElementById('cv');
      if (!cv) return show('[FATAL] #cv 不存在');
      var g = cv.getContext && cv.getContext('2d');
      if (!g) return show('[FATAL] canvas 2d context 不可用');
      /* 帧心跳: 3s 无帧上屏 */
      var beats = 0;
      var oldFill = g.fillRect;
      var hooked = false;
      try { g.fillRect = function () { beats++; return oldFill.apply(this, arguments); }; hooked = true; } catch (e) {}
      setTimeout(function () { if (beats === 0) show('[WARN] 3s 内 0 帧绘制(hook=' + hooked + ')——渲染循环未启动'); }, 3000);
    } catch (e) { show('[FATAL] ' + e.message); }
    /* UA 上屏小字(帮助确认内核) */
    try { console.log('[diag] UA=' + navigator.userAgent); } catch (e) {}
  });
})();
</script>
`;
/* 注入到 <head> 尾部(比一切业务脚本早) */
html = html.replace('</head>', probe + '</head>');
html = html.replace('<title>六面体 · 真机单文件版</title>', '<title>六面体 · 真机诊断版</title>');
const out = path.join(root, 'box-diag.html');
fs.writeFileSync(out, html);
console.log('输出:', out, (fs.statSync(out).size / 1024).toFixed(0) + 'KB');
