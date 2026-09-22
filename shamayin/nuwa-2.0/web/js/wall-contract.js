/* ═══════════════════════════════════════════════════════════
   wall-contract.js — 契约壁(R1 架构拆分 2026-09-21)
   叩壁书写闭环: 涟漪→签(尺规定位)→落墨→通道注入→呼吸句换新。
   存档走 RSStore(版本化); 三通道系统 v0.14 深化。
   ═══════════════════════════════════════════════════════════ */
(function () {
  const FRONT = RS.FRONT;
  const STILL = RS.STILL;
  const frontFace = document.querySelector('.face.front');
  const frontInner = RSBox.inners[FRONT];
  const slipwrap = document.getElementById('slipwrap');
  const slipInput = document.getElementById('slipInput');
  const stamp = document.getElementById('stamp');
  const breathText = document.getElementById('breathText');

  let slipOpen = false, slipPos = { gx: 0, gy: 0 }, slipGen = 0, flowGen = 0;

  const getA = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a'));
  const projS = () => RSBox.P_WALL() / (RSBox.P_WALL() + getA() / 2);

  (function initBreath() {
    const m = RSStore.loadMarks();
    breathText.textContent = m.length ? m[m.length - 1].text : RS.FACE_DATA.contract.breathDefault;
  })();

  function wallXY(sx, sy, faceIdx) {   // 屏幕点 → 指定面墙坐标(计入该面 pan/zoom; 面中心=a/2)
    // 中心: 钉定模式用钉定视口中心(测试), 生产用真实窗口中心——防映射错位(9-22 终端点不开病根)
    const s = projS(), st = RSBox.wstate[faceIdx === undefined ? FRONT : faceIdx], a2 = getA() / 2;
    const cx = RS.TESTPIN ? RS.BASE_W / 2 : window.innerWidth / 2;
    const cy = RS.TESTPIN ? RS.BASE_H / 2 : window.innerHeight / 2;
    return {
      x: ((sx - cx) / s - st.x) / st.s + a2,
      y: ((sy - cy) / s - st.y) / st.s + a2
    };
  }

  function ripple(lx, ly) {   // 叩点涟漪: 三环, 半径比 φ⁻²:φ⁻¹:1, 间隔 0.3/0.5/0.8s
    const unit = getA() / 3;
    const box = document.createElement('div');
    box.className = 'ripple';
    box.style.left = lx + 'px'; box.style.top = ly + 'px';
    [0.146, 0.236, 0.382].forEach((k, i) => {
      const el = document.createElement('i');
      el.style.width = el.style.height = (unit * k * 2) + 'px';
      el.style.animationDelay = [0.3, 0.5, 0.8][i] + 's';
      box.appendChild(el);
    });
    frontInner.appendChild(box);
    setTimeout(() => box.remove(), 2600);
  }

  function knockWall(sx, sy) {
    const p = wallXY(sx, sy);
    if (!STILL) ripple(p.x, p.y);
    knockStreak++;                              // 联动D: 连叩三次→天花板光斑微亮(房间在呼吸)
    clearTimeout(knockResetTimer);
    knockResetTimer = setTimeout(function () { knockStreak = 0; }, 2500);   // 2.5s 内没再叩重新数
    if (knockStreak >= 3) { knockStreak = 0; ceilGlowPulse(); }
    const gen = ++slipGen;
    if (STILL) openSlip(p.x, p.y);
    else setTimeout(() => { if (gen === slipGen) openSlip(p.x, p.y); }, 240);
  }

  let knockStreak = 0;
  let knockResetTimer = null;

  function horizonEcho() {                      // 联动A: 阳台面地平线亮一下(1.8s 后退去)
    const el = document.getElementById('hzEcho');
    if (!el) return;
    el.style.opacity = '1';
    setTimeout(function () { el.style.opacity = '0'; }, 1800);
  }

  function ceilGlowPulse() {                    // 联动D: 天花板光斑亮 2.4s(房间呼吸了一口)
    const el = document.getElementById('ceilGlow');
    if (!el) return;
    el.classList.add('on');
    setTimeout(function () { el.classList.remove('on'); }, 2400);
  }

  function openSlip(lx, ly) {
    closeSlip();
    flowGen++;
    const a = getA(), unit = a / 3, s = projS();
    const W = window.innerWidth, H = window.innerHeight;
    let best = null;                             // snap: 最近可见 unit 网格交点(方的秩序)
    for (let k = 0; k <= 3; k++) for (let j = 0; j <= 3; j++) {
      const gx = k * unit, gy = j * unit;
      const px = W / 2 + (gx - a / 2) * s, py = H / 2 + (gy - a / 2) * s;
      if (px < W * 0.08 || px > W * 0.92 || py < H * 0.12 || py > H * 0.90) continue;
      const d = Math.hypot(gx - lx, gy - ly);
      if (!best || d < best.d) best = { gx: gx, gy: gy, d: d };
    }
    // 圆规的腿有跨距: 交点在 unit×φ⁻¹ 内才吸附; 跨距外签落叩点(圆的任意性)
    slipPos = (best && best.d <= unit * 0.618) ? { gx: best.gx, gy: best.gy } : { gx: lx, gy: ly };
    const L = Math.hypot(slipPos.gx - lx, slipPos.gy - ly);
    if (L > 4) {                                 // 定位线(圆规的腿): 叩点 → 签心
      const g = document.createElement('div');
      g.className = 'guide';
      g.style.left = lx + 'px'; g.style.top = ly + 'px';
      g.style.width = L + 'px';
      g.style.setProperty('--ga', Math.atan2(slipPos.gy - ly, slipPos.gx - lx) + 'rad');
      frontInner.appendChild(g);
      requestAnimationFrame(() => g.classList.add('drawn'));
      if (!STILL) setTimeout(() => { if (g.parentNode) g.style.opacity = 0; }, 1400);
    }
    slipwrap.style.left = slipPos.gx + 'px';
    slipwrap.style.top = slipPos.gy + 'px';
    slipwrap.hidden = false;
    void slipwrap.offsetWidth;                   // 强制落定: display 先行, 过渡才触发(9-22 评审; 同终端)
    slipwrap.classList.add('open');
    frontFace.classList.add('drawing');
    slipOpen = true;
    if (!STILL) setTimeout(() => { if (slipOpen) slipInput.focus({ preventScroll: true }); }, 320);
  }

  function closeSlip() {
    slipGen++;
    slipOpen = false;
    slipwrap.classList.remove('open');
    frontFace.classList.remove('drawing');
    const g = frontInner.querySelector('.guide'); if (g) g.remove();
    slipInput.blur();
    setTimeout(() => { if (!slipOpen) slipwrap.hidden = true; }, 300);
  }

  function commitSlip() {
    if (!slipOpen) return;
    const text = slipInput.value.trim();
    if (!text) { closeSlip(); return; }          // 空叩不落
    RSStore.saveMark(text);
    horizonEcho();                               // 联动A: 落墨→阳台面地平线微亮(世界在回应)
    slipOpen = false;
    stamp.classList.add('sealed');
    const gen = ++flowGen;
    setTimeout(() => {
      stamp.classList.remove('sealed');
      if (gen !== flowGen) return;
      slipwrap.classList.remove('open');
      slipwrap.hidden = true;
      slipInput.value = '';
      frontFace.classList.remove('drawing');
      const g = frontInner.querySelector('.guide'); if (g) g.remove();
      startFlow(text, slipPos, gen);
    }, 560);
  }
  stamp.addEventListener('click', (e) => { e.stopPropagation(); commitSlip(); });

  function startFlow(text, from, gen) {          // 注入: 签位→通道(61.8%φ线)→流走→呼吸句换新
    const a = getA(), unit = a / 3;
    const bandY = a * 0.618, bandH = unit * 0.382;
    const ch = document.createElement('div');
    ch.className = 'channel on';
    ch.style.top = (bandY - bandH / 2) + 'px'; ch.style.height = bandH + 'px';
    const ft = document.createElement('div');
    ft.className = 'flowtext'; ft.textContent = text;
    ft.style.left = from.gx + 'px'; ft.style.top = from.gy + 'px'; ft.style.opacity = '0';
    frontInner.appendChild(ch); frontInner.appendChild(ft);
    if (STILL) { ft.style.top = bandY + 'px'; ft.style.opacity = '0.92'; return; }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ft.style.transition = 'top .8s cubic-bezier(.4,0,.2,1), opacity .4s ease';
      ft.style.opacity = '0.92';
      ft.style.top = bandY + 'px';
    }));
    setTimeout(() => {
      if (gen !== flowGen) { ft.remove(); ch.remove(); return; }
      const toRight = from.gx < a / 2;
      ft.style.transition = 'left 3.2s linear, opacity 1s ease';
      ft.style.left = (toRight ? a * 1.18 : -a * 0.18 - text.length * a * 0.0253) + 'px';
      setTimeout(() => { ft.style.opacity = '0'; }, 2200);
    }, 900);
    setTimeout(() => {
      ft.remove(); ch.classList.remove('on');
      setTimeout(() => ch.remove(), 460);
      breathText.style.opacity = '0';
      setTimeout(() => { breathText.textContent = text; breathText.style.opacity = '1'; }, 620);
    }, 900 + 3400);
    // R3: 落墨注入后, 三通道循环接管(新句进入轮换)
    setTimeout(function () { if (gen === flowGen) runChannels(); }, 900 + 3400 + 1200);
  }

  /* ═══ 三通道系统(R3, 2026-08-14 规范) ═══
     每轮随机激活 3 条轨道(横/竖从 φ 点阵取), 贯通全壁; 文字注入→注满→流动→
     流完循环; 第一条显最新留痕, 其余随机选历史; 无留痕时不启动。 */
  const CH = RS.FACE_DATA.contract.channels;
  let chTimer = null, chRound = 0;

  function buildTracks() {                     // 一次性建十条轨道线(5位×横竖)
    if (frontInner.querySelectorAll('.trackline').length) return;
    CH.tracks.forEach(function (t) {
      const h = document.createElement('div');
      h.className = 'trackline h'; h.dataset.pos = t;
      h.style.top = 'calc(var(--a) * ' + t + ')';
      frontInner.appendChild(h);
      const v = document.createElement('div');
      v.className = 'trackline v'; v.dataset.pos = t;
      v.style.left = 'calc(var(--a) * ' + t + ')';
      frontInner.appendChild(v);
    });
  }

  function pickTracks() {                      // 随机取 3 条(不同轨道位, 避免十字重叠)
    const pool = [];
    CH.tracks.forEach(function (t) {
      pool.push({ pos: t, dir: 'h' });
      pool.push({ pos: t, dir: 'v' });
    });
    const picked = [];
    while (picked.length < CH.count && pool.length) {
      const i = Math.floor(Math.random() * pool.length);
      const c = pool.splice(i, 1)[0];
      for (let k = pool.length - 1; k >= 0; k--) if (pool[k].pos === c.pos) pool.splice(k, 1);
      picked.push(c);
    }
    return picked;
  }

  function spawnWord(mk, mark) {               // 一条文字沿轨道流动一趟(注入→注满→流动→流完)
    // 性能(v0.14.5): 位移走 transform(合成器), 不用 left/top(主线程布局每帧跑)
    const a = getA();
    const el = document.createElement('div');
    el.className = 'chtext ' + mk.dir;
    el.textContent = mark.text;
    const len = mark.text.length * a * 0.0253 + a * 0.06;
    if (mk.dir === 'h') {
      el.style.top = 'calc(var(--a) * ' + mk.pos + ')';
      el.style.left = '0';
      const toRight = Math.random() < 0.5;
      const x0 = toRight ? -len : a;
      const x1 = toRight ? a : -len;
      el.style.transform = 'translate(' + x0 + 'px, -50%)';
      el.style.transition = 'transform ' + CH.traverseMs + 'ms linear, opacity 1.6s ease';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.style.opacity = '0.88';
        el.style.transform = 'translate(' + x1 + 'px, -50%)';
      }));
    } else {
      el.style.left = 'calc(var(--a) * ' + mk.pos + ')';
      el.style.top = '0';
      const downward = Math.random() < 0.5;
      const y0 = downward ? -len : a;
      const y1 = downward ? a : -len;
      el.style.transform = 'translate(-50%, ' + y0 + 'px)';
      el.style.transition = 'transform ' + CH.traverseMs + 'ms linear, opacity 1.6s ease';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.style.opacity = '0.88';
        el.style.transform = 'translate(-50%, ' + y1 + 'px)';
      }));
    }
    setTimeout(() => { el.style.opacity = '0'; }, CH.traverseMs - 1800);
    frontInner.appendChild(el);
    setTimeout(() => el.remove(), CH.traverseMs + 200);
  }

  function runChannels() {                     // 一轮: 随机 3 轨道 → 各流一趟 → 歇 → 下一轮
    clearTimeout(chTimer);
    if (document.hidden) { chTimer = setTimeout(runChannels, 4000); return; }   // 页面隐藏暂停
    chRound++;
    const gen = chRound;
    const marks = RSStore.loadMarks();
    if (!marks.length) return;                  // 无留痕不启动(空墙不预支存在感)
    document.body.classList.add('hasmarks');
    buildTracks();
    const picked = pickTracks();
    frontInner.querySelectorAll('.trackline').forEach(function (t) { t.classList.remove('active'); });
    picked.forEach(function (mk) {
      frontInner.querySelectorAll('.trackline').forEach(function (t) {
        if (parseFloat(t.dataset.pos) === mk.pos && t.classList.contains(mk.dir)) t.classList.add('active');
      });
    });
    const latest = marks[marks.length - 1];
    spawnWord(picked[0], latest);               // 第一条: 最新留痕
    const others = marks.filter(function (m) { return m.text !== latest.text; });
    for (let i = 1; i < picked.length; i++) {
      (function (mk) {
        const m = others.length ? others[Math.floor(Math.random() * others.length)] : latest;
        setTimeout(function () { if (gen === chRound) spawnWord(mk, m); }, 200 + i * 350);
      })(picked[i]);
    }
    chTimer = setTimeout(function () { if (gen === chRound) runChannels(); },
      CH.traverseMs + CH.gapMs);
  }

  // 启动: 有留痕即开始(开屏呼吸句先站稳 1.8s)
  if (RSStore.loadMarks().length && !STILL) {
    setTimeout(runChannels, 1800);
  }

  window.RSContract = {
    knockWall: knockWall,
    wallXY: wallXY,
    get slipOpen() { return slipOpen; },
    closeSlip: closeSlip,
    commitSlip: commitSlip,
    get slipInput() { return slipInput; },
    runChannels: runChannels
  };
})();
