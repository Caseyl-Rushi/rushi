/* ═══════════════════════════════════════════════════════════
   engine-paint.js — 运笔引擎(R1 架构拆分 2026-09-21)
   笔序链调度 / 变宽笔(双轨+提按) / mask 揭示。
   全程内联驱动(学费33); 快画重放安全(新链 reset 打断旧链)。
   依赖: RS.config(STILL)
   ═══════════════════════════════════════════════════════════ */
(function () {
  const painted = [true, false, false, false];   // 契约壁开屏即在(呼吸句), 不算运笔面

  function paintFace(i) {
    const paths = document.querySelectorAll(
      '.face:nth-child(' + (i + 1) + ') .paint .pk, ' +
      '.face:nth-child(' + (i + 1) + ') .paint .pr, ' +
      '.face:nth-child(' + (i + 1) + ') .paint .fade');
    if (!paths.length) { painted[i] = true; return; }
    const fast = painted[i];                     // C 方案: 首画全速 / 快画 0.3x
    let delay = fast ? 40 : 140;
    paths.forEach(function (p) {
      const dur = (parseInt(p.dataset.dur, 10) || 400) * (fast ? 0.3 : 1);
      const gap = parseInt(p.dataset.delay, 10) || 0;         // 笔前停拍(身体感: 终端后歇一拍再画盏)
      delay += gap * (fast ? 0.3 : 1);
      p.classList.remove('drawn');          // 状态标记重置(墙名让位逻辑用)
      if (p.classList.contains('fade')) {
        // 淡入件(茶汤): opacity 0→1, JS 内联驱动
        p.style.transition = 'none';
        p.style.opacity = '0';
        p.getBoundingClientRect();
        p.style.transition = 'opacity ' + dur + 'ms ease-out';
        setTimeout(function () { p.style.opacity = '1'; p.classList.add('drawn'); }, delay);
      } else if (p.classList.contains('pk')) {
        // 运笔全程内联驱动: 不与 .drawn 的 CSS 规则打架(学费33)
        p.style.transition = 'none';
        p.style.strokeDashoffset = '1';     // 笔先回到起笔处
        p.getBoundingClientRect();          // 强制重排, 让重置先生效
        p.style.transition = 'stroke-dashoffset ' + dur + 'ms cubic-bezier(.4, 0, .3, 1)';
        setTimeout(function () { p.style.strokeDashoffset = '0'; p.classList.add('drawn'); }, delay);
      } else {
        // 造型柱(.pr): scaleY 落下, 同样内联驱动
        p.style.transition = 'none';
        p.style.transform = 'scaleY(0)';
        p.getBoundingClientRect();
        p.style.transition = 'transform ' + dur + 'ms ease-out';
        setTimeout(function () { p.style.transform = 'scaleY(1)'; p.classList.add('drawn'); }, delay);
      }
      delay += dur * (fast ? 1 : 0.55) + 60;   // 笔间停顿
    });
    setTimeout(function () {
      painted[i] = true;
      const nm = document.querySelector('.face:nth-child(' + (i + 1) + ') .inner .name');
      if (nm) nm.style.opacity = '0.25';       // 画完墙名让位
    }, delay + 120);
  }

  /* ── 提按引擎: 采样中心线 → 按宽度函数生成双轨闭合 d ── */
  function sampleQ(p0, p1, p2, n) {          // 二次贝塞尔均匀采样 n 段
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, mt = 1 - t;
      pts.push({
        x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
        y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y
      });
    }
    return pts;
  }
  function ribbonD(pts, wAt) {              // 双轨: 上轨正序+下轨逆序, 首尾自合
    const up = [], dn = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)],
            r = pts[Math.max(i - 1, 0)];
      let tx = q.x - r.x, ty = q.y - r.y;
      const L = Math.hypot(tx, ty) || 1;
      tx /= L; ty /= L;                     // 单位切线
      const nx = -ty, ny = tx;              // 法向
      const w = wAt(i / (pts.length - 1)) / 2;   // 半宽
      up.push((p.x + nx * w).toFixed(1) + ' ' + (p.y + ny * w).toFixed(1));
      dn.push((p.x - nx * w).toFixed(1) + ' ' + (p.y - ny * w).toFixed(1));
    }
    return 'M ' + up.join(' L ') + ' L ' + dn.reverse().join(' L ') + ' Z';
  }
  function interpW(kf, t) {
    for (let i = 1; i < kf.length; i++) {
      if (t <= kf[i][0]) {
        const a = kf[i - 1], b = kf[i];
        return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
      }
    }
    return kf[kf.length - 1][1];
  }

  // 从 FACE_DATA 构建全部变宽笔的 d(元素存在才注册——学费35)
  function buildRibbons() {
    const defs = [];
    ['desk', 'balcony', 'blank', 'contract'].forEach(function (k) {
      (RS.FACE_DATA[k].strokes || []).forEach(function (s) {
        if (s.type === 'vw' && s.id) defs.push(s);
      });
    });
    defs.forEach(function (v) {
      const el = document.getElementById(v.id);
      if (!el) return;                      // 元素不在(如盏的双轨留下轮): 跳过不炸
      const pts = sampleQ(v.path[0], v.path[1], v.path[2], v.n);
      el.setAttribute('d', ribbonD(pts, function (t) { return interpW(v.press, t); }));
    });
  }

  window.RSPaint = { paintFace: paintFace, buildRibbons: buildRibbons };
})();
