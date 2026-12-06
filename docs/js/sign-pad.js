/* ═══════════════════════════════════════════════════════════════════════════
   sign-pad.js — 署名签字版（12-04 Casey 定 · 灯语墙署名区）
   ─────────────────────────────────────────────────────────────────────────
   Casey 的话：「署名区可以弹出一个小签字版，支持手写签名，下方可以准备一排印章（用户可能不止一枚印章），
   选择印章并拖动到名字上，完成盖章动作。也可以不签字，直接盖章，章是如是必须的内容。」
   · 结构: 上半=手写区(canvas·笔迹格式与素面同: 点[x,y,w]·归一 0..1)·下半=一排印章(可多枚·「+」新建)
   · 盖章: 选章拖到署名处(手写区)=落章; 松手在区外=回弹
   · 章是必须: 无章 → canSend 拒(卡抖一下·灯红); 发出走第 5 步(纸向上推)·按住印章投递已退役
   · 数据: 签名笔迹 card.art.sign( strokes[] )·印章 card.stamps[{kind:'seal', sid, pos:[x,y], at, by}]
          印章库 localStorage rushi.seals.v1 = [{id, name, glyph, shape:'round'|'square'}]
   · 本模块只管签字版的 DOM 与笔迹采集; 卡的真相源仍是 wall-lamp 的 ART.store(通过回调写回)
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const KEY = 'rushi.seals.v1';
  const CSS_ID = 'rsSignPadCss';
  const CSS = [
    /* 签字版: 写层内·纸下缘升起(与工具条同一种缓起缓停观感) */
    '#rsSignPad{position:fixed;left:0;top:0;width:min(460px,92vw);background:var(--lw-paper-hi-97);border:1px solid var(--lw-ink3-35);border-radius:3px;box-shadow:0 6px 24px var(--lw-shadow-2b);padding:12px 12px 10px;display:none;z-index:9;transition:opacity .3s}',   /* 12-04 五图返工: 签字版贴卡落款区——位置由 place(anchor) 每帧算(竖屏在下·横屏在右·自动避让) */
    '#rsSignPad.on{display:block;animation:rsPadIn .3s ease-out both}',
    '@keyframes rsPadIn{from{opacity:0}to{opacity:1}}',
    '.rsPadTitle{font:10px/1 Consolas,monospace;letter-spacing:.3em;color:var(--lw-ink3);margin-bottom:6px;display:flex;justify-content:space-between}',
    '.rsPadTitle i{font-style:normal;cursor:pointer;opacity:.6;margin-left:14px;touch-action:manipulation}',
    '.rsPadTitle i:hover{opacity:1;color:var(--lw-seal)}',
    '#rsSignPad.compact .rsPadTitle{display:flex;margin-bottom:5px}',   /* 12-06 修(Casey: 没看到撤一笔/重置): 紧凑模式原先整条标题栏 display:none, 按钮跟着一起没了(旧「清笔」也从未露过)——只藏标题文字, 按钮露出 */
    '#rsSignPad.compact .rsPadTitle>span:first-child{display:none}',
    '.rsPadInk{position:relative;height:72px;border:1px dashed var(--lw-ink3-35);border-radius:2px;background:var(--lw-paper-hi-96);overflow:hidden}',
    '.rsPadInk canvas{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none}',
    '.rsSeal{touch-action:none}',   /* 12-06 修(Casey: 章拖不上去): 手机浏览器会把手势抢去滚动/选中→指针被抓走→松手事件丢; 禁默认手势 */
    '.rsPadInk .rsPadPh{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font:11px/1 Consolas,monospace;letter-spacing:.28em;color:var(--lw-ink4);pointer-events:none}',
    '.rsPadSeals{display:flex;gap:10px;align-items:center;margin-top:8px;overflow-x:auto;padding:2px 2px 12px}',
    '#rsSignPad.compact{padding:8px 8px 6px}',
    '#rsSignPad.compact .rsPadInk{height:120px}',   /* 12-06 Casey(手写板太小不容易写): 56→120; 卡上显示区不变 */
    '#rsSignPad.compact .rsPadSeals{margin-top:6px;padding-bottom:10px}',
    '.rsSeal{flex:0 0 auto;width:40px;height:40px;border-radius:3px;position:relative;cursor:grab;user-select:none;display:flex;align-items:center;justify-content:center;background:var(--lw-paper-hi-96);border:1px solid var(--lw-ink3-0)}',
    '.rsSeal .rsSealInk{width:30px;height:30px;border-radius:50%;background:var(--lw-seal);color:var(--lw-paper-hi-97);display:flex;align-items:center;justify-content:center;font:13px/1 "Songti SC","STSong","SimSun",serif;box-shadow:inset 0 0 0 1.5px var(--lw-paper-hi-97),inset 0 0 0 3px var(--lw-seal);transform:rotate(-6deg)}',
    '.rsSeal[data-shape="square"] .rsSealInk{border-radius:3px;transform:rotate(3deg)}',
    '.rsSeal.on{background:var(--lw-seal-06);border-color:var(--lw-seal-60)}',
    '.rsSeal small{position:absolute;left:0;right:0;bottom:-14px;text-align:center;font:9px/1 Consolas,monospace;letter-spacing:.1em;color:var(--lw-ink3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rsSeal.rsAdd{border-style:dashed;color:var(--lw-ink3);font:18px/1 Consolas,monospace}',
    '.rsPadGhost{position:fixed;pointer-events:none;z-index:9;width:44px;height:44px;margin:-22px 0 0 -22px;display:none}',
    '.rsPadGhost.on{display:block}',
    '.rsPadGhost .rsSealInk{width:44px;height:44px;border-radius:50%;background:var(--lw-seal);color:var(--lw-paper-hi-97);display:flex;align-items:center;justify-content:center;font:16px/1 "Songti SC","STSong","SimSun",serif;box-shadow:inset 0 0 0 2px var(--lw-paper-hi-97),inset 0 0 0 4px var(--lw-seal);opacity:.85;transform:rotate(-6deg)}'
  ].join('\n');
  const P = root.RSPAL;
  /* ── 印章库 ── */
  function loadSeals() { try { const a = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(a) && a.length) return a; } catch (e) {} return [{ id: 's_rushi', name: '如是', glyph: '如', shape: 'round', born: 1 }]; }
  function saveSeals(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  /* ── 模块状态 ── */
  const S = { el: null, ink: null, g: null, ghost: null, seals: loadSeals(), card: null, onChange: null, cur: null, sign: [], dragging: null, dpr: 1, anchor: null, screen: null };
  function ensure() {
    if (S.el) return S.el;
    if (!document.getElementById(CSS_ID)) { const st = document.createElement('style'); st.id = CSS_ID; st.textContent = CSS; document.head.appendChild(st); }
    const el = document.createElement('div'); el.id = 'rsSignPad';
    el.innerHTML = '<div class="rsPadTitle"><span>签 名 · 盖 章</span><span><i data-act="undo">撤一笔</i><i data-act="clear">重置</i></span></div>'   /* 12-06 Casey: 字和印都要能重来——撤一笔(只退最后一笔) + 重置(字与印一起清) */
      + '<div class="rsPadInk"><canvas></canvas><div class="rsPadPh">在此签名 · 或把章拖到这里</div></div>'
      + '<div class="rsPadSeals"></div>';
    document.body.appendChild(el); S.el = el;
    S.ink = el.querySelector('.rsPadInk'); S.g = el.querySelector('canvas'); S.ghost = null;
    S.g.addEventListener('pointerdown', inkDown, { passive: false });
    S.g.addEventListener('pointermove', inkMove, { passive: false });
    S.g.addEventListener('pointerup', inkUp); S.g.addEventListener('pointercancel', inkUp);
    el.querySelector('[data-act="clear"]').addEventListener('click', function (e) { e.stopPropagation(); S.sign = []; if (S.card) { S.card.art.sign = []; S.card.stamps = []; S.card.signed = false; } redraw(); emit(); });   /* 重置=字与印一起清 */
    el.querySelector('[data-act="undo"]').addEventListener('click', function (e) { e.stopPropagation(); if (!S.sign.length) return; S.sign.pop(); if (S.card) S.card.art.sign = S.sign; redraw(); emit(); });   /* 撤一笔=只退最后一笔 */
    renderSeals();
    return el;
  }
  function renderSeals() {
    const box = S.el.querySelector('.rsPadSeals'); box.innerHTML = '';
    S.seals.forEach(function (s) {
      const d = document.createElement('div'); d.className = 'rsSeal'; d.dataset.sid = s.id; d.dataset.shape = s.shape || 'round';
      d.innerHTML = '<div class="rsSealInk">' + (s.glyph || '印') + '</div><small>' + (s.name || '') + '</small>';
      d.addEventListener('pointerdown', function (e) { sealDragStart(e, s, d); });
      box.appendChild(d);
    });
    const add = document.createElement('div'); add.className = 'rsSeal rsAdd'; add.textContent = '+'; add.title = '新建一枚章';
    add.addEventListener('click', function (e) { e.stopPropagation(); addSeal(); });
    box.appendChild(add);
  }
  function addSeal() {                                   /* 出生期: 新章=方印·字取用户名首字或「印」; 刻章编辑器留给长大后 */
    const name = (S.card && S.card.from && S.card.from !== 'me' && S.card.from !== 'rushi') ? S.card.from : '印';
    const s = { id: 's_' + Date.now().toString(36), name: name, glyph: name.slice(0, 1), shape: 'square', born: Date.now() };
    S.seals.push(s); saveSeals(S.seals); renderSeals();
  }
  /* ── 手写 ── */
  function inkPt(e) { const r = S.g.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), .012]; }
  function inkDown(e) { e.preventDefault(); e.stopPropagation(); try { S.g.setPointerCapture(e.pointerId); } catch (err) {} if (S.g.width !== inkSize()[0] || S.g.height !== inkSize()[1]) { redraw(); } S.cur = { pts: [inkPt(e)], c: 'ink1' }; S.el.querySelector('.rsPadPh').style.display = 'none'; }   /* 12-06 修(Casey: 笔迹偏左上): 画布像素尺寸只在整张重画时更新——落笔前发现尺寸不符先量一次, 否则按旧尺寸画 */
  function inkMove(e) { if (!S.cur) return; e.preventDefault(); const p = inkPt(e); const l = S.cur.pts[S.cur.pts.length - 1]; if (Math.hypot((p[0] - l[0]) * 300, (p[1] - l[1]) * 100) < 1.2) return; S.cur.pts.push(p); redrawSeg(S.cur.pts.length - 1); }
  function inkUp(e) { if (!S.cur) return; const s = S.cur; S.cur = null; if (s.pts.length < 2) return; if (s.pts.length >= 4) { s.pts[0][2] *= .45; s.pts[1][2] *= .75; s.pts[s.pts.length - 1][2] *= .45; s.pts[s.pts.length - 2][2] *= .75; } S.sign.push(s); if (S.card) { S.card.art.sign = S.sign; } redraw(); emit(); }
  /* ── 画 ── */
  function inkSize() { const r = S.ink.getBoundingClientRect(); return [Math.max(1, Math.round(r.width * S.dpr)), Math.max(1, Math.round(r.height * S.dpr))]; }   /* 12-06 修(Casey: 笔迹偏左上): 画布像素尺寸=手写区屏幕矩形×dpr; 原用 clientWidth 在手机缩放下量错(176 宽量成 348) */
  function X(u) { return u * S.g.width; } function Y(t) { return t * S.g.height; }   /* 12-06 根因修(Casey: 笔迹偏左上·与触控不重合): 画布已按 dpr 放大·ctx 未 scale, 原再除 dpr → DPR>1 时笔迹落在左上四分之一; 画布像素=归一化×画布尺寸, 线宽/章径本就带 dpr */
  function drawStroke(g, s) { const pts = s.pts; g.strokeStyle = '#2a2622'; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i]; g.lineWidth = Math.max(1, p0[2] * 300 * S.dpr); g.beginPath(); if (i === 1) { g.moveTo(X(p0[0]), Y(p0[1])); g.lineTo(X(p1[0]), Y(p1[1])); } else { const pm = pts[i - 2]; g.moveTo((X(pm[0]) + X(p0[0])) / 2, (Y(pm[1]) + Y(p0[1])) / 2); g.quadraticCurveTo(X(p0[0]), Y(p0[1]), (X(p0[0]) + X(p1[0])) / 2, (Y(p0[1]) + Y(p1[1])) / 2); } g.stroke(); } }
  function redraw() { const sz = inkSize(); S.g.width = sz[0]; S.g.height = sz[1]; const g = S.g.getContext('2d'); g.clearRect(0, 0, S.g.width, S.g.height); S.sign.forEach(function (s) { drawStroke(g, s); }); drawStamps(g); }
  function redrawSeg(i) { const g = S.g.getContext('2d'); if (i >= 1) { const pts = S.cur.pts; drawStroke(g, { pts: pts.slice(Math.max(0, i - 2), i + 1) }); } }
  function drawStamps(g) {                                   /* 已落的章画在手写区(按 pos) */
    const card = S.card; if (!card) return; (card.stamps || []).forEach(function (st) { if (!st.pos) return; const s = S.seals.filter(function (x) { return x.id === st.sid; })[0] || S.seals[0]; const r = 17 * S.dpr, cx = X(st.pos[0]), cy = Y(st.pos[1]); g.save(); g.translate(cx, cy); g.rotate(((((card.id || 1) * 37 + (st.at || 0)) % 13) - 6) * Math.PI / 180); g.globalAlpha = .92; g.fillStyle = '#E93D15'; g.beginPath(); if ((s.shape || 'round') === 'square') g.rect(-r, -r, r * 2, r * 2); else g.arc(0, 0, r, 0, 6.2832); g.fill(); g.strokeStyle = 'rgba(236,234,226,.85)'; g.lineWidth = Math.max(1, r * .09); g.beginPath(); if ((s.shape || 'round') === 'square') g.strokeRect(-r * .74, -r * .74, r * 1.48, r * 1.48); else g.arc(0, 0, r * .74, 0, 6.2832); g.stroke(); g.fillStyle = 'rgba(236,234,226,.95)'; g.font = Math.round(r * .95) + 'px "Songti SC","STSong","SimSun",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.glyph || '印', 0, 1); g.restore(); }); }
  /* ── 拖章 ── */
  function sealDragStart(e, s, d) {
    e.preventDefault(); e.stopPropagation();
    S.dragging = { sid: s.id, el: d }; d.classList.add('on');
    if (!S.ghost) { S.ghost = document.createElement('div'); S.ghost.className = 'rsPadGhost'; S.ghost.innerHTML = '<div class="rsSealInk">' + (s.glyph || '印') + '</div>'; document.body.appendChild(S.ghost); }
    S.ghost.querySelector('.rsSealInk').textContent = s.glyph || '印'; S.ghost.classList.add('on'); moveGhost(e);
    try { d.setPointerCapture(e.pointerId); } catch (err) {}
    d.addEventListener('pointermove', sealDragMove); d.addEventListener('pointerup', sealDragEnd); d.addEventListener('pointercancel', sealDragEnd);
  }
  function moveGhost(e) { S.ghost.style.left = e.clientX + 'px'; S.ghost.style.top = e.clientY + 'px'; }
  function sealDragMove(e) { if (!S.dragging) return; moveGhost(e); }
  function sealDragEnd(e) {
    const d = S.dragging; if (!d) return; S.dragging = null;
    const el = d.el; el.classList.remove('on'); el.removeEventListener('pointermove', sealDragMove); el.removeEventListener('pointerup', sealDragEnd); el.removeEventListener('pointercancel', sealDragEnd);
    S.ghost.classList.remove('on');
    const r = S.ink.getBoundingClientRect(), inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside || !S.card) return;                          /* 松手在区外=回弹·不落章 */
    const pos = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    const st = { kind: 'seal', sid: d.sid, pos: [Math.round(pos[0] * 1000) / 1000, Math.round(pos[1] * 1000) / 1000], at: Date.now(), by: S.card.from || 'me' };
    S.card.stamps = (S.card.stamps || []).filter(function (x) { return x.sid !== d.sid; });   /* 同一枚章只留最后一处 */
    S.card.stamps.push(st); S.card.signed = true;           /* 有章=署名成立 */
    if (typeof root.RSSPRING !== 'undefined') RSSPRING.haptic('seal');
    redraw(); emit();
  }
  function emit() { if (S.onChange) S.onChange(S.card); }
  /* ── 对外 ── */
  const API = {
    /* 贴卡: anchor=落款区屏幕矩形; 竖屏(屏宽<高)放落款区下方(不够则盖在卡下半)·横屏放右侧(不够则下方); 始终避开小六面体领地 */
    place(anchor, screen) {
      if (!S.el || !anchor) return; S.anchor = anchor; S.screen = screen || { w: innerWidth, h: innerHeight };
      const sw = S.screen.w, sh = S.screen.h, landscape = sw >= sh;
      S.el.classList.add('compact');                         /* 12-04: 签字版一律紧凑(无标题·手写区 56)——要能塞进卡与小六面体之间 */
      S.el.style.width = Math.max(180, Math.min(460, anchor.w)) + 'px';   /* 宽=卡宽(夹在 180..460) */
      const W = S.el.offsetWidth || 360, H = S.el.offsetHeight || 200;
      const dialTop = (root.RushiDial && root.RushiDial.top) ? root.RushiDial.top() : sh;   /* 小六面体领地上沿(承重 27) */
      let x, y;
      x = (sw - W) / 2; y = (sh - H) / 2;                   /* 12-04 Casey: 弹出内容一律放屏幕中间(不再贴卡) */
      if (y + H > dialTop - 8) y = Math.max(8, (dialTop - 8 + 0) / 2 - H / 2);   /* 居中后若压到小六面体领地(承重 27): 在领地上方的区域里居中 */
      x = Math.max(8, Math.min(sw - W - 8, x));
      y = Math.max(8, Math.min(sh - H - 8, y));
      if (!(x >= 0) || !(y >= 0)) { (root.__errs = root.__errs || []).push('signpad place NaN ' + JSON.stringify(anchor) + ' W' + W + ' H' + H); return; }
      S.el.style.left = Math.round(x) + 'px'; S.el.style.top = Math.round(y) + 'px';
    },
    open(card, opts) {                                  /* 开签字版: card=当前卡(真相源对象·直接改)·opts.onChange=写回 LS·opts.anchor=落款区屏幕矩形 */
      ensure(); S.card = card; S.onChange = opts && opts.onChange; S.dpr = Math.min(2, root.devicePixelRatio || 1);
      S.sign = (card && card.art && Array.isArray(card.art.sign)) ? card.art.sign : [];
      S.el.classList.add('on'); S.el.style.display = '';
      if (opts && opts.anchor) this.place(opts.anchor, { w: innerWidth, h: innerHeight });
      requestAnimationFrame(function () { redraw(); });
    },
    close() { if (S.el) { S.el.classList.remove('on'); S.el.style.display = 'none'; } S.card = null; S.cur = null; },
    isOn() { return !!(S.el && S.el.classList.contains('on')); },
    seals() { return S.seals.slice(); },
    state() { return { on: API.isOn(), signN: S.sign.length, stamps: S.card ? (S.card.stamps || []).map(function (x) { return x.sid + '@' + (x.pos || []).join(','); }) : [], seals: S.seals.map(function (s) { return s.id + ':' + s.name; }) }; },
    /* 探针: 直接落一枚章(不拖) */
    _drop(sid, x, y) { const st = { kind: 'seal', sid: sid, pos: [x, y], at: Date.now(), by: (S.card && S.card.from) || 'me' }; S.card.stamps = (S.card.stamps || []).filter(function (q) { return q.sid !== sid; }); S.card.stamps.push(st); S.card.signed = true; redraw(); emit(); }
  };
  root.RSSignPad = API;
})(typeof window !== 'undefined' ? window : this);
