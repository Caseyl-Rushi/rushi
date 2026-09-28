/* ═══════════════════════════════════════════════════════════
   engine-box.js — 六面体引擎(R1 架构拆分 2026-09-21)
   视角/两层手势/转盒/快滑脉冲/pan-zoom 状态。
   门控铁律: 一切移动必须按下(hover 不动)。
   依赖: RS.config, RSPaint.paintFace, RSContract(slipOpen/closeSlip 弱耦合)
   ═══════════════════════════════════════════════════════════ */
(function () {
  const world = document.getElementById('world');
  const vp = document.getElementById('viewport');
  const cap = document.getElementById('cap');
  const dots = document.querySelectorAll('#dots i');
  const hintEl = document.getElementById('hint');

  // ── 尺寸(屏幕推导; 参数来自 config) ──
  let RET = 0;
  let P_WALL = 0, P_ROOM = 0;
  let lastP = '', lastWT = '';   // 热路径去重缓存(声明须在 computeSizes() 首调之前)
  function computeSizes() {
    // 测试钉视口: 锚模式下用基准 1280×800(不读飘移的 innerWidth/innerHeight)
    const mx = RS.TESTPIN ? RS.BASE_W : Math.max(window.innerWidth, window.innerHeight);
    RET = Math.round(mx * RS.GEO.retF);
    P_WALL = Math.round(mx * RS.GEO.wallP);
    P_ROOM = Math.round(mx * RS.GEO.roomP);
    const r = document.documentElement.style;
    r.setProperty('--p', P_WALL + 'px');
    lastP = P_WALL + 'px';
    r.setProperty('--a', Math.round(mx * RS.GEO.aF) + 'px');
  }
  computeSizes();
  window.addEventListener('resize', computeSizes);

  // ── 状态 ──
  let rotY = 0, mode = 'wall', busy = false, down = false;
  let holdTimer = null, moved = false;
  let startX = 0, startY = 0, lastX = 0, lastY = 0, lastT = 0, vel = 0;
  let pinchD = 0, onSlipTarget = false, onPanel = false;   // 签内/终端面板内: 不转盒不平移不叩
  let viewmode = false;   // 看墙模式(9-24 回看反馈 ②: 双击进入/退出——普通拖动不再平移墙, 物是固定的)
  let T_S = RS.TUNE.S, T_R = RS.TUNE.R;

  const wstate = [{x:0,y:0,s:1},{x:0,y:0,s:1},{x:0,y:0,s:1},{x:0,y:0,s:1}];
  const inners = document.querySelectorAll('.inner');
  const idxOf = () => ((Math.round(rotY / 90) % 4) + 4) % 4;

  function applyInner(i, live) {
    const el = inners[i];
    el.classList.toggle('live', !!live);
    const st = wstate[i];
    el.style.transform = `translate(${st.x}px, ${st.y}px) scale(${st.s})`;
  }

  // 热路径去重(性能): 旋转时每帧调 applyWorld, 值与上次相同则不动样式
  // (--p 每次写入会让 perspective 失效 → 整个 3D 场景样式重算, 是卡顿主源之一)
  function applyWorld() {
    const p = (mode === 'room' ? P_ROOM : P_WALL) + 'px';
    if (p !== lastP) {
      document.documentElement.style.setProperty('--p', p);
      lastP = p;
    }
    const wt = mode === 'room'
      ? `scale(${T_S}) translateZ(${-T_R}px) rotateY(${rotY}deg)`
      : `rotateY(${rotY}deg)`;
    if (wt !== lastWT) {
      world.style.transform = wt;
      lastWT = wt;
    }
    cullFaces();
  }

  /* ── 面剔除(9-28 全屏色块复发修正): 每面法线在相机系的角度 = (面基准角 + rotY) 归一到 (-180,180],
     |角| > 90° 即背对相机 → visibility:hidden——彻底退出光栅与合成(纹理都不占),
     全屏旋转时实际活着的面从 6 → 2~3, 光栅总量 -50%+。
     注: floor/ceiling(俯仰面)绕 Y 轴转时法线永不为正对, 但透视下边缘仍可见, 不剔除仅在其
     进入视野边缘时保留; 简化处理: 只按 rotY 剔 4 面墙, floor/ceiling 常驻(它们无重内容, 光栅小)。
     机构照游戏引擎背面剔除(frustum/backface culling) ── 但用 visibility 而非 display,
     避免 DOM 重排。 */
  const FACE_EL = [
    document.querySelector('.face.front'),
    document.querySelector('.face.right'),
    document.querySelector('.face.back'),
    document.querySelector('.face.left')
  ];
  const FACE_BASE = [0, -90, 180, 90];   // 各面正对所需 world rotY 的相反数(9-28 修正: right/left 符号曾写反——
                                         // 事实链: idxOf(rotY/90) 是既有映射, rotY=90 正对工作面(.face.right) →
                                         // right 基准 = -90; 反号会导致 rotY=90 时工作面被误判背对而隐藏,
                                         // 露出相邻留白角落白纸=Casey 真机"工作面内容丢失"真因)
  function cullFaces() {
    // 只在 room 模式剔除(多面同时可见才需要); wall 模式正对单面, 全显——
    // 收紧动机: 剔除逻辑理论上对任意 rotY 正确, 但它引入了新的可见性状态,
    // Casey 真机报"契约壁内容丢失"时 headless 全过——把新机制限定在必需场景, 排除而外因素(9-28)
    const cull = mode === 'room' && !busy;
    for (let k = 0; k < 4; k++) {
      let ang = (FACE_BASE[k] + rotY) % 360;
      if (ang > 180) ang -= 360;
      if (ang < -180) ang += 360;
      const back = cull && Math.abs(ang) > 90;
      const el = FACE_EL[k];
      if (el) el.style.visibility = back ? 'hidden' : 'visible';
    }
  }

  function setFace(i) {
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    cap.style.opacity = 0;
    setTimeout(() => { cap.textContent = RS.NAMES[i]; cap.style.opacity = 1; }, 240);
    hintEl.textContent = i === RS.FRONT
      ? '拖动看墙 · 按住转盒 · 叩壁两下可书写 · 点呼吸句入街'
      : '拖动看墙 · 按住转盒';
  }

  function enterRoom() {
    if (mode === 'room' || busy) return;
    if (RSContract.slipOpen) RSContract.closeSlip();   // 墙外推了, 签无所依附即收
    if (viewmode) { viewmode = false; document.documentElement.classList.remove('viewmode'); }   // 看墙模式不跨场景(9-24)
    mode = 'room';
    document.body.classList.add('room');
    world.classList.add('anim');
    applyWorld();
    setTimeout(() => world.classList.remove('anim'), 520);
  }

  function exitRoom() {
    if (mode !== 'room') return;
    let target = Math.round(rotY / 90) * 90;
    const av = Math.abs(vel);
    const fast = av > 0.45;
    if (fast) {
      const extra = av > 1.05 ? 2 : 1;
      target -= Math.sign(vel) * 90 * extra;
    }
    if (fast && !RS.STILL) flickPulse();
    const delta = Math.abs(target - rotY);
    const t1 = Math.max(350, Math.min(850, 300 + delta * 0.9));
    rotY = target;
    busy = true;
    world.classList.add('anim');
    applyWorld();
    setFace(idxOf());
    setTimeout(() => {
      mode = 'wall';
      document.body.classList.remove('room');
      applyWorld();
      RSPaint.paintFace(idxOf());          // 到位后自动运笔(首画/快画)
      setTimeout(() => { world.classList.remove('anim'); busy = false; }, 480);
    }, t1);
  }

  // ── 手势 ──
  function onDown(e) {
    if (busy) return;
    if (window.RSStreet && RSStreet.isOpen()) return;   // 街上: 手势归街, 盒不响应
    if (e.button !== undefined && e.button !== 0) return;
    down = true;
    onSlipTarget = !!(e.target && e.target.closest && e.target.closest('.slipwrap'));
    onPanel = !!(e.target && e.target.closest && e.target.closest('.term-panel'));
    vp.classList.add('grabbing');
    const p = e.touches ? e.touches[0] : e;
    startX = p.clientX; startY = p.clientY;
    lastX = p.clientX; lastY = p.clientY; lastT = performance.now();
    vel = 0; moved = false;
    clearTimeout(holdTimer);
    if (mode === 'wall' && !onSlipTarget && !onPanel) holdTimer = setTimeout(enterRoom, 300);
  }

  function onMove(e) {
    if (!down && !viewmode && e.type === 'mousemove') {   // 悬停监测(未按下时): 终端命中区 → 光标/线亮
      if (window.RSTerminal && RSTerminal.hitTest && idxOf() === 1) {
        document.documentElement.classList.toggle('termhover', !!RSTerminal.hitTest(e.clientX, e.clientY));
      } else if (document.documentElement.classList.contains('termhover')) {
        document.documentElement.classList.remove('termhover');
      }
    }
    if (!down || busy) return;
    if (e.touches && e.touches.length === 2) { clearTimeout(holdTimer); return; }
    const p = e.touches ? e.touches[0] : e;
    if (mode === 'wall') {
      if (onSlipTarget || onPanel) return;
      const dxAll = p.clientX - startX, dyAll = p.clientY - startY;
      if (!moved && Math.hypot(dxAll, dyAll) > 6) {
        clearTimeout(holdTimer);
        moved = true;
        inners[idxOf()].classList.add('live');
      }
      if (moved && viewmode) {                    // 看墙模式内才平移(9-24 ②: 物固定, 凑近看须双击进入)
        const i = idxOf();
        const st = wstate[i];
        const lim = Math.max(window.innerWidth, window.innerHeight) * 0.35;
        st.x = Math.max(-lim, Math.min(lim, st.x + (p.clientX - lastX)));
        st.y = Math.max(-lim, Math.min(lim, st.y + (p.clientY - lastY)));
        applyInner(i, true);
        lastX = p.clientX; lastY = p.clientY;
      } else if (moved) {                         // 非看墙模式: 拖动不动墙(手势空转, 不平移)
        lastX = p.clientX; lastY = p.clientY;
      }
      return;
    }
    if (e.cancelable) e.preventDefault();
    const now = performance.now();
    const dt = now - lastT;
    const dx = p.clientX - lastX;
    if (dt > 0) vel = vel * 0.6 + (dx / dt) * 0.4;
    const short = Math.min(window.innerWidth, window.innerHeight);
    rotY -= dx * (90 / (short * 0.35));
    world.classList.remove('anim');
    applyWorld();
    lastX = p.clientX; lastT = now;
  }

  let lastTap = { x: -1e4, y: -1e4, t: 0 };
  let tapTimer = null;   // 单击延迟器: 等完双击窗口再交给单品交互(终端等)
  function onUp(e) {
    down = false;
    vp.classList.remove('grabbing');
    clearTimeout(holdTimer);
    if (window.RSStreet && RSStreet.isOpen()) return;   // 街上: 盒不响应(双击叩壁/单击路由均不触发——9-22 评审三修)
    if (mode === 'room') { exitRoom(); return; }
    if (moved) { applyInner(idxOf(), false); return; }
    if (busy || onSlipTarget || onPanel) return;
    const p = e.changedTouches ? e.changedTouches[0] : e;
    if (!p || p.clientX === undefined) return;
    const now = performance.now();
    if (now - lastTap.t < 300 && Math.hypot(p.clientX - lastTap.x, p.clientY - lastTap.y) < 40) {
      clearTimeout(tapTimer);
      lastTap.t = 0;
      if (mode === 'wall' && (idxOf() === 1 || idxOf() === 3)) {   // 看墙模式双击切换(9-24 ②): 仅工作面/留白
        viewmode = !viewmode;
        document.documentElement.classList.toggle('viewmode', viewmode);
        if (!viewmode) {                                           // 退出: 平移归零回正(物回原位)
          const st = wstate[idxOf()];
          st.x = 0; st.y = 0;
          applyInner(idxOf(), false);
        }
        return;
      }
      RSFaces.respond(idxOf(), p.clientX, p.clientY);   // 其余面: 四面共用叩壁, 各自回应
    } else {
      if (RSContract.slipOpen) RSContract.closeSlip();   // 点签外: 缘尽则收
      lastTap = { x: p.clientX, y: p.clientY, t: now };
      // 单击(延迟 330ms, 给双击留窗口): 单品交互——终端面板等
      const fiS = idxOf(), sxS = p.clientX, syS = p.clientY;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(function () {
        if (down || busy) return;
        if (window.RSTerminal) RSTerminal.tap(fiS, sxS, syS);
        if (window.RSStreet && fiS === RS.FRONT) RSStreet.breathTap(sxS, syS);   // 契约壁呼吸句 → 入街
      }, 330);
    }
  }

  window.addEventListener('wheel', (e) => {
    if (mode !== 'wall' || busy || !down) return;
    const i = idxOf();
    const st = wstate[i];
    st.s = Math.min(2.4, Math.max(0.7, st.s * (e.deltaY > 0 ? 0.92 : 1.08)));
    applyInner(i, false);
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (mode !== 'wall' || busy) return;
    if (window.RSStreet && RSStreet.isOpen()) return;   // 街上: 双指不平移不缩放
    if (e.touches.length === 2) {
      clearTimeout(holdTimer);
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                           e.touches[0].clientY - e.touches[1].clientY);
      if (pinchD > 0) {
        const i = idxOf();
        wstate[i].s = Math.min(2.4, Math.max(0.7, wstate[i].s * (d / pinchD)));
        applyInner(i, false);
      }
      pinchD = d;
    }
  }, { passive: true });
  window.addEventListener('touchend', () => { pinchD = 0; });

  document.addEventListener('touchstart', onDown, { passive: true });
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onUp);
  document.addEventListener('touchcancel', onUp);
  document.addEventListener('mousedown', onDown);
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
  document.addEventListener('mouseleave', onUp);
  window.addEventListener('blur', onUp);

  document.addEventListener('keydown', (e) => {
    if (window.RSStreet && RSStreet.isOpen()) {          // 街上: Esc 收卷, 其余键不入盒
      if (e.key === 'Escape') RSStreet.exit();
      return;
    }
    if (window.RSTerminal && RSTerminal.isOpen()) {
      if (e.key === 'Escape') { RSTerminal.close(); return; }
      const t = e.target, inPanel = t && t.closest && t.closest('.term-panel');
      if (inPanel) return;                       // 面板内输入: 按键放行(光标/换行)
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      RSTerminal.close();                        // 方向键: 收面板并继续转盒
    }
    if (RSContract.slipOpen) {
      if (e.key === 'Escape') RSContract.closeSlip();
      else if (e.key === 'Enter') RSContract.commitSlip();
      return;
    }
    if (busy) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      rotY += (e.key === 'ArrowLeft' ? 1 : -1) * 90;
      busy = true;
      world.classList.add('anim');
      applyWorld();
      const fi = idxOf();
      setFace(fi);
      setTimeout(function () { RSPaint.paintFace(fi); }, 620);
      setTimeout(() => { world.classList.remove('anim'); busy = false; }, 700);
    }
  });

  // 快滑脉冲: 盒瞬缩 0.93 回弹(90ms)——「快」的独立视觉信号(手感值, 待标定)
  function flickPulse() {
    world.style.transition = 'none';
    world.style.transform = world.style.transform + ' scale(0.93)';
    requestAnimationFrame(function () {
      world.style.transition = 'transform 90ms ease-out';
      applyWorld();
      setTimeout(function () { world.style.transition = ''; }, 100);
    });
  }

  /* ── 对外接口(墙模块与自检锚需要的状态与操作) ── */
  window.RSBox = {
    applyWorld: applyWorld,
    setFace: setFace,
    idxOf: idxOf,
    get rotY() { return rotY; },
    set rotY(v) { rotY = v; },
    get mode() { return mode; },
    set mode(v) { mode = v; },
    get busy() { return busy; },
    set busy(v) { busy = v; },
    wstate: wstate,
    inners: inners,
    world: world, vp: vp,
    P_WALL: function () { return P_WALL; },
    P_ROOM: function () { return P_ROOM; },
    resize: computeSizes,          // 9-23 性能实测: 动态改 aF 后重算面尺寸(#perf 键切)
    enterRoom: enterRoom
  };
})();
