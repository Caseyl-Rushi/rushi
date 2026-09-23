/* ═══════════════════════════════════════════════════════════
   test-harness.js — 可见性断言工具(v0.14 收口 2026-09-21)
   学费 40 整改: headless+vtb 不驱动"类切换触发的 transition"——
   凡可见性断言, 一律内联驱动或两帧对比。本模块提供三种断言:

   1. frame2(urlA, urlB): 同锚两帧(前/后态), 返回截图路径对——外部像素对比
   2. inline 约定: 所有动画终态元素挂 .tst-final 类 + 本模块兜底强制内联
      (页面加载即把 [data-inline-final] 的目标值直接写内联——绕过 transition)
   3. 报告: window.__tst = { checks: [], ok(name, val) } —— DOM 内断言落账,
      截图前用 #report 锚导出为 JSON 染色

   用法(自检锚侧):
     RSTest.settle('.horizon', 'transform', 'scaleX(1)')   // 内联强制终态
   约定(元素侧):
     <div class="fade" data-final-opacity="1" ...>          // 收口兜底
   ═══════════════════════════════════════════════════════════ */
(function () {
  window.RSTest = {
    /* 内联强制终态: 先清 transition 再赋终值(vtb 下带 transition 的赋值同样不落地——学费40补) */
    settle: function (sel, prop, val) {
      var els = document.querySelectorAll(sel);
      for (var i = 0; i < els.length; i++) {
        els[i].style.setProperty('transition', 'none');
        els[i].style.setProperty(prop, val);
      }
      return els.length;
    },
    /* data-final-* 兜底: 页面加载即扫描, 把 data-final-<prop> 写成内联终态 */
    settleAll: function () {
      var els = document.querySelectorAll('[data-final-opacity],[data-final-transform]');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.dataset.finalOpacity !== undefined) el.style.setProperty('opacity', el.dataset.finalOpacity);
        if (el.dataset.finalTransform !== undefined) el.style.setProperty('transform', el.dataset.finalTransform);
      }
      return els.length;
    },
    /* 两帧对比的锚约定: #before/<hash> 与 #after/<hash> —— harness 只管登记 */
    frames: function (hash) {
      return [hash.replace(/^#/, '#before/'), hash.replace(/^#/, '#after/')];
    },
    /* DOM 内断言账本(染色到 #dbg, 供像素判读) */
    report: function (name, val, pass) {
      window.__tst = window.__tst || { checks: [] };
      window.__tst.checks.push({ name: name, val: val, pass: !!pass });
      var dbg = document.getElementById('dbg');
      if (dbg) {
        dbg.textContent = (pass ? 'T1 ' : 'T0 ') + name + '=' + val;
        dbg.style.opacity = 1;      // 测试时强制亮出(覆盖 showDbg 的隐藏)
      }
    }
  };

  /* ── 单变量关断开关(9-23 性能排障): hash 带 off=veil,tex,svg,chan,grad 时给 html 加类 ──
     用法: index.html#room&off=veil  —— 一次只关一个, 看哪个开关让色块消失/减轻。
     (学费53: 性能修复必须单变量+快验证; 此开关是测量工具, 不是产品功能) */
  (function () {
    var m = location.hash.match(/off=([a-z,]+)/);
    if (!m) return;
    m[1].split(',').forEach(function (k) {
      if (k) document.documentElement.classList.add('off-' + k);
    });
  })();
})();
