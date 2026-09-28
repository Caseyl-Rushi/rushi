/* ═══════════════════════════════════════════════════════════
   transitions.js — 转场目录(v0.16d 交互统一层 · 9-28)
   曲线照果厂(Apple 缓动家族: 起手快收尾缓的物理感),
   时长照如是(默认 ×1.5 慢——慢世界的从容)。
   四种转场: reveal(浮出)/slide(卷动)/settle(吸附)/soft-close(收合)
   + track(可取消计时器, panel 状态机用)。
   本模块只管"时间→进度"的曲线; 画面变化由 CSS transition/JS 业务消费。
   依赖: 无
   ═══════════════════════════════════════════════════════════ */
(function () {
  // 果厂缓动族(CSS cubic-bezier 形状, 出处: Apple HIG / UIKit 默认曲线的工程近似)
  var CURVES = {
    appleEase:    [0.25, 0.8, 0.35, 1],    // 通用: 起手快收尾缓(面板开合/元素浮现)
    appleSpring:  [0.5, 1.2, 0.35, 1],     // 弹性: 略过冲再落定(吸附/回弹)
    appleSheet:   [0.32, 0.9, 0.3, 1],     // 抽屉: 匀起缓收(卷动/滑出)
    paperWind:    [0.22, 0.68, 0.32, 1]    // 纸风: 如是自留——最柔的一档(收卷/失败回吹)
  };
  var SLOW = 1.5;   // 如是时值: 所有默认时长 ×1.5(慢世界的从容; 单点可覆盖)

  /* 转场目录: name → { curve, dur(ms 基准, 实际 ×SLOW) } */
  var CATALOG = {
    reveal:     { curve: CURVES.appleEase,   dur: 420 },   // 面板浮出(呼吸感)
    settle:     { curve: CURVES.appleSpring, dur: 480 },   // 码头吸附(轻过冲落定)
    slide:      { curve: CURVES.appleSheet,  dur: 520 },   // 卷动对齐
    'soft-close': { curve: CURVES.paperWind, dur: 460 }    // 收合(纸被轻轻放下)
  };

  /* CSS transition 字符串生成(业务侧直接写进 style.transition) */
  function css(name, prop, slowMul) {
    var t = CATALOG[name] || CATALOG.reveal;
    var dur = Math.round(t.dur * SLOW * (slowMul || 1));
    var c = t.curve.join(',');
    return (prop || 'transform') + ' ' + dur + 'ms cubic-bezier(' + c + ')';
  }

  /* 可取消计时器(panel 状态机用): 每帧回调 t∈[0,1], 返回 {cancel} */
  function track(onFrame, totalMs) {
    var t0 = null, cancelled = false, raf = 0;
    function step(ts) {
      if (cancelled) return;
      if (t0 === null) t0 = ts;
      var t = Math.min(1, (ts - t0) / totalMs);
      onFrame(t);
      if (t < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return {
      cancel: function () { cancelled = true; cancelAnimationFrame(raf); }
    };
  }

  window.RSTrans = { CURVES: CURVES, CATALOG: CATALOG, SLOW: SLOW, css: css, track: track };
})();
