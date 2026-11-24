/* ═══════════════════════════════════════════════════════════
   engine-street.js — 街道长卷 · 卷轴引擎 v0.16b(六区块)
   场景层: 全屏纸卷(入街自右滑入 / 离街向左收卷)
   骨架 = 尺规笔墨, 三层生成: 贯通层(河道 61.8% 脊线 + 主街, 一笔贯通全卷)
             + 块层×6(格位/空场/地标/码头/影子, 随块复制) + 端层(仅卷轴两端)
   基准: 行高 u = 视高/20(20 行填满屏高——街道架构部署 8-15);
         卷宽 108u; offset ∈ [0, 108u-vw], 0=卷首(左), max=入口端(右)
   手势: 拖动滑卷(动量+端点阻尼) / 码头吸附靠岸(多码头: 窗口内最近者, 微光点亮目标)
         / 入口端拉出收卷 / Esc
   依赖: RSLand(data-street.js), RS.TESTPIN/BASE_*(config)
   ═══════════════════════════════════════════════════════════ */
(function () {
  const layer = document.getElementById('street');
  const scrollEl = document.getElementById('streetScroll');
  const INK = '#3a3b3e', TQ = '#5d7f96', DIM = '#8a8478', PAPER = '#edeae2', MOON = '#f2ead8', ZHU = '#b23a2e';

  let u = 40, vw = 1280, vh = 800, offset = 0, maxOff = 0;
  let state = 'closed';                 // closed | on | off
  let docked = false, dockIdx = -1;     // 吸附态 + 目标码头索引(多码头)
  let mId = 0;                          // 动量帧循环句柄

  /* ── 尺寸(20 行填满屏高; testpin 钉 1280×800 → u=40 确定) ── */
  function layout() {
    vw = RS.TESTPIN ? RS.BASE_W : window.innerWidth;
    vh = RS.TESTPIN ? RS.BASE_H : window.innerHeight;
    u = vh / RSLand.ROWS;
    scrollEl.style.width = (RSLand.COLS * u) + 'px';
    scrollEl.style.height = vh + 'px';
    maxOff = Math.max(0, RSLand.COLS * u - vw);
    if (offset > maxOff) offset = maxOff;
    apply();
  }
  function apply() { scrollEl.style.transform = 'translateX(' + (-offset) + 'px)'; }
  window.addEventListener('resize', layout);

  /* ── 卷轴骨架(SVG, viewBox 单位=格): 贯通层 + 块层×6 + 端层 ── */
  function build() {
    const C = RSLand.COLS, T = RSLand.TRIAL, B = RSLand.BLOCKS, EDGE = 104;  // 右端内容界(呼吸边 104-108 留白)
    const h = [];
    h.push('<svg viewBox="0 0 ' + C + ' 20" xmlns="http://www.w3.org/2000/svg">');

    // ══ 贯通层(全卷一份): 河道 + 主街 —— 一笔贯通, 块界无痕 ══
    // 河道(中线坐 61.8%): 淡青底 + 三线
    h.push('<rect x="0" y="11.55" width="' + EDGE + '" height="1.618" fill="rgba(93,127,150,.10)"/>');
    h.push('<line x1="0" y1="11.55" x2="' + EDGE + '" y2="11.55" stroke="' + TQ + '" stroke-opacity=".5" stroke-width=".018"/>');
    h.push('<line x1="0" y1="13.17" x2="' + EDGE + '" y2="13.17" stroke="' + TQ + '" stroke-opacity=".5" stroke-width=".018"/>');
    h.push('<line x1="0" y1="12.36" x2="' + EDGE + '" y2="12.36" stroke="' + TQ + '" stroke-opacity=".8" stroke-width=".028"/>');
    // 主街(双线, 上侧带)
    h.push('<line x1="0" y1="7.15" x2="' + EDGE + '" y2="7.15" stroke="' + INK + '" stroke-opacity=".5" stroke-width=".022"/>');
    h.push('<line x1="0" y1="8.85" x2="' + EDGE + '" y2="8.85" stroke="' + INK + '" stroke-opacity=".3" stroke-width=".015"/>');

    // ══ 块层(×6): 块内相对坐标 + 块起始列 off(块 0 = 最右 = 入口块) ══
    for (let b = 0; b < B; b++) {
      const off = C - T * (b + 1);
      // 水纹(块内 2.4 / 11.4)
      [2.4, 11.4].forEach(function (dx) {
        h.push('<path d="M ' + (off + dx) + ' 12.14 q .5 .2 1 0" fill="none" stroke="' + TQ + '" stroke-opacity=".4" stroke-width=".016"/>');
      });
      // 公共空场(块内 9: 码头边小空地, 虚线椭圆)
      h.push('<ellipse cx="' + (off + 9) + '" cy="9.5" rx=".9" ry=".38" fill="none" stroke="' + DIM + '" stroke-opacity=".5" stroke-width=".015" stroke-dasharray=".08 .06"/>');
      // 地标(块内 11.15-13.85): 显著墨框 + 题名位(形象留到贴皮轮)
      h.push('<rect x="' + (off + 11.15) + '" y="2.2" width="2.7" height="2.6" fill="none" stroke="' + INK + '" stroke-opacity=".8" stroke-width=".03"/>');
      h.push('<line x1="' + (off + 11.6) + '" y1="2.75" x2="' + (off + 13.4) + '" y2="2.75" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".045"/>');
      h.push('<line x1="' + (off + 11.85) + '" y1="2.75" x2="' + (off + 11.85) + '" y2="4.5" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".028"/>');
      h.push('<line x1="' + (off + 13.15) + '" y1="2.75" x2="' + (off + 13.15) + '" y2="4.5" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".028"/>');
      if (b === 0) {   // 题名: 仅入口块(第一幕)书"萤火巷"; 余块留空框待书(内容轮定名)
        h.push('<text x="' + (off + 12.5) + '" y="3.32" font-size=".46" fill="' + INK + '" fill-opacity=".8" text-anchor="middle">萤</text>');
        h.push('<text x="' + (off + 12.5) + '" y="3.84" font-size=".46" fill="' + INK + '" fill-opacity=".8" text-anchor="middle">火</text>');
        h.push('<text x="' + (off + 12.5) + '" y="4.36" font-size=".46" fill="' + INK + '" fill-opacity=".8" text-anchor="middle">巷</text>');
      }
      // 码头微光(块内 7.5; 多码头: 每块自持, 吸附时点亮目标而非单例)
      h.push('<circle class="dock-glow" cx="' + (off + 7.5) + '" cy="11.35" r="1.25" fill="' + MOON + '" opacity="0"/>');
      // 码头栈台(块内 6.7-8.3; 线宽按投影后≥1.2px 设计——关键锚点须清楚) + 系缆桩 + 名
      h.push('<rect x="' + (off + 6.7) + '" y="10.7" width="1.6" height="1.3" fill="' + PAPER + '" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".032"/>');
      h.push('<line x1="' + (off + 7.1) + '" y1="11.05" x2="' + (off + 7.1) + '" y2="11.85" stroke="' + INK + '" stroke-opacity=".4" stroke-width=".018"/>');
      h.push('<line x1="' + (off + 7.5) + '" y1="11.05" x2="' + (off + 7.5) + '" y2="11.85" stroke="' + INK + '" stroke-opacity=".4" stroke-width=".018"/>');
      h.push('<line x1="' + (off + 7.9) + '" y1="11.05" x2="' + (off + 7.9) + '" y2="11.85" stroke="' + INK + '" stroke-opacity=".4" stroke-width=".018"/>');
      h.push('<circle cx="' + (off + 8.08) + '" cy="10.86" r=".06" fill="' + INK + '" fill-opacity=".6"/>');
      h.push('<text x="' + (off + 7.5) + '" y="13.62" font-size=".34" fill="' + DIM + '" text-anchor="middle">码头</text>');
      // 影子(块内 6.22, 码头边; 静立微呼吸——皮影语言先声)
      h.push('<g class="sfigure">');
      h.push('<circle cx="' + (off + 6.22) + '" cy="9.9" r=".13" fill="' + INK + '" fill-opacity=".6"/>');
      h.push('<path d="M ' + (off + 5.95) + ' 10.7 Q ' + (off + 5.94) + ' 10.12 ' + (off + 6.22) + ' 10.02 Q ' + (off + 6.5) + ' 10.12 ' + (off + 6.49) + ' 10.7 Z" fill="' + INK + '" fill-opacity=".52"/>');
      h.push('</g>');
    }

    // 卷首印(9-22 Casey 拍板): 朱文小章盖在远野留白——开卷处落「如是」之印, 微斜如手钤;
    // 只有滑到最深处的人才遇见(慢世界: 奖励走到底的眼睛)。避开块6格位(col2.18起)
    h.push('<g transform="rotate(-2 1.3 1.8)">');
    h.push('<rect x="0.5" y="0.6" width="1.6" height="2.4" rx=".07" fill="rgba(178,58,46,.07)" style="stroke:var(--朱红);stroke-opacity:.75;stroke-width:.032" fill-rule="evenodd"/>');
    h.push('<text x="1.3" y="1.66" font-size=".74" style="fill:var(--朱红);fill-opacity:.85" text-anchor="middle">如</text>');
    h.push('<text x="1.3" y="2.56" font-size=".74" style="fill:var(--朱红);fill-opacity:.85" text-anchor="middle">是</text>');
    h.push('</g>');

    // ══ 建筑格位(全卷: 虚位以待) ══
    RSLand.map.forEach(function (row, r) {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === 'B') {
          h.push('<rect x="' + (i + .18) + '" y="' + (r + .18) + '" width=".64" height=".64" fill="none" stroke="' + INK + '" stroke-opacity=".42" stroke-width=".014" stroke-dasharray=".07 .05"/>');
        }
      }
    });

    // ══ 端层: 入口端呼吸边(收边虚线 + 卷沿); 卷首端自然收尾(贯通层直达纸边, 不加封闭线) ══
    h.push('<line x1="104" y1="0" x2="104" y2="20" stroke="' + DIM + '" stroke-opacity=".5" stroke-width=".018" stroke-dasharray=".1 .08"/>');
    h.push('<line x1="107.95" y1="0" x2="107.95" y2="20" stroke="' + DIM + '" stroke-opacity=".3" stroke-width=".014"/>');
    h.push('</svg>');
    scrollEl.innerHTML = h.join('');
  }

  /* ── 手势: 拖动滑卷 / 动量 / 端点阻尼 / 码头吸附 / 入口端拉出收卷 ── */
  let down = false, sx = 0, so = 0, lastX = 0, lastT = 0, vel = 0;
  function cancelMom() { if (mId) { cancelAnimationFrame(mId); mId = 0; } }

  function sDown(e) {
    if (state !== 'on') return;
    if (e.button !== undefined && e.button !== 0) return;
    down = true; vel = 0;
    cancelMom();
    const p = e.touches ? e.touches[0] : e;
    sx = lastX = p.clientX; lastT = performance.now(); so = offset;
    scrollEl.classList.add('live');
    layer.classList.add('grabbing');
    setDock(false);
  }
  function sMove(e) {
    if (!down || state !== 'on') return;
    const p = e.touches ? e.touches[0] : e;
    const now = performance.now(), dt = now - lastT;
    if (dt > 0) vel = vel * 0.6 + ((p.clientX - lastX) / dt) * 0.4;
    lastX = p.clientX; lastT = now;
    let o = so - (p.clientX - sx);                        // 手右移 → 看左边(旅程) → offset 减
    if (o < 0) o = o * 0.3;                               // 卷首: 拉过左端阻尼
    else if (o > maxOff) o = maxOff + (o - maxOff) * 0.3; // 入口端: 拉出=收卷预备
    offset = o; apply();
  }
  function sUp() {
    if (!down) return;
    down = false;
    layer.classList.remove('grabbing');
    const pullOut = offset - maxOff;                      // 入口端拉出量(阻尼后)
    if (pullOut > vw * 0.06) { exit(); return; }          // 拉出够深: 收卷离街
    if (offset < 0 || offset > maxOff) { back(); return; }
    if (Math.abs(vel) > 0.25) { momentum(); return; }
    settle();
  }
  function back() {                                       // 端点弹回
    scrollEl.classList.remove('live');
    offset = Math.max(0, Math.min(maxOff, offset));
    apply();
    setTimeout(settle, 480);
  }
  function momentum() {
    let last = performance.now();
    function step(t) {
      const dt = t - last; last = t;
      vel *= Math.pow(0.94, dt / 16.7);                   // 帧率无关衰减
      offset -= vel * dt;
      if (offset <= 0) { offset = 0; apply(); scrollEl.classList.remove('live'); settle(); mId = 0; return; }
      if (offset >= maxOff) { offset = maxOff; apply(); scrollEl.classList.remove('live'); settle(); mId = 0; return; }
      apply();
      if (Math.abs(vel) < 0.02) { scrollEl.classList.remove('live'); settle(); mId = 0; return; }
      mId = requestAnimationFrame(step);
    }
    mId = requestAnimationFrame(step);
  }
  function nearestDock() {                                // 吸附窗口(20%-78% 视口)内、按当前位置离屏中心最近的码头; 无则 -1
    // 9-23 二轮修(Casey): 旧窗口 28-78% 下卷首码头(停留位 23.4%)永远够不到——死区;
    // 放宽下限到 20%(卷首 300px/23.4% ≥ 20% ✓)后六码头全部可停;
    // 落点允许偏离中心: 卷首停 23.4%/卷尾停 67.2%——船靠在水的尽头, 语义自洽;
    // 窗宽 58%×vw=742px ≥ 码头间距 720px → 任意位置至少一候选(至多两个, 取离中心最近)
    let best = -1, bestD = 1e9;
    RSLand.anchors.docks.forEach(function (dc, i) {
      const x = dc * u - offset;                          // 当前位置的码头屏幕 x
      if (x > vw * 0.20 && x < vw * 0.78) {
        const d = Math.abs(x - vw * 0.5);
        if (d < bestD) { bestD = d; best = i; }
      }
    });
    return best;
  }
  function settle() {                                     // 静止: 码头在怀 → 轻缓吸附靠岸
    if (state !== 'on' || down) return;
    const i = nearestDock();
    if (i >= 0) {
      scrollEl.classList.remove('live');
      offset = Math.max(0, Math.min(maxOff, RSLand.anchors.docks[i] * u - vw * 0.5));
      apply();
      setDock(true, i);
    }
  }
  function setDock(v, idx) {                              // 吸附态 + 微光目标(多码头: 点亮目标)
    const ni = (v && typeof idx === 'number') ? idx : -1;
    if (docked === v && dockIdx === ni) return;
    docked = v; dockIdx = ni;
    layer.classList.toggle('docked', v);
    const glows = scrollEl.querySelectorAll('.dock-glow');
    for (let i = 0; i < glows.length; i++) glows[i].classList.toggle('hot', !!v && i === ni);
  }

  /* ── 进出场(入场=自右滑入, 离场=向左收卷; 手势方向延续) ── */
  function enter() {
    if (state !== 'closed') return;
    state = 'on';
    layout();
    offset = maxOff; apply();                             // 首帧=入口端(地标段/第一幕)
    RS.reveal(layer, 'on');                               // 显隐纪律: hidden→落定→加类(RS.reveal)
    layer.classList.remove('off');
    document.body.classList.add('street-on');
  }
  function exit() {
    if (state !== 'on') return;
    state = 'off';
    cancelMom();
    setDock(false);
    layer.classList.remove('on');
    layer.classList.add('off');
    document.body.classList.remove('street-on');
    scrollEl.classList.remove('live');
    setTimeout(function () {
      if (state === 'off') {
        state = 'closed';
        layer.hidden = true;
        layer.classList.remove('off');
      }
    }, 620);
  }

  /* ── 入街路由: 契约壁呼吸句(单击通道, 与终端同法) ── */
  function breathTap(sxPx, syPx) {
    if (state !== 'closed') return;
    const b = document.querySelector('.breath');
    if (!b) return;
    const r = b.getBoundingClientRect();
    const m = u * 0.9;                                    // 命中余量(约一格)
    if (sxPx < r.left - m || sxPx > r.right + m || syPx < r.top - m || syPx > r.bottom + m) return;
    enter();
  }

  // 初始化
  build();
  layout();

  layer.addEventListener('mousedown', sDown);
  document.addEventListener('mousemove', sMove);
  document.addEventListener('mouseup', sUp);
  document.addEventListener('mouseleave', sUp);
  layer.addEventListener('touchstart', sDown, { passive: true });
  layer.addEventListener('touchmove', sMove, { passive: true });
  layer.addEventListener('touchend', sUp);

  window.RSStreet = {
    enter: enter, exit: exit, breathTap: breathTap,
    isOpen: function () { return state !== 'closed'; },
    /* 自检锚: s∈[0,1] (0=入口端, 1=卷首); dock=true→窗口内最近码头 / 数字→指定第 N 块码头(0-based) */
    testSet: function (s, dock) {
      layout();
      offset = maxOff * (1 - Math.min(1, Math.max(0, s || 0)));
      if (dock) {
        const i = (typeof dock === 'number') ? dock : nearestDock();
        if (i >= 0 && i < RSLand.anchors.docks.length) {
          offset = Math.max(0, Math.min(maxOff, RSLand.anchors.docks[i] * u - vw / 2));
          setDock(true, i);
        }
      }
      apply();
    }
  };
})();
