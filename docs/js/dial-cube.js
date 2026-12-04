/* ═══════════════════════════════════════════════════════════════════════
   dial-cube.js — 小六面体 · 拨杆（2026-11-27 · 卡010）
   定本：docs/设计决策/小六面体-拨杆-定本-2026-11-27.md
   ─────────────────────────────────────────────────────────────────────
   它是什么：屏幕下方正中一个浮着的小立方体——**大盒的缩影**（六面各一粒灯芯·去哪面亮哪面）。
     · 常态——呼吸、发光、缓慢自转、轻轻浮沉；手指划过/拨动它，它只做物理回应（甩=飞转后缓复·拨=被摁着走），**全程无功能**。
     · 摁住超阈值（≈350ms）——armed：高亮、**转回正**（弹簧·很快但可视·轻微过冲），宿主让画面略后退「松动」；此时左右/上下扳动=给大立方体换面（一次一面）。
     · 松手——宿主推进：停在哪面进哪面（轻门「后退-旋转-推进」）；没扳动=回原面。
   在场口诀：「大盒在小盒藏，大盒走小盒来」——大盒展开进面后，小盒从下面**升起来**。
   宿主（box.html）只接四处：挂脚本 / 指针分发(down/move/up) / 帧尾 draw / DIAL_HOST 回调。
   开关：?dial=0 关闭（回归对照）· ?dialSnd=0 静音 · 阈值沿用 ?h1=ms。
   11-27 真机二轮（Casey「按你的建议做一轮」）：B 圆角玩具（2× 离屏超采样）· D 体量（半径放大·浮沉）。三轮：灯芯退役→整体呼吸；回正调慢一倍。四轮：方糖测试（作废——糖粒是屏幕空间噪点·立方体只是「扫过」它）。**五轮（Casey 定原则）：默认态＝晶莹剔透的晶体**——一个立方体·简单·不喧宾夺主；自定义＝套皮（换皮不改骨）；呼吸幅度 30%。六轮（Casey）：去掉灯芯——呼吸光芒＝**整体自发光**（形体边缘晕光·随一息）。C 真受光（跟天光）留待下一步。
   ═══════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const qs = new URLSearchParams(root.location.search);
  const ON = qs.get('dial') !== '0';                 // 总开关
  const SND_ON = qs.get('dialSnd') !== '0';          // 三拍之声（亮/嗒/落）
  const HOLD_T1 = +(qs.get('h1') || 350);            // armed 阈值：与大盒同一门课
  const DIAL = { on: ON };

  /* ── 状态 ─────────────────────────────────────────────────────────
     st: hidden(大盒在场·藏) | rising(刚进面·从下面升起) | idle(常态物理) | armed(拨杆态)
     ry/rx: 小立方体姿态(绕竖轴/绕横轴)  vry/vrx: 角速度(rad/s)  bobK: 浮沉权重(常态 1·armed 0) */
  const S = {
    st: 'hidden', prevMode: null, roomT0: 0, rise: 0,
    ry: 0.6, rx: 0.12, vry: 0.35, vrx: 0, bobK: 1,
    drag: false, x0: 0, y0: 0, lx: 0, ly: 0, lt: 0, ox: 0, oy: 0,   // ox/oy=挡位起点(扳动累计用)
    timer: 0, armed: false, hover: { x: 0, y: 0, t: 0, in: false },
  };
  const BASE_SPIN = 0.35;          // 常态底速：缓慢自转（rad/s）·与 S.vry 初值同数
  const FRICTION = 450;            // 甩后摩擦时间常数(ms)——「飞转一会儿再慢慢回复」
  const UPRIGHT = 900;             // 横轴回正时间常数(ms)——浮着的立方体会自己站正

  /* ── 宿主接口（box.html 提供 DIAL_HOST；缺省安全降级） ── */
  function host() { return root.DIAL_HOST || null; }
  function mode() { const h = host(); return h ? h.mode() : 'cube'; }
  function vf() { const h = host(); return h ? +h.vf() || 0 : 0; }       // 宿主松动度 0..1
  function held() { const h = host(); return !!(h && h.held && h.held()); } // 宿主仍在拨杆态(推进中)
  function dialTgt() { const h = host(); return h && h.tgt ? +h.tgt() : -1; } // 宿主拨杆当前指向面(-1=未 armed)
  function geo() {   // 位置与半径（CSS 像素·与 DPR 无关）
    const h = host(); const sz = h ? h.size() : { W: 400, H: 760 };
    const W = sz.W, H = sz.H;
    const r = Math.max(18, Math.min(34, Math.min(W, H) * 0.062));   // 视觉半径(D·体量: 11-27 放大约 25%)——小盒要小·但精致要看得见
    return { W, H, r, cx: W / 2, cy: H - Math.max(r * 2.2, 36) };
  }
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));   // 角度差取最短路径(回正不走远路)

  /* ── 命中：热区比视觉大一圈(1.7r)——指尖有误差；但只认落在盒上(11-11 纪律：摁空白永不触发) ── */
  function hit(x, y) {
    if (!ON || (S.st !== 'idle' && S.st !== 'rising' && S.st !== 'armed')) return false;
    if (mode() !== 'room') return false;
    const g = geo(); return Math.hypot(x - g.cx, y - g.cy) <= g.r * 1.7;
  }
  const active = () => S.drag;   // 本次手势归小盒（宿主据此不滚页、不收回、不转发给面）

  /* ── 声与震（拟真的验收：「能用声效和震动拟出真实的感觉就算成功」） ── */
  let AC = null;
  function ac() {   // 懒建音频上下文：必须在用户手势里创建才能出声
    if (!SND_ON) return null;
    try { if (!AC) AC = new (root.AudioContext || root.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; }
  }
  function tone(f0, f1, ms, gain, type) {   // 一个短音：f0→f1 滑频·指数衰减
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + ms / 1000);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
  }
  /* 五音(宫商角徵羽=C D E G A)：亮=角·嗒=徵·落=宫→低宫。玩具层面(甩/拨)无声——声音跟着承诺走 */
  const snd = {
    liang: () => tone(659, 988, 120, .06, 'sine'),     // armed：一声轻「亮」
    da:    () => tone(1568, 1568, 28, .05, 'triangle'), // 过挡：一声「嗒」
    luo:   () => tone(523, 392, 200, .05, 'sine'),      // 松手进门：一声「落」
  };
  function haptic(kind) { try { if (root.RSSPRING && root.RSSPRING.haptic) root.RSSPRING.haptic(kind); } catch (e) {} }

  /* ── 指针三口 ───────────────────────────────────────────────────── */
  function down(x, y) {
    if (!hit(x, y)) return false;
    S.drag = true; S.armed = false; S.x0 = S.lx = S.ox = x; S.y0 = S.ly = S.oy = y; S.lt = S.lt0 = root.performance.now();
    ac();                                                   // 手势里顺手解锁音频
    clearTimeout(S.timer);
    S.timer = setTimeout(() => {                             // 摁住超阈值 → armed（期间位移>8px 不算：那是拨不是摁）
      if (!S.drag) return;
      if (Math.hypot(S.lx - S.x0, S.ly - S.y0) > 8) return;
      S.armed = true; S.st = 'armed';
      const h = host(); if (h && h.arm) h.arm();
      snd.liang(); haptic('seal');
    }, HOLD_T1);
    return true;
  }
  function move(x, y) {
    if (!S.drag) return;
    const now = root.performance.now(), dt = Math.max(8, now - S.lt);
    const dx = x - S.lx, dy = y - S.ly;
    if (S.armed) {
      /* 拨杆态：累计位移过一步 = 过一挡（一次一面）；过挡后以当前点为新起点 */
      const g = geo(), STEP = Math.max(40, Math.min(g.W, g.H) * 0.07);
      const ax = x - S.ox, ay = y - S.oy;
      if (Math.hypot(ax, ay) >= STEP) {
        const dir = Math.abs(ax) > Math.abs(ay) ? (ax < 0 ? -1 : 1) : (ay < 0 ? -2 : 2);   // -1左 +1右 -2上 +2下
        const h = host(); if (h && h.turn) h.turn(dir);
        snd.da(); haptic('snap');
        S.ox = x; S.oy = y;
      }
    } else {
      /* 常态被拨：被摁着走——位移直接变成转角；同时估角速度，松手有动量 */
      const g = geo(), k = 0.95 / g.r;
      S.ry += dx * k; S.rx = Math.max(-1.25, Math.min(1.25, S.rx - dy * k));
      S.vry = S.vry * .5 + (dx * k) / dt * 1000 * .5;
      S.vrx = S.vrx * .5 + (-dy * k) / dt * 1000 * .5;
      if (!S.armed && Math.hypot(x - S.x0, y - S.y0) > 8) clearTimeout(S.timer);   // 真在拨：不再等 armed
    }
    S.lx = x; S.ly = y; S.lt = now;
  }
  const TAP_MS = 250, DBL_MS = 320;                    // 12-03 卡014 出生件: 轻触(未 armed·位移<8px·按住<TAP_MS)=上方弹设置中心; 12-04 Casey 规范②: 双击(两次轻触间隔<DBL_MS)=退回主界面
  let lastTapAt = -1e9;
  function up() {
    if (!S.drag) return;
    S.drag = false; clearTimeout(S.timer);
    if (!S.armed && Math.hypot(S.lx - S.x0, S.ly - S.y0) <= 8 && root.performance.now() - S.lt0 <= TAP_MS) {   // 轻触
      const now = root.performance.now(), dbl = (now - lastTapAt) <= DBL_MS; lastTapAt = now;
      const h = host();
      if (dbl) { lastTapAt = -1e9; if (h && h.double) h.double(); snd.da(); haptic('snap'); return; }   // 12-04 规范②: 双击=退回主界面(宿主走摁住收回同一条路; 盒态下宿主自忽略)
      if (h && h.tap) h.tap(); snd.da(); return;                                           // 单击=设置(Casey 12-02 七条④)
    }
    if (S.armed) {                                 // 松手=承诺：宿主推进（停在哪面进哪面·没扳=回原面）
      S.armed = false; const h = host(); if (h && h.release) h.release();
      snd.luo(); haptic('snap');
    }
  }
  /* 划过（桌面鼠标无按键掠过）：只给一角速度——玩具层面·无功能·无声 */
  function hover(x, y) {
    if (S.drag || mode() !== 'room') { S.hover.in = false; return; }
    const now = root.performance.now(), g = geo(), inside = Math.hypot(x - g.cx, y - g.cy) <= g.r * 1.6;
    if (inside && S.hover.in) {
      const dt = Math.max(8, now - S.hover.t);
      const vx = (x - S.hover.x) / dt * 1000, vy = (y - S.hover.y) / dt * 1000;   // px/s
      const cap = v => Math.max(-7, Math.min(7, v));
      S.vry = cap(S.vry * .4 + vx * .012); S.vrx = cap(S.vrx * .4 - vy * .012);
    }
    S.hover = { x, y, t: now, in: inside };
  }

  /* ── 物理步进（draw 每帧调；dt 毫秒） ───────────────────────────── */
  function step(dt, now) {
    const m = mode();
    if (m !== S.prevMode) {                         // 在场规则：大盒走小盒来（从下面升起）
      S.prevMode = m;
      if (m === 'room') { S.roomT0 = now; S.st = 'rising'; }
      else S.st = 'hidden';
    }
    if (S.st === 'hidden') return;
    if (S.st === 'rising') { S.rise = ease(Math.min(1, (now - S.roomT0) / 700)); if (S.rise >= 1) S.st = 'idle'; }
    else if (vf() > 0.02) S.rise = 1;
    S.bobK += ((S.armed || held()) ? 0 : 1 - S.bobK) * (1 - Math.exp(-dt / 260));   // 浮沉：常态浮着·armed 时稳住

    if (S.armed || held()) {
      /* 拨杆态：小盒是大盒的方向盘——姿态用**弹簧**回正到宿主相机（11-27 Casey 真机①：要「很快但可视」的转回正过程·轻微过冲一次·约 0.35s 停稳；
         初速=正在自转的速度(连·无断点)；最短路径 */
      const h = host(); const a = h && h.angles ? h.angles() : { cyaw: S.ry, cpitch: 0 };
      /* 相机→物体姿态映射（11-27 Casey 实测定本·与宿主挡位映射成对）：tRy=-cyaw·tRx=+cpitch。
      原理：大立方体=相机环绕·小立方体=物体自转——同一 Δcyaw 两者屏幕方向相反，故：
      左扳(挡位+1→cyaw 增大)需 ry 减小小盒表面才向左 ⇒ tRy=-cyaw；下扳(cpitch→-85°)需 rx 减小表面才向下 ⇒ tRx=+cpitch。
      口诀：手指、小盒表面、大画面，三者永远同向。两处符号成对，单改一个必反。 */
      const tRy = -a.cyaw, tRx = a.cpitch;
      const w0 = 2 * Math.PI / 0.44, z = 0.70, dts = Math.min(0.05, dt / 1000);   /* 11-27 Casey：调慢一倍(周期 220→440ms·约 0.7s 停稳) */
      const eY = wrapPi(S.ry - tRy), eX = S.rx - tRx;
      S.vry += (-2 * z * w0 * S.vry - w0 * w0 * eY) * dts;
      S.vrx += (-2 * z * w0 * S.vrx - w0 * w0 * eX) * dts;
      S.ry += S.vry * dts; S.rx += S.vrx * dts;
      return;
    }
    if (!S.drag) {
      S.vry = Math.max(-3, Math.min(3, S.vry));
      const k = Math.exp(-dt / FRICTION);           // 甩后摩擦：飞转一会儿
      S.vry *= k; S.vrx *= k;
      if (Math.abs(S.vry) < BASE_SPIN) S.vry += (BASE_SPIN - S.vry) * (1 - Math.exp(-dt / 600));   // 摩擦尽→回底速(慢慢回复)
      S.ry += S.vry * dt / 1000;
      S.rx += S.vrx * dt / 1000; S.rx += (0 - S.rx) * (1 - Math.exp(-dt / UPRIGHT));              // 浮着会自己站正
      if (Math.abs(S.vrx) < .05) S.vrx = 0;
    }
  }

  /* ── 绘制（帧尾叠加·屏幕坐标·CSS 像素） ───────────────────────────
     整体呼吸（11-27 Casey 定·六灯芯退役）：面色与光晕同一息(8s)微明微暗；armed 时整体高亮稳住。
     B 圆角玩具：倒角亮带(每面向内一圈)·线接圆角·2× 离屏超采样(月盘同法)——小尺寸下边线锐利无锯齿。 */
  const COL = { f: [240, 247, 246], glow: '236,204,128' };   // 11-27 晶体：月白(略冷)·光晕暖藤黄
  let OC = null;   // 离屏超采样画布(懒建)

  const SS = 2;    // 超采样倍率

  function drawCube(ctx, cx, cy, r, ry, rx, glowA, armK, now) {
    /* 晶体画法（11-27 Casey 五轮·原则：简单·不喧宾夺主）：一个立方体——
       ⓪整体自发光(外边界暖光·随呼吸·无灯芯) ①背面先画(淡)·透见后棱=晶莹(透) ②正面半透明月白 ③受光棱一道窄高光=剔透 ④棱线极淡。
       不套娃(无倒角内圈)·不堆饰(无糖粒)·外晕收敛。 */
    const cy_ = Math.cos(ry), sy = Math.sin(ry), cx_ = Math.cos(rx), sx = Math.sin(rx);
    const rot = (x, y, z) => {   // 先绕竖轴 ry，再绕横轴 rx
      const x1 = x * cy_ + z * sy, z1 = -x * sy + z * cy_;
      return [x1, y * cx_ - z1 * sx, y * sx + z1 * cx_];
    };
    const P = v => { const q = rot(v[0], v[1], v[2]); const per = 1 / (1 - q[2] * 0.16); return [q[0] * r * per, q[1] * r * per, q[2], per]; };
    const V = {}; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V[[x, y, z].join(',')] = P([x, y, z]);
    const F = [   // 六面：法线·四角(外看逆时针)
      { n: [0, 0, 1], v: [[1, 1, 1], [-1, 1, 1], [-1, -1, 1], [1, -1, 1]] },
      { n: [0, 0, -1], v: [[-1, 1, -1], [1, 1, -1], [1, -1, -1], [-1, -1, -1]] },
      { n: [1, 0, 0], v: [[1, 1, -1], [1, 1, 1], [1, -1, 1], [1, -1, -1]] },
      { n: [-1, 0, 0], v: [[-1, 1, 1], [-1, 1, -1], [-1, -1, -1], [-1, -1, 1]] },
      { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
      { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
    ];
    const L = [-0.45, -0.6, 0.66];  // 光从左上来
    const tB = (now % 8000) / 8000;                     // 呼吸：与六灯同一节律(8s 一息·统一时间源)
    const breath = 0.5 - 0.5 * Math.cos(tB * Math.PI * 2);

    /* 离屏超采样：以 (0,0) 为心画·再整体贴回屏幕——边线锐利(月盘同法) */
    const half = r * 3.5, px = Math.ceil(half * 2 * SS);
    if (!OC) OC = root.document.createElement('canvas');
    if (OC.width !== px) { OC.width = px; OC.height = px; }
    const g = OC.getContext('2d');
    g.setTransform(SS, 0, 0, SS, half * SS, half * SS);
    g.clearRect(-half, -half, half * 2, half * 2);

    if (armK > .02) {   // armed：一圈极淡的细环=「松动」的提示
      g.save(); g.strokeStyle = 'rgba(236,204,128,' + (armK * .28).toFixed(3) + ')'; g.lineWidth = 1;
      g.beginPath(); g.arc(0, 0, r * 1.9, 0, Math.PI * 2); g.stroke(); g.restore();
    }
    /* 六面全画：远的先画(背面淡·透见后棱)→近的后画(正面半透明) */
    const faces = [];
    for (const f of F) { const n = rot(f.n[0], f.n[1], f.n[2]); let d = 0; for (const k of f.v) d += V[k.join(',')][2]; faces.push({ f, n, d: d / 4 }); }
    faces.sort((a, b) => a.d - b.d);
    const brK = .30 * (breath - .5) * (1 - armK);          // 整体呼吸：面色透明度 ±15%(峰峰 30%)·armed 稳住
    /* 整体自发光（11-27 Casey 六轮：去掉灯芯·光芒不来自一点·整个晶体自己发亮）：
       正面并集的外边界描一圈暖光 + shadowBlur——光从形体边缘晕出·随呼吸起伏；面色 alpha 呼吸(下)是它的另一半 */
    {
      const ek = new Map();
      for (const { f, n } of faces) { if (n[2] <= 0.02) continue; for (let i = 0; i < 4; i++) { const a = f.v[i].join(','), b = f.v[(i + 1) % 4].join(','), k = a < b ? a + '|' + b : b + '|' + a; ek.set(k, (ek.get(k) || 0) + 1); } }
      g.save();
      g.shadowColor = 'rgba(' + COL.glow + ',' + Math.min(1, glowA * 1.3).toFixed(3) + ')';
      g.shadowBlur = r * (.7 + .6 * breath) * SS;            // 离屏是 SS 倍·模糊半径同步放大
      g.strokeStyle = 'rgba(' + COL.glow + ',' + Math.min(1, glowA).toFixed(3) + ')';
      g.lineWidth = Math.max(1.5, r * .07); g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath();
      for (const [k, c] of ek) { if (c !== 1) continue; const p = k.split('|'), pa = V[p[0]], pb = V[p[1]]; g.moveTo(pa[0], pa[1]); g.lineTo(pb[0], pb[1]); }
      g.stroke(); g.restore();
    }
    for (const { f, n } of faces) {
      const front = n[2] > 0.02;
      const ndl = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      const pts = f.v.map(k => V[k.join(',')]);
      const path = () => { g.beginPath(); pts.forEach((p, i) => { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); };
      if (!front) {                                          // 背面：淡·棱更淡——晶莹=透见后面的棱
        path(); g.fillStyle = 'rgba(240,247,246,' + (.09 + .08 * ndl).toFixed(3) + ')'; g.fill();
        path(); g.strokeStyle = 'rgba(70,64,58,.11)'; g.lineWidth = 1; g.lineJoin = 'round'; g.stroke();
        continue;
      }
      path(); g.fillStyle = 'rgba(' + COL.f.join(',') + ',' + Math.min(.92, .60 + .20 * ndl + armK * .16 + brK).toFixed(3) + ')'; g.fill();
      if (ndl > .55) {                                       // 受光棱高光：该面四边中最靠光源(左上)的两条——剔透
        const edges = pts.map((p, i) => { const q = pts[(i + 1) % 4]; return [p, q, ((p[0] + q[0]) / 2) * .6 + (p[1] + q[1]) / 2]; });
        edges.sort((e1, e2) => e1[2] - e2[2]);
        g.save(); g.strokeStyle = 'rgba(255,255,252,' + (.26 + .22 * ndl).toFixed(3) + ')'; g.lineWidth = Math.max(1, r * .06); g.lineCap = 'round'; g.lineJoin = 'round';
        for (let e = 0; e < 2; e++) { g.beginPath(); g.moveTo(edges[e][0][0], edges[e][0][1]); g.lineTo(edges[e][1][0], edges[e][1][1]); g.stroke(); }
        g.restore();
      }
      path(); g.strokeStyle = 'rgba(70,64,58,' + (.22 + armK * .18) + ')'; g.lineWidth = Math.max(1, r * .045); g.lineJoin = 'round'; g.stroke();
    }
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(OC, cx - half, cy - half, half * 2, half * 2); ctx.restore();
  }
  let lastDraw = 0;
  function draw(ctx, now) {
    if (!ON) return;
    const dt = lastDraw ? Math.min(50, now - lastDraw) : 16; lastDraw = now;
    step(dt, now);                                   /* 物理步进挂在这里：宿主每帧帧尾调一次 draw 即可 */
    if (S.st === 'hidden') return;
    const g = geo();
    const tB = (now % 8000) / 8000;                                     // 呼吸：与六灯同一节律(8s 一息·统一时间源)
    const breath = 0.5 - 0.5 * Math.cos(tB * Math.PI * 2);
    const armK = (S.armed || held()) ? 1 : 0;
    const rise = S.st === 'rising' ? S.rise : 1;
    const bob = Math.sin(tB * Math.PI * 2) * 1.5 * S.bobK * rise;       // D·体量：轻轻浮沉(8s 一息·1.5px)·armed 时稳住
    ctx.save();
    ctx.globalAlpha = rise;
    /* 方糖·落影：纸上一枚淡椭圆影(白糖与宣纸同色·靠影子立住"浮在这张纸上")——随浮沉微变·松动(armed)时淡去 */
    ctx.save(); ctx.globalAlpha = rise * (1 - vf() * .7);
    ctx.fillStyle = 'rgba(70,60,45,.10)'; ctx.beginPath();
    ctx.ellipse(g.cx, g.cy + g.r * 1.55 - bob * .5, g.r * 1.05 * (1 - bob / 9), g.r * .30, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawCube(ctx, g.cx, g.cy + (1 - rise) * g.r * 3.2 + bob, g.r * (1 + .03 * (breath - .5) * (1 - armK)), S.ry, S.rx, (0.08 + 0.24 * breath) * (1 - vf() * .3), armK, now);   /* 呼吸 30%: 光晕 .08→.32·体 ±1.5% */
    ctx.restore();
  }

  /* ── 桌面「划过」：鼠标掠过也拨得动它（手机无悬停·走 down/move 的「被摁着走」） ── */
  if (ON && root.addEventListener) root.addEventListener('mousemove', e => { if (!e.buttons) hover(e.clientX, e.clientY); }, { passive: true });

  DIAL.lastTap = () => lastTapAt;   // 探针读
  DIAL.top = () => { const g = geo(); return g.cy - g.r * 1.8; };   // 边界(12-03 Casey「给小六面体设置一个边界」): 立方体顶角最高到中心上方 r×1.73·再留一线——面内内容(卡等)的地脚不得越过这条线
  DIAL.hit = hit; DIAL.down = down; DIAL.move = move; DIAL.up = up; DIAL.active = active; DIAL.step = step; DIAL.draw = draw; DIAL.geo = geo;
  DIAL.state = () => ({ st: S.st, armed: S.armed, drag: S.drag, ry: +S.ry.toFixed(3), rx: +S.rx.toFixed(3), rise: +S.rise.toFixed(3) });
  root.RushiDial = DIAL;
})(typeof window !== 'undefined' ? window : this);
