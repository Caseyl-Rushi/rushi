/* ═══════════════════════════════════════════════════════════
   layout-phi.js — φ 版式基准（2026-10-23）
   规矩：
   1) φ 管构图 / 留白 / 主块；正文行长以可读性为先。
   2) 五线：0.236 / 0.382 / 0.5 / 0.618 / 0.764。
   3) 三框：主区 0.618、聚焦 0.382、独点 0.236；永远居中。
   用法：
     RSPHI.grid(1024,1024)          // 五线坐标 + 中心
     RSPHI.rect('main',1024,1024)   // {x,y,w,h} 居中的主区
     RSPHI.frame(390)               // 短边 390 的三框尺寸
     RSPHI.TYPE[1] / RSPHI.SPACE[3] // 字号 18 / 间距 34
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const PHI = 1.618033988749895;

  /* 五条黄金线（比例，非像素） */
  const LINES = Object.freeze([0.2360679, 0.3819660, 0.5, 0.6180340, 0.7639320]);

  /* 字号五档：11 / 18 / 29 / 47 / 75（×φ） */
  const TYPE = Object.freeze([11, 18, 29, 47, 75]);

  /* 间距：Fibonacci 8 / 13 / 21 / 34 / 55 / 89 / 144 */
  const SPACE = Object.freeze([8, 13, 21, 34, 55, 89, 144]);

  /* 三个框的比例 */
  const RATIO = Object.freeze({ main: 0.6180340, focus: 0.3819660, whisper: 0.2360679 });

  /* 短边定尺：返回三框的边长（不依赖屏幕比例） */
  function frame(shortSide) {
    const s = Math.max(1, shortSide || 1);
    return {
      side: s,
      main: s * RATIO.main,
      focus: s * RATIO.focus,
      whisper: s * RATIO.whisper
    };
  }

  /* 在 w×h 的纸里，取某个框的居中矩形 */
  function rect(kind, w, h) {
    const k = RATIO[kind];
    if (!k) throw new Error('layout-phi: 未知框 ' + kind);
    const rw = w * k, rh = h * k;
    return { x: (w - rw) / 2, y: (h - rh) / 2, w: rw, h: rh };
  }

  /* 五线在 w×h 纸上的像素坐标 + 中心 */
  function grid(w, h) {
    return {
      x: LINES.map(u => u * w),
      y: LINES.map(v => v * h),
      cx: w / 2,
      cy: h / 2,
      lines: LINES.slice()
    };
  }

  /* 把一个 0–1 的值吸到最近的黄金线（用于落点/对齐） */
  function snap(u) {
    let best = LINES[0], d = Math.abs(u - best);
    for (let i = 1; i < LINES.length; i++) {
      const dd = Math.abs(u - LINES[i]);
      if (dd < d) { best = LINES[i]; d = dd; }
    }
    return best;
  }

  /* 六件物的“组守 φ、件等距”：返回 n 个中心点（u 0–1） */
  function group(n, left, right) {
    const a = left == null ? 0.2360679 : left;
    const b = right == null ? 0.7639320 : right;
    if (!n || n < 1) return [];
    if (n === 1) return [(a + b) / 2];
    const step = (b - a) / (n - 1);
    const out = [];
    for (let i = 0; i < n; i++) out.push(a + step * i);
    return out;
  }

  const api = Object.freeze({
    PHI, LINES, TYPE, SPACE, RATIO,
    frame, rect, grid, snap, group
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.RSPHI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
