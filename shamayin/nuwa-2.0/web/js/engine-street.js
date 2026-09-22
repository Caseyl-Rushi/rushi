/* ═══════════════════════════════════════════════════════════
   engine-street.js — 街道长卷 · 卷轴引擎 v0.16(试验段)
   场景层: 全屏纸卷(入街自右滑入 / 离街向左收卷)
   骨架 = 尺规笔墨: 河道(61.8% 脊线)/主街/建筑格位/地标/码头/影子
   基准: 行高 u = 视高/20(20 行填满屏高——街道架构部署 8-15);
         卷宽 108u; offset ∈ [0, 108u-vw], 0=卷首(左), max=入口端(右)
   手势: 拖动滑卷(动量+端点阻尼) / 码头吸附靠岸(微光) / 入口端拉出收卷 / Esc
   依赖: RSLand(data-street.js), RS.TESTPIN/BASE_*(config)
   ═══════════════════════════════════════════════════════════ */
(function () {
  const layer = document.getElementById('street');
  const scrollEl = document.getElementById('streetScroll');
  const INK = '#3a3b3e', TQ = '#5d7f96', DIM = '#8a8478', PAPER = '#edeae2', MOON = '#f2ead8';

  let u = 40, vw = 1280, vh = 800, offset = 0, maxOff = 0;
  let state = 'closed';                 // closed | on | off
  let docked = false;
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

  /* ── 卷轴骨架(SVG, viewBox 单位=格; 未开卷=素纸+尺规) ── */
  function build() {
    const C = RSLand.COLS, O = RSLand.OFF, EDGE = 104;   // 内容右界(呼吸边 104-108 留白)
    const h = [];
    h.push('<svg viewBox="0 0 ' + C + ' 20" xmlns="http://www.w3.org/2000/svg">');
    // 未开卷: 列刻度(极淡) + 区块界(18 列一档)
    for (let c = 1; c < O; c++) {
      const op = (c % 18 === 0) ? .13 : .05;
      h.push('<line x1="' + c + '" y1="0" x2="' + c + '" y2="20" stroke="' + INK + '" stroke-opacity="' + op + '" stroke-width=".014"/>');
    }
    // 脊线已定, 水未画: 河道中线/主街中线在未开卷区以淡虚线续延
    h.push('<line x1="0" y1="12.36" x2="' + O + '" y2="12.36" stroke="' + TQ + '" stroke-opacity=".16" stroke-width=".02" stroke-dasharray=".16 .12"/>');
    h.push('<line x1="0" y1="8" x2="' + O + '" y2="8" stroke="' + INK + '" stroke-opacity=".1" stroke-width=".014" stroke-dasharray=".16 .12"/>');
    // 卷未完: 已开卷界(虚线) + 三点渐隐
    h.push('<line x1="' + O + '" y1="0" x2="' + O + '" y2="20" stroke="' + DIM + '" stroke-opacity=".4" stroke-width=".018" stroke-dasharray=".12 .1"/>');
    h.push('<circle cx="' + (O - .5) + '" cy="10" r=".07" fill="' + DIM + '" fill-opacity=".5"/>');
    h.push('<circle cx="' + (O - .95) + '" cy="10" r=".06" fill="' + DIM + '" fill-opacity=".32"/>');
    h.push('<circle cx="' + (O - 1.35) + '" cy="10" r=".05" fill="' + DIM + '" fill-opacity=".18"/>');
    // 河道(试验段内, 中线坐 61.8%): 淡青底 + 三线 + 水纹
    h.push('<rect x="' + O + '" y="11.55" width="' + (EDGE - O) + '" height="1.618" fill="rgba(93,127,150,.10)"/>');
    h.push('<line x1="' + O + '" y1="11.55" x2="' + EDGE + '" y2="11.55" stroke="' + TQ + '" stroke-opacity=".5" stroke-width=".018"/>');
    h.push('<line x1="' + O + '" y1="13.17" x2="' + EDGE + '" y2="13.17" stroke="' + TQ + '" stroke-opacity=".5" stroke-width=".018"/>');
    h.push('<line x1="' + O + '" y1="12.36" x2="' + EDGE + '" y2="12.36" stroke="' + TQ + '" stroke-opacity=".8" stroke-width=".028"/>');
    [O + 2.4, O + 11.4].forEach(function (x) {
      h.push('<path d="M ' + x + ' 12.14 q .5 .2 1 0" fill="none" stroke="' + TQ + '" stroke-opacity=".4" stroke-width=".016"/>');
    });
    // 主街(双线, 上侧带)
    h.push('<line x1="' + O + '" y1="7.15" x2="' + EDGE + '" y2="7.15" stroke="' + INK + '" stroke-opacity=".5" stroke-width=".022"/>');
    h.push('<line x1="' + O + '" y1="8.85" x2="' + EDGE + '" y2="8.85" stroke="' + INK + '" stroke-opacity=".3" stroke-width=".015"/>');
    // 公共空场(P: 码头边小空地, 虚线椭圆)
    h.push('<ellipse cx="99" cy="9.5" rx=".9" ry=".38" fill="none" stroke="' + DIM + '" stroke-opacity=".5" stroke-width=".015" stroke-dasharray=".08 .06"/>');
    // 建筑格位(B: 虚框——虚位以待)
    RSLand.map.forEach(function (row, r) {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === 'B') {
          h.push('<rect x="' + (O + i + .18) + '" y="' + (r + .18) + '" width=".64" height=".64" fill="none" stroke="' + INK + '" stroke-opacity=".42" stroke-width=".014" stroke-dasharray=".07 .05"/>');
        }
      }
    });
    // 地标(牌坊骨架 + 题名): 显著墨框
    h.push('<rect x="101.15" y="2.2" width="2.7" height="2.6" fill="none" stroke="' + INK + '" stroke-opacity=".8" stroke-width=".03"/>');
    h.push('<line x1="101.6" y1="2.75" x2="103.4" y2="2.75" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".045"/>');
    h.push('<line x1="101.85" y1="2.75" x2="101.85" y2="4.5" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".028"/>');
    h.push('<line x1="103.15" y1="2.75" x2="103.15" y2="4.5" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".028"/>');
    h.push('<text x="102.5" y="3.32" font-size=".46" fill="' + INK + '" fill-opacity=".8" text-anchor="middle">萤</text>');
    h.push('<text x="102.5" y="3.84" font-size=".46" fill="' + INK + '" fill-opacity=".8" text-anchor="middle">火</text>');
    h.push('<text x="102.5" y="4.36" font-size=".46" fill="' + INK + '" fill-opacity=".8" text-anchor="middle">巷</text>');
    // 码头微光(到岸, 月白; 半径 1.25 格便于环带可见)
    h.push('<circle id="dockGlow" cx="97.5" cy="11.35" r="1.25" fill="' + MOON + '" opacity="0"/>');
    // 码头(栈台: 从岸伸入水; 线宽按投影后≥1.2px 设计——关键锚点须清楚) + 系缆桩 + 名
    h.push('<rect x="96.7" y="10.7" width="1.6" height="1.3" fill="' + PAPER + '" stroke="' + INK + '" stroke-opacity=".65" stroke-width=".032"/>');
    h.push('<line x1="97.1" y1="11.05" x2="97.1" y2="11.85" stroke="' + INK + '" stroke-opacity=".4" stroke-width=".018"/>');
    h.push('<line x1="97.5" y1="11.05" x2="97.5" y2="11.85" stroke="' + INK + '" stroke-opacity=".4" stroke-width=".018"/>');
    h.push('<line x1="97.9" y1="11.05" x2="97.9" y2="11.85" stroke="' + INK + '" stroke-opacity=".4" stroke-width=".018"/>');
    h.push('<circle cx="98.08" cy="10.86" r=".06" fill="' + INK + '" fill-opacity=".6"/>');
    h.push('<text x="97.5" y="13.62" font-size=".34" fill="' + DIM + '" text-anchor="middle">码头</text>');
    // 影子(码头边, 静立; 微呼吸——皮影语言先声)
    h.push('<g class="sfigure">');
    h.push('<circle cx="96.22" cy="9.9" r=".13" fill="' + INK + '" fill-opacity=".6"/>');
    h.push('<path d="M 95.95 10.7 Q 95.94 10.12 96.22 10.02 Q 96.5 10.12 96.49 10.7 Z" fill="' + INK + '" fill-opacity=".52"/>');
    h.push('</g>');
    // 呼吸边(最右 4 列): 收边虚线 + 卷沿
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
  function settle() {                                     // 静止: 码头在怀 → 轻缓吸附靠岸
    if (state !== 'on' || down) return;
    const dockX = RSLand.anchors.dock * u - offset;       // 码头屏幕 x
    if (dockX > vw * 0.28 && dockX < vw * 0.78) {
      scrollEl.classList.remove('live');
      offset = Math.max(0, Math.min(maxOff, RSLand.anchors.dock * u - vw * 0.5));
      apply();
      setDock(true);
    }
  }
  function setDock(v) {
    if (docked === v) return;
    docked = v;
    layer.classList.toggle('docked', v);
  }

  /* ── 进出场(入场=自右滑入, 离场=向左收卷; 手势方向延续) ── */
  function enter() {
    if (state !== 'closed') return;
    state = 'on';
    layout();
    offset = maxOff; apply();                             // 首帧=入口端(地标段/第一幕)
    layer.hidden = false;
    void layer.offsetWidth;                               // 强制落定: 过渡才触发(9-22 纪律)
    layer.classList.remove('off');
    layer.classList.add('on');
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
    /* 自检锚: s∈[0,1] (0=入口端, 1=卷首); dock=吸附终态 */
    testSet: function (s, dock) {
      layout();
      offset = maxOff * (1 - Math.min(1, Math.max(0, s || 0)));
      if (dock) {
        offset = Math.max(0, Math.min(maxOff, RSLand.anchors.dock * u - vw / 2));
        setDock(true);
      }
      apply();
    }
  };
})();
