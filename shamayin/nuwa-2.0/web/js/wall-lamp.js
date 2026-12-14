/* ────────────────────────────────────────────────────────────────────────────
   wall-lamp.js — 灯语壁（面 1 · 私人写字台）· 2026-11-30 · 卡011 第 1 步「先搬家后装修」
   本文件 = box.html 内联 `const FaceLampWall = (function () {...})()` 的逐字搬家（零行为变更）。
   皮（版式 / 手势 / 卡片摞）从卡011 第 3 步起在本文件内重做，box.html 不再为此动。
   对宿主的依赖:
     加载时(本文件在 box.html 内联脚本之前加载)——只要 document.body 与 window.RSPAL(palette.js);
     qs 为本地复刻(与 box.html 的 qs 同构: search 优先、hash 兜底; box 的 qs 从不被改写)。
     调用时(draw / input / init…)——bus(box.html 词法 const)、faceNow(顶层 function)、RSSPRING(typeof 守卫)。
   导出: window.FaceLampWall(box.html 以 typeof 守卫取用; 模块 404 / 语法崩 → 降级素纸不白屏)。
   探针: web/probe/probe-card-1130.html(搬家一致性基线 11-30: ink 571 · 封缄链 n 1→2 · 物候架 +1 · ?mail=1 → 3)。
   ──────────────────────────────────────────────────────────────────────────── */
(function (root) {
root.FaceLampWall = (function () {
  /* 宿主 qs 复刻: box.html 的 `const qs` 是内联脚本里的词法全局, 本模块加载更早拿不到;
     三处调试参数(?mail= 假信箱 · ?lampFresh= 清库 · 调用时的 ?mailFast=)全靠它。 */
  const qs = new URLSearchParams(root.location.search.slice(1) || root.location.hash.slice(1));

  const id = 'lamp-wall', name = '灯语墙';

  const PW = 1024, PH = 1024;

  const paper = document.createElement('canvas'); paper.width = PW; paper.height = PH;

  const g = paper.getContext('2d');

  const hiCv = document.createElement('canvas'); hiCv.width = PW; hiCv.height = PH;

  const hiG = hiCv.getContext('2d');



  /* ── 存储层: append-only 信箱（永不删改·本地） ── */

  const LS_KEY = 'rushi.lamp.mail.v1';

  /* 如是的第一封来信（出厂种子·空库固化; 与契约壁光找字呼应——如是先说话的第二个开口） */

  const SEED = [{ from: 'rushi', to: 'me', body: '你来啦。\n这面墙是你的写字台。想说什么，写下它，盖上印，寄出去——剩下的，交给路上。', ts: Date.now(), kind: 'letter' }];   /* 出厂时刻(10-20 修: 原绝对时间戳是一年前→信被风化到几乎不可见=「进面什么都看不到」) */

  function loadAll() {

    if (typeof qs !== 'undefined' && qs.has('mail')) return [

      { from: 'me', to: 'me', body: '灯亮的时候，字就在墙里走着。', ts: Date.now() - 36e5, kind: 'letter' },

      { from: 'me', to: 'me', body: '今天的风比昨天软。', ts: Date.now() - 5 * 864e5, kind: 'letter' },

      { from: 'me', to: 'me', body: '把一件事做完，比想十件事安稳。', ts: Date.now() - 20 * 864e5, kind: 'letter' }

    ];

    try { const a = JSON.parse(localStorage.getItem(LS_KEY)); if (Array.isArray(a) && a.length) return a; } catch (e) {}

    return SEED.slice();

  }

  let mail;

  if (typeof qs !== 'undefined' && qs.has('lampFresh')) { try { localStorage.removeItem(LS_KEY); } catch (e) {} }

  mail = loadAll();

  try { localStorage.setItem(LS_KEY, JSON.stringify(mail)); } catch (e) {}

  const store = {

    list() { return mail; },

    add(letter) { mail.push(letter); try { localStorage.setItem(LS_KEY, JSON.stringify(mail)); } catch (e) {} }

  };



  /* ── 萤火巷邮差回信(占位·10-20): 面3 尚未出生, 调度先寄宿在信箱侧 ──

     投刊后随机延时(45-90s; ?mailFast=1 → 8s) 投一封回信; 到期时间存 LS,

     关页期间到期 → 下次载入补投(「等信」的仪式) */

  const REPLY_KEY = 'rushi.mail.replyAt';

  const REPLY_LINES = [

    '你的稿件我们收到了，随风寄去一叶。',

    '信已到巷口。风大，明日再走。',

    '收到。灯下读了三遍，择日回你。',

    '这一封排在第八位，不急，会送到。'

  ];

  function deliverPostmanReply() {

    let due = 0;

    try { due = +(localStorage.getItem(REPLY_KEY) || 0); } catch (e) {}

    if (!due || Date.now() < due) return;

    try { localStorage.removeItem(REPLY_KEY); } catch (e) {}

    store.add({ from: 'firefly', to: 'me', body: REPLY_LINES[mail.length % REPLY_LINES.length], ts: Date.now(), kind: 'letter' });

  }

  function schedulePostmanReply() {

    const fast = typeof qs !== 'undefined' && qs.has('mailFast');

    const delay = fast ? 8000 : 45000 + Math.random() * 45000;

    try { localStorage.setItem(REPLY_KEY, String(Date.now() + delay)); } catch (e) {}

    setTimeout(deliverPostmanReply, delay + 50);

  }

  /* 载入时: 若有到期/未到期的回信, 补投或按时补投 */

  (function resumeReply() {

    let due = 0;

    try { due = +(localStorage.getItem(REPLY_KEY) || 0); } catch (e) {}

    if (!due) return;

    const wait = due - Date.now();

    if (wait <= 0) setTimeout(deliverPostmanReply, 1200);

    else setTimeout(deliverPostmanReply, wait + 50);

  })();



  /* ── 状态机: read(读态) / write(写态) / post(封投态) ── */

  let state = 'read';

  let lampClockAt = -1, lampClock = 0;         /* 10-27 外审⑥-四1: 风化墙钟缓存(1s) */

  const draft = { to: 'me', body: '', signed: true };   /* 八答⑦: 署名自由选择(默认署名); 草稿常驻——收笔不丢字 */

  let postedAt = -1e18;                       /* 「信在路上」刻痕时刻(env.t) */

  let sinkAt = -1e18, sinkTo = '';            /* 沉入动画（私藏的信） */



  /* ══ 八答⑥⑦⑧: 去向菜单(邮箱式) · 署名 · 日期回落 ══ */

  const TO_OPTIONS = [

    { key: 'me',      label: '私藏',   note: '只有自己看见' },

    { key: 'rushi',   label: '如是',   note: '投给编辑部' },

    { key: 'friend',  label: '朋友',   note: '路还没通' },

    { key: 'stranger',label: '陌生人', note: '路还没通' }

  ];

  /* 八答⑧: 数字日期+节气式放最后 */

  const SOLAR_TERMS = ['立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至','小寒','大寒'];

  function termOf(date) {

    /* 近似节气表(按公历日期·2026年前后误差≤1天; 真源接口: window.__RS_TERM 可覆盖) */

    if (typeof window !== 'undefined' && typeof window.__RS_TERM === 'function') return window.__RS_TERM(date);

    const m = date.getMonth() + 1, d = date.getDate();

    const bounds = [[2,4],[2,19],[3,6],[3,21],[4,5],[4,20],[5,6],[5,21],[6,6],[6,21],[7,7],[7,23],[8,8],[8,23],[9,8],[9,23],[10,8],[10,23],[11,7],[11,22],[12,7],[12,22],[1,6],[1,20]];

    for (let i = 0; i < bounds.length; i++) {

      const [bm, bd] = bounds[i];

      if (m === bm && d >= bd && d < bd + 15) return SOLAR_TERMS[i];

      if (m === bm && d < bd) return SOLAR_TERMS[(i + 23) % 24];

    }

    return SOLAR_TERMS[0];

  }

  function letterDate() {

    const dt = new Date();

    const num = dt.getFullYear() + '.' + (dt.getMonth() + 1) + '.' + dt.getDate();

    return num + ' · ' + termOf(dt);

  }



  /* ── DOM 写态层(样式+骨架一次注入) ── */

  const css = document.createElement('style');

  css.textContent = [

    '#lampWrite{position:fixed;inset:0;display:none;z-index:8;touch-action:none;font-family:Georgia,\'Songti SC\',\'STSong\',\'SimSun\',serif}',   /* 12-04 Casey 五图返工: 写层「无纸」——只有一片 dim(点它=收当前区) + 贴卡而居的区面板; 没有任何一层「纸」 */
    '#lampWrite.on{display:block}',
    '.lamp-dim{position:absolute;inset:0;background:var(--lw-dim);opacity:0;transition:opacity .5s}',
    '#lampWrite.on .lamp-dim{opacity:1}',
    /* 正文编辑器: 一个透明 textarea·位置/大小 = 卡的留言区(由 JS 按 faceLayout 每帧同步)·字直接写在卡上 */
    '.lamp-ta{position:absolute;display:none;background:none;border:1px dashed rgba(0,0,0,.22);border-radius:4px;outline:none;resize:none;overflow:hidden;color:var(--lw-ink1);caret-color:var(--lw-seal);padding:0 6px;margin:0;line-height:1.9;z-index:2;touch-action:auto;-webkit-appearance:none;box-sizing:border-box}',   /* 12-06 Casey: 正文编辑区加一圈淡墨虚线框——原为全透明看不出编辑区域 */
    '#lampWrite[data-zone="body"] .lamp-ta{display:block}',
    /* 致菜单: 锚在卡致区下方(靠近屏底自动翻上)·宽随致区·卡本身不变 */
    '.lamp-menu{position:absolute;display:none;min-width:160px;max-width:min(300px,80vw);background:var(--lw-paper-hi-97);border:1px solid var(--lw-ink3-35);border-radius:3px;padding:12px 16px 10px;box-shadow:0 8px 26px var(--lw-shadow-2b);z-index:3;animation:lampMenuIn .32s cubic-bezier(.2,.7,.2,1) both}',
    '#lampWrite[data-zone="to"] .lamp-menu{display:block}',
    '@keyframes lampMenuIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
    '.lamp-menu-title{font:10px/1 Consolas,monospace;letter-spacing:.3em;color:var(--lw-ink3);margin-bottom:10px}',
    '.lamp-menu-item{font:15px/1 Consolas,monospace;color:var(--lw-ink1);padding:9px 2px;border-bottom:1px solid var(--lw-ink3-0);cursor:pointer;display:flex;justify-content:space-between;align-items:baseline;gap:18px}',
    '.lamp-menu-item:hover{color:var(--lw-seal)}',
    '.lamp-menu-item small{font:10px/1 Consolas,monospace;color:var(--lw-ink3);letter-spacing:.1em;white-space:nowrap}',
    '.lamp-menu-item.off{opacity:.4;cursor:default}',
    '.lamp-menu-item.off:hover{color:var(--lw-ink1)}',
    /* 信面(画布)上各区正在编辑时的描边提示——由画布画, 不在这里 */
    '#lampLamp{position:fixed;z-index:8;height:6px;border-radius:3px;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;background:var(--lw-seal)}',
    '#lampLamp.red{background:var(--lw-lamp-red);box-shadow:0 0 16px var(--lw-lamp-red),0 0 4px var(--lw-lamp-red)}',
    '#lampArt{position:fixed;z-index:7;touch-action:none;display:none;outline:none}',
    '#lampArt.on{display:block}',
    '#lampTools{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:none;gap:8px;z-index:8}',
    '#lampTools.on{display:flex;animation:lwToolsIn .42s cubic-bezier(.2,.7,.2,1) both}',
    '@keyframes lwToolsIn{from{opacity:0;transform:translate(-50%,-18px)}to{opacity:1;transform:translate(-50%,0)}}',
    '#lampTools.off{display:flex;animation:lwToolsOut .3s cubic-bezier(.4,0,.6,1) both}',
    '@keyframes lwToolsOut{from{opacity:1;transform:translate(-50%,0)}to{opacity:0;transform:translate(-50%,-18px)}}',
    '#lampTools button{font:12px/1 Consolas,monospace;letter-spacing:.2em;color:var(--lw-ink2);background:var(--lw-paper-hi-96);border:1px solid var(--lw-ink3-35);border-radius:3px;padding:9px 12px 9px 14px;cursor:pointer}',
    '#lampTools button.act{color:var(--lw-seal);border-color:var(--lw-seal-60);background:var(--lw-seal-06)}',
    '#lampTouch{position:fixed;z-index:6;touch-action:none;display:none}',
  ].join('\n');

  document.head.appendChild(css);

  /* 面 1 的颜色全部走国色 token；CSS 里不写裸 hex */

  const LW_VARS = {

    '--lw-dim': RSPAL.rgba('xuan', .30),

    '--lw-paper-hi-97': RSPAL.rgba('paperHi', .97),

    '--lw-paper-hi-96': RSPAL.rgba('paperHi', .96),

    '--lw-paper-hi-05': RSPAL.rgba('paperHi', .05),

    '--lw-shadow-1': RSPAL.rgba('xuan', .10),

    '--lw-shadow-2': RSPAL.rgba('xuan', .26),

    '--lw-shadow-1b': RSPAL.rgba('xuan', .20),

    '--lw-shadow-2b': RSPAL.rgba('xuan', .32),

    '--lw-ink1': RSPAL.hex('ink1'),

    '--lw-ink2': RSPAL.hex('ink2'),

    '--lw-ink2-40': RSPAL.rgba('ink2', .40),

    '--lw-ink3': RSPAL.hex('ink3'),

    '--lw-ink3-0': RSPAL.rgba('ink3', 0),

    '--lw-ink3-35': RSPAL.rgba('ink3', .35),

    '--lw-ink4': RSPAL.hex('ink4'),

    '--lw-seal': RSPAL.hex('zhuSeal'),

    '--lw-seal-40': RSPAL.rgba('zhuSeal', .40),

    '--lw-seal-38': RSPAL.rgba('zhuSeal', .38),

    '--lw-seal-60': RSPAL.rgba('zhuSeal', .60),

    '--lw-seal-06': RSPAL.rgba('zhuSeal', .06),

    '--lw-lamp': '#20A55E',   /* 12-03 Casey #2: 向上推=发出·灯色绿(国色300·翠绿); 向下=丢弃仍朱红 */

    '--lw-lamp-red': RSPAL.hex('zhuSeal')

  };

  Object.keys(LW_VARS).forEach(k => document.documentElement.style.setProperty(k, LW_VARS[k]));



  const wrap = document.createElement('div');

  wrap.id = 'lampWrite';

  wrap.innerHTML = '<div class="lamp-dim"></div>' +                              /* 12-04 五图返工: 无纸。dim=点外收区 */
    '<textarea class="lamp-ta" spellcheck="false" aria-label="正文"></textarea>' +        /* 正文编辑器(贴卡留言区) */
    '<div class="lamp-menu"><div class="lamp-menu-title">这封信去哪</div></div>';          /* 致菜单(贴卡致区) */
  document.body.appendChild(wrap);

  const ta = wrap.querySelector('.lamp-ta');

  const menuEl = wrap.querySelector('.lamp-menu');

  const dimEl = wrap.querySelector('.lamp-dim');

  /* 12-04 五图返工: 「致」与「署名」不再有 DOM 字——它们画在信面(canvas)上; 这里的 toB/signB 删除 */

  /* ── 致菜单项 + dim 收区 + textarea 输入(12-04 五图返工: 事件随旧段一起被切·这里重绑) ── */
  TO_OPTIONS.forEach(function (o) {
    const div = document.createElement('div');
    const open = o.key === 'me' || o.key === 'rushi';                               /* 朋友/陌生人: 路没通·灰 */
    div.className = 'lamp-menu-item' + (open ? '' : ' off'); div.dataset.key = o.key;
    div.innerHTML = '<span>' + o.label + '</span><small>' + (open ? o.note : '路还没通') + '</small>';
    div.addEventListener('click', function (e) {
      e.stopPropagation(); if (!open) return;
      const card = claimSheet(); if (!card) return;
      draft.to = o.key; syncDraftToCard(true);                                            /* 选了收件人=完成「致」区编辑(draft.to 是「致」的真相·sync 时写进卡) */
      closeZone();                                                                  /* 一次只干一件事——选完即收·回读态 */
    });
    menuEl.appendChild(div);
  });
  menuEl.addEventListener('click', function (e) { e.stopPropagation(); });
  dimEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); closeZone(); });   /* 点编辑区外=只收当前区·回读态 */
  ta.addEventListener('input', function () { draft.body = ta.value; syncDraftToCard(); });                       /* 字一落即进卡(真相源) */

  function toName(t) {
    const o = TO_OPTIONS.find(x => x.key === t);
    return o ? o.label : (t === 'kan' ? '如' : (t === 'everybody' ? '众人' : '私藏'));
  }
  /* ── 12-04 Casey 五图返工 · 写层「无纸」· 三区面板贴卡而居 ─────────────────────────────
     一个区一个状态: zone='body' 只有正文编辑器(贴卡留言区·键盘); zone='to' 只有致菜单(锚卡致区);
     zone='sign' 只有签字版(锚卡落款区·在 sign-pad.js); 没有任何叠层。面板位置每帧由 placePanels() 按
     faceLayout(卡在屏幕上的真实格子)算——竖屏/横屏/折叠屏/阔折叠走同一条路(Casey 1)。 */
  let zone = null;
  const RS = () => (typeof pageRect === 'function' ? pageRect() : { x: 0, y: 0, w: innerWidth, h: innerHeight });
  function rowScreen(r) {                                   /* 纸 px 行 → 屏幕 px 矩形(页=轴对齐矩形·满屏面页=整屏) */
    const F = lastFace; if (!F || !r) return null; const R = RS(), k = R.w / 1024;
    return { x: R.x + r.x * k, y: R.y + r.y * k, w: r.w * k, h: r.h * k };
  }
  function placePanels() {                                  /* 每帧: 把当前区的面板贴到卡的对应区上 */
    if (!zone || state !== 'write' || !lastFace) return;
    const L = lastFace.L, rows = L && L.rows; if (!rows) return;
    if (zone === 'body') {
      const r = rowScreen(rows.msg); if (!r) return;
      const fs = Math.max(16, L.u * GRID.fonts.msg * (RS().w / 1024));   /* 字号跟卡上留言字号(屏幕 px); 12-06 iOS: 下限 16px——小于 16 时 iOS 聚焦即放大页面(视口 maximum-scale=1 已双保险) */
      ta.style.left = r.x + 'px'; ta.style.top = r.y + 'px'; ta.style.width = r.w + 'px'; ta.style.height = r.h + 'px'; ta.style.fontSize = fs + 'px'; ta.style.lineHeight = '1.9';
    } else if (zone === 'sign' && root.RSSignPad) {
      const r = rowScreen(rows.from); if (r) root.RSSignPad.place(r, { w: innerWidth, h: innerHeight });
    } else if (zone === 'to') {
      const r = rowScreen(rows.to), F = lastFace; if (!r) return;
      const mw = Math.max(160, Math.min(300, r.w)); menuEl.style.width = mw + 'px';
      const mh = menuEl.offsetHeight || 150, H = innerHeight;
      let x = (innerWidth - mw) / 2, y = (H - mh) / 2;       /* 12-04 Casey: 弹出内容一律放屏幕中间 */
      menuEl.style.left = Math.round(Math.max(8, x)) + 'px'; menuEl.style.top = Math.round(Math.max(8, y)) + 'px';
    }
  }
  function openWrite(z) {                                   /* 开一个区·只开这一个 */
    if (typeof RSSPRING !== 'undefined') RSSPRING.haptic('panel');
    state = 'write'; zone = z || 'body'; wrap.dataset.zone = zone;
    loadCardIntoDraft();                                    /* 卡上的字带进编辑器 */
    wrap.classList.add('on');
    placePanels();
    if (zone === 'body') { setTimeout(() => { placePanels(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 60); }   /* 只有正文区进键盘 */
    else if (zone === 'sign') { ta.blur(); setTimeout(openSignPad, 60); }
    else ta.blur();
    syncArtLayer && syncArtLayer();                          /* 编辑态下信面留言段暂不画字(避免与编辑器重影)——由 drawCardFace 查 zone */
  }
  function closeZone() {                                    /* 收当前区: 键盘落·面板收·回读态(卡与草稿不动) */
    try { ta.blur(); } catch (e) {}
    closeWrite();
  }
  let kickT = 0;
  function noSealKick() { kickT = performance.now(); lampUpdate(0, 'down', 1); setTimeout(() => lampUpdate(0, GEST.dir, 0), 420); hapt('panel'); }   /* 没盖章: 卡抖 420ms·灯红一下 */
  function kickOff() { const dt = performance.now() - kickT; return dt < 420 ? Math.sin(dt / 40) * 6 * (1 - dt / 420) : 0; }
  function openSignPad() {                                  /* 签字版: 当前卡=摞顶在写的那张(认领)·位置由 sign-pad 自带 place 回调按卡落款区算 */
    const card = claimSheet(); if (!card) { closeWrite(); return; }
    if (!card.art) card.art = { strokes: [], images: [], paper: { dye: null }, thumb: null, sign: [] };
    if (!Array.isArray(card.art.sign)) card.art.sign = [];
    const r = lastFace && lastFace.rows && rowScreen(lastFace.rows.from);
    root.RSSignPad.open(card, { anchor: r || null, onChange: function () { draft.signed = !!(card.stamps && card.stamps.length); syncDraftToCard(true); } });   /* 12-06 Casey(签名上卡延迟): 一笔/一章落定即存(不走 1.5s 兜底) */
  }
  const CD0 = () => root.RSCard;
  function drawSignature(g2, L, card, k) {                  /* 落款段: 左=签名笔迹·章按 pos 叠在签名区; 编辑中(zone=sign)描一圈淡朱边提示激活 */
    const rF = L.rows.from, u = L.u, a = card.art || {};
    const dateH = (CD0() && card.ts) ? u * 5.5 : 0;                                      /* 底部留给日期行 */
    const bx = rF.x, by = rF.y, bw = rF.w * .6, bh = Math.max(u * 8, rF.h - dateH);       /* 署名行: 落款段上·左侧 60% */
    const sealed = !!(card.stamps && card.stamps.length);
    if (!sealed && !(a.sign && a.sign.length)) { g2.font = MONO(u * GRID.fonts.sign); g2.fillStyle = A('ink3', k); g2.fillText('署名 · 点此签名盖章', bx, by + Math.min(bh, u * 6) * .8); }
    const X = t => bx + t * bw, Y = t => by + t * bh;
    (a.sign || []).forEach(function (st) { paintStroke(g2, st, X, Y, bw, 1); });
    (card.stamps || []).forEach(function (st) {                                          /* 章: 叠在签名右端(无签名则在署名行右端) */
      const d = Math.min(L.seal.d, bh * .8); let px, py;
      if (Array.isArray(st.pos)) {                                              /* 12-06 Casey(板上与签名重合·卡上分两处): 签字板拖来的章=落点在同一归一坐标(签名盒内)·夹在盒内 */
        px = bx + d / 2 + Math.min(1, Math.max(0, st.pos[0])) * (bw - d); py = by + d / 2 + Math.min(1, Math.max(0, st.pos[1])) * (bh - d);
      } else { const pos = [.5, .5]; px = bx + bw + pos[0] * (rF.w * .4 - d) + d / 2; py = by + pos[1] * (bh - d) + d / 2; }   /* 旧章/种子章无 pos → 署名右端默认位 */
      drawSealAt(g2, px, py, d, card, st, k);
    });
    if (zone === 'sign' && state === 'write') {              /* 激活提示: 落款区一圈淡朱边 */
      g2.save(); g2.strokeStyle = A('zhuSeal', .35 * k); g2.lineWidth = Math.max(1, u * .6); g2.setLineDash([u * 2, u * 2]);
      g2.strokeRect(bx - u * 2, by + u * 1.5, bw + u * 4, bh - u * 2); g2.restore();
    }
  }
  function drawSealAt(g2, cx, cy, d, card, st, k) {         /* 朱印(中心+直径)·略歪按片号+章时间 */
    const r = d / 2, rot = ((((card.id * 37) + ((st && st.at) || 0)) % 13) - 6) * Math.PI / 180;
    g2.save(); g2.translate(cx, cy); g2.rotate(rot); g2.globalAlpha = .92 * k;
    g2.fillStyle = A('zhuSeal', 1); g2.beginPath(); g2.arc(0, 0, r, 0, Math.PI * 2); g2.fill();
    g2.strokeStyle = A('paperHi', .85); g2.lineWidth = Math.max(1, r * .09); g2.beginPath(); g2.arc(0, 0, r * .74, 0, Math.PI * 2); g2.stroke();
    g2.restore(); g2.globalAlpha = 1;
  }
  function drawDialZone(g2, L) {                                                        /* 禁区可视化: 领地线以下淡红带(屏幕坐标→纸坐标)·卡边界描边·间隙标注 */
    const R = RS(), SHp = R.h || 1, kp = L.Hp / SHp;
    const g = root.RushiDial, top = g && g.top ? g.top() : SHp * .84, geo = g && g.geo ? g.geo() : null;
    const yPaper = top * kp, x0 = geo ? (geo.cx - geo.r * 1.8) * (L.Wp / (R.w || 1)) : 0, x1 = geo ? (geo.cx + geo.r * 1.8) * (L.Wp / (R.w || 1)) : 0;
    g2.save();
    g2.fillStyle = 'rgba(233,61,21,.10)'; g2.fillRect(0, yPaper, L.Wp, L.Hp - yPaper);            /* 整条领地带 */
    g2.fillStyle = 'rgba(233,61,21,.18)'; g2.fillRect(x0, yPaper, x1 - x0, L.Hp - yPaper);        /* 小盒实体区更深 */
    g2.strokeStyle = 'rgba(233,61,21,.8)'; g2.lineWidth = 2; g2.setLineDash([8, 6]); g2.beginPath(); g2.moveTo(0, yPaper); g2.lineTo(L.Wp, yPaper); g2.stroke(); g2.setLineDash([]);
    g2.strokeStyle = 'rgba(35,105,170,.9)'; g2.lineWidth = 2; g2.strokeRect(L.card.x, L.card.y, L.card.w, L.card.h);   /* 卡边界 */
    g2.font = MONO(13); g2.fillStyle = 'rgba(233,61,21,.95)'; g2.textAlign = 'left'; g2.textBaseline = 'bottom';
    g2.fillText('禁区 · 卡底距领地线 ' + Math.round((top - (L.card.y + L.card.h) / kp)) + 'px', 10, yPaper - 4);
    g2.restore();
  }
  function zoneAt(evt) {                                    /* 点击落在哪一区(纸 px) */
    const L = lastFace && lastFace.L; if (!L || evt.u == null || evt.v == null) return 'body';
    const u = evt.u, v = evt.v, hit = r => u >= r.x && u <= r.x + r.w && v >= r.y && v <= r.y + r.h;
    if (hit(L.rows.to)) return 'to';
    if (hit(L.rows.msg)) return 'body';
    if (hit(L.rows.from) || (L.seal && hit({ x: L.seal.x - L.u * 2, y: L.seal.y - L.u * 2, w: L.seal.d + L.u * 4, h: L.seal.d + L.u * 4 }))) return 'sign';
    return null;                                            /* 串码区/印鉴栏/纸外: 不可编辑不可点(规范④) */
  }
  function closeWrite() {                                   /* 收区: 清 zone·面板收·回读态; 卡不动 */
    zone = null; try { delete wrap.dataset.zone; } catch (e) {}
    try { if (root.RSSignPad) root.RSSignPad.close(); } catch (e) {}
    if (state === 'write' && draft.body) { try { syncDraftToCard(true); } catch (e) {} }   /* 收笔=保存点 */
    wrap.classList.remove('on');
    dragging = false;
    state = 'read';
  }
  function resetWrite() {

    draft.body = ''; ta.value = '';

    wrap.classList.remove('on');

    dragging = false;

    state = 'read';

  }



  /* ── 墨层+光层绘制 ── */

  const P = RSPAL;

  const C = t => P.hex(t);

  const A = (t, a) => P.rgba(t, a);

  const GOLD = P.mix('tuohuang', 'paperHi', .45);

  const SERIF = (px) => Math.max(1, Math.round(px)) + 'px Georgia,"Songti SC","STSong","SimSun",serif';   /* 12-05 修: 字号取整像素(电脑 DPR=1 小数字号发虚) */

  const MONO = (px) => Math.max(1, Math.round(px)) + 'px Consolas,"SF Mono",monospace';

  /* ══ 卡011-3 信面版式（11-30 Casey §九 · 版式稿 §二/§六）: 一张格子配置 + 一个绘制函数——改版式不动骨 ══
     页坐标: 宽恒 1024（纸 px）· 高 = 纸高（竖屏约 1946 · 横屏约 540·fitPageCanvas 定）；卡 = 光场上的一张纸：
     卡宽 ≈ 页宽 .86 · 摞心略偏上 · 页底留跑道。卡内单位 u = 卡宽/100 → 卡 100u × 150u（2:3）。
     左栏 3/4 四段: ① 致 to → ② 留言 msg（写满为止·不滚动）→ ③ 落款 from（署名·日期·朱印）→ ④ 串码（印在最下方）
     右栏 1/4 = 印鉴栏（萤火巷接口·给其他人留的·出生期留白）
     色: 国色——纸 paperHi · 墨 ink0/1 · 机构字 ink3 · 朱 zhuSeal（一屏一朱） */
  const GRID = {
    cardW: .86,       /* 卡宽 = 页宽 × .86（页矮时按高收缩） */
    topBias: .38,     /* 摞心略偏上：卡顶 = 剩余高 × .38 */
    cornerR: .18,      /* 12-05 卡角热区: 卡短边 × 此比例 */
    flipDeg: 45,       /* 12-05 翻形阈值: 拉过此角度松手即翻 */
    dialGap: 16,      /* 12-04 Casey 两图返工: 卡底到小六面体领地线的最小间隙(屏幕 px)——卡不得压进禁区 */
    topPadR: .04,     /* 12-05 承重 29「先分格后落墨」: 以下像素比例全部收进格子表——版式唯一真相源; 顶部留白占屏高 */
    cardWMax: .92,    /* 卡宽 ≤ 屏宽 92% */
    reserveMaxR: .5,  /* 地脚上限占屏高 */
    dialTopFallback: .84,  /* 小六面体边界不可用时的退路(屏高比例) */
    reserveB: .12,    /* 页底留跑道（摞边与手势）= 页高 × .12 */
    margin: 6,        /* 卡内四边留白（u）——版式稿 §六：四边不小于卡宽 6% */
    split: .75,       /* 左右分栏：内容宽的 3/4 */
    rows: { to: [6, 20], msg: [24, 104], from: [108, 136], code: [138, 144] },   /* 左栏四段 y 区间（u）——竖卡 100u×150u */
    rowsLand: { to: [3, 8], msg: [10, 44], from: [46, 60], code: [61, 65] },   /* 12-04 两图返工: 横卡高只有 66.7u(宽 100u·3:2)——行表按真实卡高重排; 原按 100u 排·落款/串码画到卡外压进小六面体领地 */   /* 12-04 五图返工: 落款 22u(原 10u 点不到)·正文 49u·串码贴底 */   /* 12-03 Casey #1 横板: 横卡 150u×100u 的四段(u 以卡宽/100)·初排·真机看了再调 */
    landRatio: 1.15,  /* 页宽/页高 ≥ 此值 → 横卡(横屏·平板·电脑); 否则竖卡 */
    fonts: { label: 2.8, to: 4.2, msg: 4.6, msgLh: 6.6, sign: 3.0, date: 2.8, code: 2.6 },   /* 字号（u）: 串码 2.6u ≈ 手机 9px */
    sealD: 9          /* 朱印直径（u）·落款段右上 */
  };
  function faceLayout(Hp) {             /* 页坐标格子（纸 px）——绘制与探针共用这一把尺 */
    /* 12-03 Casey #1/#2: 严格执行卡的长宽比后撑满可用区——竖屏 2:3(竖卡)·横屏/平板/电脑 3:2(横卡, 比例由屏幕定·不设开关);
       卡高 = 可用高(去顶留白与底跑道)·卡宽 = 高/比例; 若超页宽(留边 ≥6%)则按宽约束。 */
    /* 可用区按屏幕算(页/版心尺规左右=短边/11 对卡留白太大——卡是光场上的纸, 不是书页): 屏高去顶 4%·底 12% 跑道; 卡宽 ≤ 屏宽 92% */
    const Rsc = (typeof pageRect === 'function') ? pageRect() : null, SW = Rsc ? Rsc.w : PW, SH = Rsc ? Rsc.h : Hp, k = Hp / Math.max(1, SH), kW = PW / Math.max(1, SW);
    /* 地脚(页底留白) = max(页高 12%, 到小六面体边界的距离+8px 间隙)——12-03 Casey #3: 卡不得入侵小六面体的范围(边界由 RushiDial.top 统一定义) */
    let cubeTop = (root.RushiDial && root.RushiDial.top) ? root.RushiDial.top() : SH * GRID.dialTopFallback;
    if (!(cubeTop > 0) || cubeTop > SH) cubeTop = SH * GRID.dialTopFallback;   /* 启动首帧宿主尺寸未就绪(0×0)→边界为负→地脚倒挂→arc 半径为负炸首帧(12-03 探针实证): 不合理就退回 84% */
    const Wp = PW, reserve = Math.min(SH * GRID.reserveMaxR, Math.max(SH * GRID.reserveB, SH - cubeTop + GRID.dialGap)) * k, topPad = SH * GRID.topPadR * k;   /* 地脚上限屏高一半(兜底) */
    /* 12-05 卡形定本(Casey): 卡形由卡自己决定(shape)——新纸按屏幕方向给默认, 用户翻过形则按偏好; 屏幕与卡形不同时整卡按原形缩小居中(不拉伸不改形) */
    const screenLand = (SW / Math.max(1, SH)) >= GRID.landRatio;
    let cardShape = null;
    try { const c = sheet(); cardShape = (c && c.shape && root.RSCard && !root.RSCard.isBlank(c)) ? c.shape : null; } catch (e) {}   /* 已认领的卡才有形; 未认领新纸的形由屏幕/偏好决定(skeleton 默认 portrait 不算) */
    if (!cardShape) { let pref = null; try { pref = localStorage.getItem('rushi.card.shape.pref'); } catch (e) {} cardShape = (pref === 'landscape' || pref === 'portrait') ? pref : (screenLand ? 'landscape' : 'portrait'); }
    const land = cardShape === 'landscape', ratio = land ? (2 / 3) : 1.5;   /* 高/宽 */
    const maxCh = Hp - reserve - topPad, maxCw = SW * GRID.cardWMax * kW;
    let ch = maxCh, cw = ch / ratio;
    if (cw > maxCw) { cw = maxCw; ch = cw * ratio; }
    const u = cw / 100;
    const x = (Wp - cw) / 2, y = topPad + Math.max(0, Hp - ch - reserve - topPad) * GRID.topBias;
    const m = GRID.margin * u, innerW = cw - 2 * m, Lw = innerW * GRID.split;
    GRID.land = land; GRID.ratio = ratio;
    const rowsDef = land ? GRID.rowsLand : GRID.rows;
    const row = r => ({ x: x + m, y: y + r[0] * u, w: Lw, h: (r[1] - r[0]) * u });
    const lastGrid = { Wp: Wp, Hp: Hp, u: u, card: { x: x, y: y, w: cw, h: ch },
      L: { x: x + m, y: y + m, w: Lw, h: ch - 2 * m }, R: { x: x + m + Lw, y: y + m, w: innerW - Lw, h: ch - 2 * m },
      rows: { to: row(rowsDef.to), msg: row(rowsDef.msg), from: row(rowsDef.from), code: row(rowsDef.code) },
      seal: { x: x + m + Lw - GRID.sealD * u, y: y + rowsDef.from[0] * u, d: GRID.sealD * u }, land: land, cubeTop: cubeTop, k: k };
    gridCheck(lastGrid, ch, u, x, y, Lw, m, rowsDef, cubeTop, k);
    return lastGrid;
  }
  /* ── 承重 29 · 格子表不变量自检(12-05): 版式算完当场验——不靠肉眼、不等真机 ──
     ① 每段在卡内 ② 致/正文/落款/串码 四段互不重叠 ③ 卡底 ≤ 小六面体领地线 − 间隙 ④ 卡在页内
     违反 → __gridBad 记一条(探针读)·console.warn 一次(同一原因不刷屏)。 */
  const gridBad = [], gridWarned = {};
  function gridCheck(G, ch, u, x, y, Lw, m, rowsDef, cubeTop, k) {
    const bad = [];
    const rows = G && G.rows; if (!rows) return;
    const cardB = y + ch, cardR = x + G.card.w;
    ['to', 'msg', 'from', 'code'].forEach(function (n) { const r = rows[n]; if (!r) { bad.push('row-missing:' + n); return; }
      if (r.y < y - .5 || r.y + r.h > cardB + .5) bad.push('row-outside-card:' + n);
      if (r.x < x - .5 || r.x + r.w > cardR + .5) bad.push('row-outside-x:' + n); });
    const order = ['to', 'msg', 'from', 'code'];
    for (let i = 1; i < order.length; i++) { const a = rows[order[i - 1]], b = rows[order[i]]; if (a && b && a.y + a.h > b.y + .5) bad.push('rows-overlap:' + order[i - 1] + '/' + order[i]); }
    if (cubeTop > 0 && (cardB / k) > cubeTop - GRID.dialGap + .5) bad.push('card-into-dial-zone:' + Math.round(cardB / k) + '>' + Math.round(cubeTop - GRID.dialGap));
    if (G.card.x < -.5 || G.card.y < -.5 || cardR > G.Wp + .5 || cardB > G.Hp + .5) bad.push('card-outside-page');
    if (!bad.length) return;
    bad.forEach(function (b) { if (gridBad.indexOf(b) < 0) gridBad.push(b); if (!gridWarned[b]) { gridWarned[b] = 1; try { console.warn('[grid] ' + b); } catch (e) {} } });
    root.__gridBad = gridBad.slice(-20);
  }

  /* 摞顶这张纸：卡片册里 id 最大的「在写」卡；没有 → 一张未认领的新纸（from/to 空·号 = 下一个连号·不入册；
     第一次碰它才认领——第 5 步）。?cardDemo=1 看样张 · ?cardId=N 只看某张已折入的卡（排障） */
  let blankSheet = null, demoSheet = null;
  function sheet() {
    const CD = root.RSCard;
    let store = null; try { store = JSON.parse(localStorage.getItem('rushi.card.v1')); } catch (e) {}   /* LS 是真相源·同步读（绘制不能等 IDB） */
    const cards = (store && Array.isArray(store.cards)) ? store.cards : [], seq = (store && store.seq) || 0;
    if (CD && qs.has('cardId')) { const want = +qs.get('cardId'); const hit = cards.filter(x => x.id === want)[0]; if (hit) return CD.upgrade(hit); }
    if (CD && qs.has('cardDemo')) {
      if (!demoSheet) demoSheet = CD.skeleton({ id: seq + 1, to: 'rushi', msg: '今天的风比昨天软。\n把一件事做完，比想十件事安稳。', from: 'me', signed: true, stamps: [{ kind: 'seal', at: Date.now(), by: 'me' }], ts: Date.now() });
      return demoSheet;
    }
    const w = cards.filter(x => x.status === 'writing').sort((a, b) => b.id - a.id)[0];
    if (w && CD) return CD.upgrade(w);
    if (!CD) return { v: 1, id: seq + 1, kind: 'postcard', to: '', msg: '', from: '', signed: false, stamps: [], ts: 0, status: 'writing' };
    if (!blankSheet) blankSheet = CD.skeleton({ id: seq + 1 });
    return blankSheet;
  }

  const NO_HEAD = '。，、；：！？）》」』…';   /* 避头尾: 这些不落行首——满行时允许悬挂一个字(中文排版本的「挂」) */
  function wrapText(c2, text, max) { const out = []; let line = ''; for (const ch of text) { if (ch === '\n') { out.push(line); line = ''; continue; } if ((line + ch).length > max) { if (NO_HEAD.indexOf(ch) >= 0 && line.length) { line += ch; continue; } out.push(line); line = ch; } else line += ch; } out.push(line); return out; }

  function drawSeal(g2, s, card, k) {   /* 朱印: 一屏一朱；略歪是手气——按片号定偏转，同一张卡永远一样 */
    const cx = s.x + s.d / 2, cy = s.y + s.d / 2, r = s.d / 2;
    const rot = (((card.id * 37) % 13) - 6) * Math.PI / 180;
    g2.save(); g2.translate(cx, cy); g2.rotate(rot); g2.globalAlpha = .92 * k;
    g2.fillStyle = A('zhuSeal', 1); g2.beginPath(); g2.arc(0, 0, r, 0, Math.PI * 2); g2.fill();
    g2.strokeStyle = A('paperHi', .85); g2.lineWidth = Math.max(1, r * .09); g2.beginPath(); g2.arc(0, 0, r * .74, 0, Math.PI * 2); g2.stroke();
    g2.restore(); g2.globalAlpha = 1;
  }

  function drawCardFace(g2, L, card, k) {   /* k: 显影/退潮系数 0..1；返回留言排版信息给光层用 */
    const u = L.u, c = L.card;
    /* 12-05 修(Casey: 电脑上字体发虚): 卡上文字坐标吸附整像素——小数坐标的 fillText 在 DPR=1 下走亚像素抗锯齿→发虚; 手机 DPR≥2 看不出 */
    if (!g2.__rsSnapFT) {                   /* 12-06 根因修(Casey worklog: Maximum call stack size exceeded): 原先每帧都 bind 一次再包一层 → 包装链每帧+1, 灯语壁里待几分钟就爆栈, 该帧画到一半断掉(卡被切一半/编辑框不居中/工具条乱)。每个画布上下文只包一次 */
      const rawFT = g2.fillText.bind(g2); g2.__rsSnapFT = true;
      g2.fillText = function (t, x, y, mw) { return rawFT(t, Math.round(x), Math.round(y), mw); };
    }
    const Rsc = (typeof pageRect === 'function') ? pageRect() : null;   /* 12-01 卡011-5: 纸随手——整卡随手指平移(CSS px → 纸 px)·发出时升入光中淡出 */
    g2.save();
    const rot = cornerRot(performance.now());                                             /* 12-05 卡角轻拉: 卡绕中心跟手旋转 */
    if (rot) { g2.translate(L.card.x + L.card.w / 2, L.card.y + L.card.h / 2); g2.rotate(rot); g2.translate(-(L.card.x + L.card.w / 2), -(L.card.y + L.card.h / 2)); }
    g2.translate((Rsc ? GEST.off.x * PW / Rsc.w : 0) + kickOff(), (Rsc ? GEST.off.y * L.Hp / Rsc.h : 0) - GEST.sendK * 80 + riseOffY(L, performance.now()));   /* 12-04: 没盖章推不出去=卡抖(kickOff) */
    drawStackEdges(g2, L, k * riseAlpha(performance.now()));                                       /* 12-05: 纸边与卡同一变换 */   /* 12-02 卡011-7: 下一张从下方浮上来 */
    g2.globalAlpha = Math.max(0, 1 - GEST.sendK) * riseAlpha(performance.now());
    /* 纸: 比光场略亮的一张·软影（光与影成对——有亮处必有暗处） */
    g2.save();
    g2.shadowColor = A('xuan', .12 * k); g2.shadowBlur = 26 * u; g2.shadowOffsetY = 7 * u;
    g2.fillStyle = A('paperHi', .58 * k);
    g2.fillRect(c.x, c.y, c.w, c.h);
    g2.restore();
    g2.strokeStyle = A('ink3', .16 * k); g2.lineWidth = 1;
    g2.strokeRect(Math.round(c.x) + .5, Math.round(c.y) + .5, Math.round(c.w) - 1, Math.round(c.h) - 1);
    if (ART.side === 'back') {
      if (rot && ART.card) { g2.save(); g2.translate(c.x, c.y); paintArt(g2, c.w, c.h, ART.card, { scale: 1, ox: 0, oy: 0 }); g2.restore(); }   /* 12-06 b2: 背面翻形时笔迹随卡转(画进纸画布·DOM 编辑层同时隐·见 syncArtLayer) */
      g2.restore(); return { lines: [], over: false, maxChars: 0 };
    }   /* 素面: 只有纸——内容在编辑层(用户的那一面) */
    /* 分栏线: 淡墨细线（左 3/4 | 右 1/4 印鉴栏） */
    const sx = Math.round(L.R.x) + .5;
    g2.strokeStyle = A('ink2', .38 * k); g2.lineWidth = 1;
    g2.beginPath(); g2.moveTo(sx, L.rows.to.y); g2.lineTo(sx, L.rows.code.y + L.rows.code.h); g2.stroke();
    g2.textAlign = 'left'; g2.textBaseline = 'alphabetic';
    /* ① 致 */
    const rTo = L.rows.to;
    g2.font = MONO(u * GRID.fonts.label); g2.fillStyle = A('ink3', k);
    g2.fillText('致', rTo.x, rTo.y + u * 4.6);
    const labW = g2.measureText('致').width + u * 1.2;
    g2.strokeStyle = A('ink3', (card.to ? .34 : .45) * k); g2.beginPath(); g2.moveTo(rTo.x + labW, rTo.y + u * 5.6); g2.lineTo(rTo.x + rTo.w, rTo.y + u * 5.6); g2.stroke();   /* 12-06 Casey b1: 致后始终一条下划线——未认领=地址线虚位(浓)·有名字=名字坐线上(淡) */
    if (card.to) { g2.font = SERIF(u * GRID.fonts.to); g2.fillStyle = A('ink1', k); g2.fillText(toName(card.to), rTo.x + labW, rTo.y + u * 5.2); }
    /* ② 留言: 写满为止·不滚动；满了墨色淡下 */
    const rM = L.rows.msg, fs = u * GRID.fonts.msg, lh = u * GRID.fonts.msgLh;
    g2.font = SERIF(fs);
    const charW = g2.measureText('国').width || fs;
    const maxChars = Math.max(4, Math.floor(rM.w / charW)), maxLines = Math.max(1, Math.floor((rM.h - lh * .25) / lh));
    let lines = wrapText(null, String(card.msg || ''), maxChars);
    const over = lines.length > maxLines;
    if (over) lines = lines.slice(0, maxLines);
    const editingBody = zone === 'body' && state === 'write';                           /* 12-04 五图返工: 正文编辑中字由贴卡 textarea 显示·画布这段不画 */
    g2.fillStyle = A('ink0', k);
    if (editingBody) lines = [];
    let ly = rM.y + lh * .95;
    for (let i = 0; i < lines.length; i++) {
      const last = over && i === lines.length - 1;
      g2.globalAlpha = (last ? .45 : 1) * k;
      g2.fillText(lines[i] + (last ? '…' : ''), rM.x, ly);
      ly += lh;
    }
    g2.globalAlpha = 1;
    /* ③ 落款: 署名（印/匿名）· 日期（公历·节气）· 朱印 */
    const rF = L.rows.from, CD = root.RSCard;                                            /* 12-04 五图返工: 落款段重排——署名行(签名笔迹/提示)在上·日期行在下·章叠在签名右端; 「印/匿名」字退役 */
    drawSignature(g2, L, card, k);
    if (CD && card.ts) { g2.font = MONO(u * GRID.fonts.date); g2.fillStyle = A('ink3', k); const d = CD.dateOf(card.ts); g2.fillText(d.num + ' · ' + d.term, rF.x, rF.y + rF.h - u * 1.6); }
    /* ④ 串码: 印在最下方·按段分开·淡墨等宽（用户不必看懂·机器一眼读出） */
    if (CD) { const rC = L.rows.code; g2.font = MONO(u * GRID.fonts.code); g2.fillStyle = A('ink3', k); g2.fillText(CD.codePretty(card), rC.x, rC.y + rC.h - u * .6); }
    /* 右栏: 印鉴栏——留白（给萤火巷·给其他人；如是没有点赞·但可以留下印鉴） */
    if (TRASH.open) drawTrashWash(g2, L, k);                                                        /* 12-02 卡011-6: 篓衣(淡灰罩+日子) */
    if (!TRASH.open || trashCards().length) drawTrashMark(g2, L, k);                                 /* 篓门字(空篓不画) */
    g2.restore();
    /* 12-05 原此处「恢复 fillText」——背面分支提前 return 跳过了它, 在背面每帧多包一层→爆栈(12-06 根因); 现改为每个画布只包一次(见函数开头), 无需恢复 */                                                                             
    return { lines: lines, over: over, maxChars: maxChars };
  }

  let lastFace = null;
  function draw(g2, env) {
    const t = (env && env.t) || 0;
    /* 10-27 外审⑥-四1: 确定性——风化用的墙钟 1s 缓存(draw 不裸 Date.now; 跨边界抖动防) */
    if (lampClockAt < 0 || performance.now() - lampClockAt > 1000) { lampClockAt = performance.now(); lampClock = Date.now(); }
    /* 底: 素纸微光（中央比四周亮一线·无框）——纸=光（卡005）: 这就是「纸」的定义本体 */
    const Hp = (env && env.pagePh) || (this && this.paper && this.paper.h) || PH;   /* 12-05 修: 页高读 env.pagePh/paper.h(1024 坐标)——画布现在按 k 倍分辨率画, canvas.height 是像素不是坐标 */
    if (this && this.paper) { this.paper.w = PW; this.paper.h = Hp; }   /* 宿主页路径以 paper.h 为纸高(只贴 paper.h 行)——画布被 fitPageCanvas 改高后必须同步, 否则只贴上半截(11-30 探针实证) */
    g2.fillStyle = C('paper'); g2.fillRect(0, 0, PW, Hp);
    const cg = g2.createRadialGradient(PW / 2, Hp * .42, 40, PW / 2, Hp * .42, Math.max(PW, Hp) * .78);
    cg.addColorStop(0, A('paperHi', .5)); cg.addColorStop(.6, A('paperHi', .14)); cg.addColorStop(1, A('paper', 0));
    g2.fillStyle = cg; g2.fillRect(0, 0, PW, Hp);

    /* 写态: 世界退潮（其余元素降下去·只剩你与纸——DOM 纸在上层） */
    const tide = state === 'write' || state === 'post' ? .22 : 1;

    /* 信面: 摞顶这张纸（卡011-3） */
    gestFrame(performance.now());                                             /* 12-01 卡011-5: 弹回缓动 / 发出淡出 每帧推进 */
    if (TRASH.open) trashCards(true);                                                               /* 12-02 卡011-6: 篓开时每帧刷一次列表 */
    const L = faceLayout(Hp), card = TRASH.open ? (trashCard() || sheet()) : sheet();                   /* 篓里画篓中卡; 空篓画空纸(只为了版式坐标) */
    /* 12-05 Casey 真机图三: 纸边挪进 drawCardFace 的同一变换(跟卡转·跟卡移)——原先在外面画死的矩形, 卡角一转就穿帮 */
    const face = drawCardFace(g2, L, card, tide);
    if (TRASH.open && !trashCards().length) trashEmpty(g2, L, tide);                                  /* 空篓一行淡墨 */
    lastFace = { L: L, card: card, Hp: Hp, lines: face.lines, over: face.over, maxChars: face.maxChars };
    try { placePanels(); } catch (e) {}                                                              /* 面板每帧贴卡(旋转/折叠加宽自适应) */
    if (root.__dialZone) drawDialZone(g2, L);                                                          /* 12-04 Casey: 禁区可视化(探针/真机看一眼)——小六面体领地线(承重 27)与卡边界 */

    /* 沉入动画 / 「信在路上」刻痕: 旧投刊流程的反馈——第 5 步换手势时随之退 */
    const sinkAge = faceNow() - sinkAt;
    if (sinkTo && sinkAge < 2600) {
      const k = sinkAge / 2600, cx = L.card.x + L.card.w / 2;
      g2.globalAlpha = (1 - k) * .8; g2.strokeStyle = A(GOLD, .9); g2.lineWidth = 1.2;
      g2.beginPath(); g2.moveTo(cx, L.card.y + 40 + k * 100); g2.lineTo(cx + 36 * Math.sin(k * 6.28), L.card.y + 240 + k * 200); g2.stroke();
      g2.globalAlpha = 1;
    }
    const pAge = faceNow() - postedAt;
    if (pAge < 3000) {
      const k = Math.min(1, pAge / 400) * (1 - Math.max(0, (pAge - 1800) / 1200));
      g2.globalAlpha = Math.max(0, k) * .75; g2.font = MONO(18); g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = A('ink3', 1);
      g2.fillText(sinkTo === 'kan' ? '信 在 路 上' : (sinkTo === 'trash' ? '已 入 纸 篓' : '已 收 进 匣'), PW / 2, L.card.y + L.card.h + 40);
      g2.globalAlpha = 1;
    }

    /* ── 光层: 字光 + 落笔光晕（夜里不被夜幕压·地基已验收） ── */
    hiG.clearRect(0, 0, PW, PH);
    hiG.textAlign = 'left'; hiG.textBaseline = 'alphabetic';
    const rM = L.rows.msg, lh = L.u * GRID.fonts.msgLh;
    hiG.globalAlpha = .3 * tide; hiG.font = SERIF(L.u * GRID.fonts.msg); hiG.fillStyle = A('paperHi', .9);
    let hy = rM.y + lh * .95;
    for (let li = 0; li < face.lines.length; li++) { if (hy > PH) break; hiG.fillText(face.lines[li], rM.x, hy); hy += lh; }
    hiG.globalAlpha = 1;

    /* 落笔位: 呼吸的微光晕横线（读态才有·写态让给 DOM 纸）——落在留言第一行之下；空纸更亮（静默引导） */
    if (state === 'read' && ART.side === 'front') {
      const few = !card.msg;
      const br = .5 + .5 * Math.sin(t / 1000 * 1.5);
      const lx = rM.x + Math.min(rM.w * .5, 168), ly = rM.y + lh * 1.35;
      const lg = hiG.createLinearGradient(lx - 168, ly, lx + 168, ly);
      const aC = (.16 + .14 * br) * (few ? 1.5 : 1);
      lg.addColorStop(0, A(GOLD, 0)); lg.addColorStop(.5, A(GOLD, aC)); lg.addColorStop(1, A(GOLD, 0));
      hiG.strokeStyle = lg; hiG.lineWidth = 1.4;
      hiG.beginPath(); hiG.moveTo(lx - 168, ly); hiG.lineTo(lx + 168, ly); hiG.stroke();
      const rg = hiG.createRadialGradient(lx, ly, 0, lx, ly, 92);
      rg.addColorStop(0, A(GOLD, .07 + .05 * br)); rg.addColorStop(1, A(GOLD, 0));
      hiG.fillStyle = rg; hiG.fillRect(lx - 92, ly - 92, 184, 184);
    }

    {
      const active = (typeof mode !== 'undefined' && mode === 'room' && viewFace === 1);   /* 只有灯语壁是活动面时编辑层/触摸层/灯才显示(盒态/别的面不显示) */
      if (active && ART.side === 'back' || ART.layer) {                      /* 背面时建层并贴卡; 层已存在时(翻回正面/离面)每帧继续管显隐 */
  const showArt = active && ART.side === 'back';               /* 12-06 修(Casey 图1/图2): 笔迹层=活动面且在背面才显示——以前只在 back 分支里贴/显隐, 翻回正面或离开面后层留在原地(图2 盖在六面体上); 第一次进背面 artRect 为空时没贴上就显示了(图1 缩在左上角) */
  syncArtLayer(L);                                                   /* 每帧都贴卡(正面也贴, 回背面时层已在卡上) */
  ART.layer.classList.toggle('on', showArt && !!ART.rect);          /* 没贴上卡之前不显示 */
  ART.layer.style.opacity = (ART.side === 'back' && (CORNER.active || CORNER.anim)) ? '0' : '';   /* 12-06 b2: 背面翻形时笔迹已画进纸画布·DOM 层隐(不用 display:none 以免丢事件) */
  if (ART.tools && !GEST.hold) toolsShow(showArt && !!ART.editing);
}
      syncGesture(L, active);                                                /* 12-01 卡011-5: 触摸层/灯对位·纸随手位移同步到两层 */
    }

    this.__drawn = true;
  }

  /* ══ 卡011-4 素面（11-30 · 版式稿 §四 / §五之二）: 用户的那一面——一支笔 · 贴一张图 · 宣纸底；画布可缩放 ══
     结构: 一层 DOM 画布 #lampArt 只盖在卡的屏幕矩形上(小盒与灯在卡外·不受影响), 自己吃指针事件(多指), 并拦住冒泡——
           宿主(gesture.js 在 document 层听触摸)就不会把「按着笔不动」误判成「摁住收回」。
     坐标: 笔迹存卡内单位(0..1)·与缩放无关; 视图 {scale, ox, oy} 把卡单位映到屏幕; 双指捏合=缩放视图·两指拖=平移(双指落在图上=缩放那张图)。
     笔: 只认第一指(isPrimary)·接触面过大不认(手掌)·速度仿提按(慢粗快细)·宽度指数平滑·中点二次平滑·起收笔出锋; 每一拍只画新增的那一段。
     撤: 一笔一撤(最后一笔或最后一张图)。贴图: 相册→缩到 ≤1024→IndexedDB 存图(RSIDB 原生·不进 LS)·卡上只记引用。
     保存: 不逐笔存——收笔 1.5s / 撤 / 贴图 / 离面 / pagehide; 第一次落笔即认领(from/to 落上·取连号·入册); 收笔回信面时生成缩略图(摞边/册页用)。
     暂时的门: 翻面手势是第 5 步——这一步用 ?side=back / 工具条「收笔」/ __lampDebug.flip()。 */
  const ART = {
    side: qs.get('side') === 'back' ? 'back' : 'front',
    tool: 'pen',                          /* pen: 手指是笔 | hand: 手指是手(平移) */
    view: { scale: 1, ox: 0, oy: 0 },     /* 卡单位 → 屏幕 */
    layer: null, lctx: null, rect: null, dpr: 1, tools: null, file: null,
    ptrs: {},                             /* 指针表: pointerId → {x, y}(屏幕 px) */
    cur: null,                            /* 正在写的一笔 */
    drag: null, pinch: null,              /* 单指拖(图/平移) · 双指捏合 */
    saveT: 0, card: null, store: null, imgs: {},
    /* 笔的参数(卡单位): 慢笔宽 .012·细到 .0035·速度系数 600(慢≈.0003/ms→粗·快≈.003/ms→细) */
    wMax: .014, wMin: .0035, speedK: 600, minPx: 1.5
  };
  function artRect(L) {                    /* 卡在屏幕上的矩形(CSS px): 纸坐标 → 页矩形 */
    if (typeof pageRect !== 'function') return null;
    const R = pageRect(); if (!R || !L) return null;
    return { x: R.x + L.card.x * R.w / L.Wp, y: R.y + L.card.y * R.h / L.Hp, w: L.card.w * R.w / L.Wp, h: L.card.h * R.h / L.Hp };
  }
  function screenToCard(x, y) {            /* 屏幕 px → 卡单位(含视图缩放/平移) */
    return screenToCardV(x, y, ART.view);
  }
  function screenToCardV(x, y, v) {
    const r = ART.rect;
    return { u: ((x - r.x) / Math.max(1, r.w) - v.ox) / v.scale, v: ((y - r.y) / Math.max(1, r.h) - v.oy) / v.scale };
  }
  function ensureArtLayer() {              /* 一次建: 画布 + 工具条(笔·撤·贴图·收笔) + 文件选择 */
    if (ART.layer) return;
    const cvA = document.createElement('canvas'); cvA.id = 'lampArt';   /* 12-06 修(Casey 图1): 建层时不带 on——默认 300×150 在 (0,0), 一建就显示会缩在左上角; 由每帧 toggle 决定 */
    document.body.appendChild(cvA);
    ART.layer = cvA; ART.lctx = cvA.getContext('2d');
    cvA.addEventListener('pointerdown', artDown, { passive: false });
    cvA.addEventListener('pointermove', artMove, { passive: false });
    cvA.addEventListener('pointerup', artUp, { passive: false });
    cvA.addEventListener('pointercancel', artUp, { passive: false });
    cvA.addEventListener('touchstart', function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false });   /* 拦住宿主的触摸监听(摁住收回/滚页) */
    cvA.addEventListener('touchmove', function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false });
    cvA.addEventListener('touchend', function (e) { e.stopPropagation(); }, { passive: false });
    const bar = document.createElement('div'); bar.id = 'lampTools';   /* 12-06 修(Casey iOS: 进背面工具栏退出一闪): 原建时带 on(可见)再被 toolsShow(false) 收起→闪一下; 建时不带类=默认隐藏(display:none) */
    const mk = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(); }); bar.appendChild(b); return b; };
    ART.bPen = mk('笔', function () { ART.tool = ART.tool === 'pen' ? 'hand' : 'pen'; syncTools(); });
    mk('撤', undoArt);
    mk('贴图', function () { ART.file && ART.file.click(); });
    mk('收笔', function () { if (ART.cur) endStroke(); saveArt(); setEdit(false); });   /* 12-06 Casey: 收笔=只退出编辑态(工具条·角标收起·留在背面素面); 回正面走翻面手势 */
    const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.style.display = 'none';
    fi.addEventListener('change', function () { if (fi.files && fi.files[0]) pickImage(fi.files[0]); fi.value = ''; });
    bar.appendChild(fi); ART.file = fi;
    document.body.appendChild(bar); ART.tools = bar;
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveArt(); });
    root.addEventListener('pagehide', saveArt);
    syncTools();
  }
  function setEdit(on) {                    /* 12-06 Casey: 编辑态唯一开关——标记 / 工具条 / 重画 art 层(角标·提示随之) 一起动; 任何地方不得直接改 ART.editing */
    if (!!ART.editing === !!on) { if (on && ART.lctx) drawArtLayer(); return; }
    ART.editing = !!on; toolsShow(!!on && ART.side === 'back'); if (ART.lctx) drawArtLayer();
  }
  function toolsShow(on) {                /* 12-03 #4/#6: 工具条落下/升起(on=自上落下·off=向上升起后隐藏) */
    const t = ART.tools; if (!t) return;
    if (on) { if (!t.classList.contains('on')) { t.classList.remove('off'); void t.offsetWidth; t.classList.add('on'); } }
    else if (t.classList.contains('on')) { t.classList.remove('on'); t.classList.add('off'); clearTimeout(ART.toolsT); ART.toolsT = setTimeout(function () { t.classList.remove('off'); }, 320); }
  }
  function syncTools() {
    if (!ART.tools) return;
    toolsShow(ART.side === 'back' && !!ART.editing);
    if (ART.side === 'back' && ART.lctx) drawArtLayer();       /* 12-06: 编辑态切换→直角标显隐(状态由 setEdit 独管, 这里只同步显示) */
    ART.layer.classList.toggle('on', ART.side === 'back');
    if (ART.bPen) { ART.bPen.classList.toggle('act', ART.tool === 'pen'); ART.bPen.textContent = ART.tool === 'pen' ? '笔' : '手'; }
  }
  function syncArtLayer(L) {               /* 每帧对位: 卡矩形变了就改画布尺寸并重画 */
    ensureArtLayer();
    const r = artRect(L); if (!r) return;
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const same = ART.rectA && Math.abs(ART.rectA.x - r.x) < .5 && Math.abs(ART.rectA.y - r.y) < .5 && Math.abs(ART.rectA.w - r.w) < .5 && Math.abs(ART.rectA.h - r.h) < .5 && ART.dpr === dpr;   /* 12-06 修(Casey 图1): 判「层已贴好」只认本函数自己写的 rectA——ART.rect 还被正面触摸层 syncGesture 每帧写, 第一次翻到背面时 same 误判为真→层停在默认 300×150 缩在左上角 */
    ART.rectA = r; ART.rect = r; ART.dpr = dpr;
    if (same) return;
    const s = ART.layer.style; s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px';
    ART.layer.width = Math.max(2, Math.round(r.w * dpr)); ART.layer.height = Math.max(3, Math.round(r.h * dpr));
    drawArtLayer();
  }
  /* ── 画 ── */
  function paintStroke(g, s, X, Y, W, sc) {   /* 一笔: 中点二次平滑; 宽度随点 */
    const pts = s && s.pts; if (!pts || !pts.length) return;
    g.strokeStyle = C(s.c || 'ink1'); g.lineCap = 'round'; g.lineJoin = 'round';
    if (pts.length === 1) { g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(X(pts[0][0]), Y(pts[0][1]), Math.max(.6, pts[0][2] * sc * W / 2), 0, 6.2832); g.fill(); return; }
    for (let i = 1; i < pts.length; i++) drawArtSegment(g, pts, i, X, Y, W, sc, g.strokeStyle);
  }
  function drawArtSegment(g, pts, i, X, Y, W, sc, col) {   /* 只画第 i 段(跟手: 每一拍只画新增) */
    const p0 = pts[i - 1], p1 = pts[i];
    g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = Math.max(.6, p0[2] * sc * W);
    g.beginPath();
    if (i === 1) { g.moveTo(X(p0[0]), Y(p0[1])); g.lineTo(X(p1[0]), Y(p1[1])); }
    else { const pm = pts[i - 2]; g.moveTo((X(pm[0]) + X(p0[0])) / 2, (Y(pm[1]) + Y(p0[1])) / 2); g.quadraticCurveTo(X(p0[0]), Y(p0[1]), (X(p0[0]) + X(p1[0])) / 2, (Y(p0[1]) + Y(p1[1])) / 2); }
    g.stroke();
  }
  function paintArt(g, W, H, card, view) { /* 整张素面(图 + 笔迹)画进任意 ctx: 编辑层 / 缩略图共用 */
    const a = (card && card.art) || {}, v = view || { scale: 1, ox: 0, oy: 0 };
    const X = u => (u * v.scale + v.ox) * W, Y = t => (t * v.scale + v.oy) * H;
    (a.images || []).forEach(function (im) { const img = ART.imgs[im.ref]; if (img) g.drawImage(img, X(im.x), Y(im.y), im.w * v.scale * W, im.h * v.scale * H); });
    (a.strokes || []).forEach(function (s) { paintStroke(g, s, X, Y, W, v.scale); });
    if (ART.cur) paintStroke(g, ART.cur, X, Y, W, v.scale);
  }
  function drawArtLayer() {
    if (!ART.lctx || !ART.rect) return;
    const g = ART.lctx, W = ART.layer.width, H = ART.layer.height;
    g.clearRect(0, 0, W, H);
    if (ART.card && ART.card.art && ART.card.art.paper && ART.card.art.paper.dye) { g.fillStyle = ART.card.art.paper.dye; g.fillRect(0, 0, W, H); }
    paintArt(g, W, H, ART.card, ART.view);
    if (!ART.editing) {                       /* 12-06 Casey: 背面未编辑态——背景一行提示「轻点开始写」(极淡·开门即隐) */
      const fs = Math.max(12, Math.min(W, H) * .045); g.font = fs + 'px Georgia,"Songti SC","STSong","SimSun",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = A('ink3', .32); g.fillText('轻点开始写', W / 2, H * .5); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    }
    if (ART.editing) {                       /* 12-06 Casey: 编辑态四角 L 形直角标——可写范围的边界(极淡墨·收笔即隐) */
      const arm = Math.min(W, H) * .06, m = Math.min(W, H) * .025; g.strokeStyle = A('ink3', .45); g.lineWidth = Math.max(1.5, Math.min(W, H) * .006); g.lineCap = 'square';   /* 12-06: dpr1 下 1px 太细看不清 */
      [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(function (q) { g.beginPath(); g.moveTo(q[0] + q[2] * arm, q[1]); g.lineTo(q[0], q[1]); g.lineTo(q[0], q[1] + q[3] * arm); g.stroke(); });
    }
  }
  function loadImg(ref) {                  /* 图只在 IndexedDB: 取 blob → objectURL → Image; 到位后重画 */
    if (ART.imgs[ref]) return Promise.resolve(ART.imgs[ref]);
    if (!root.RSIDB || ref.indexOf('idb:') !== 0) return Promise.resolve(null);
    return root.RSIDB.get(ref.slice(4)).then(function (blob) {
      if (!blob) return null;
      return new Promise(function (res) { const url = URL.createObjectURL(blob), im = new Image(); im.onload = function () { ART.imgs[ref] = im; res(im); }; im.onerror = function () { res(null); }; im.src = url; });
    });
  }
  function loadCardImgs(card) { const list = ((card && card.art && card.art.images) || []).map(function (im) { return loadImg(im.ref); }); return Promise.all(list); }
  function hitImage(p) {                    /* 命中哪张图(从上层往下) */
    const ims = (ART.card && ART.card.art && ART.card.art.images) || [];
    for (let i = ims.length - 1; i >= 0; i--) { const im = ims[i]; if (p.u >= im.x && p.u <= im.x + im.w && p.v >= im.y && p.v <= im.y + im.h) return i; }
    return -1;
  }
  /* ── 纸与册 ── */
  function loadArtStore() {
    const CD = root.RSCard; if (!CD) return;
    if (!ART.store) { let o = null; try { o = JSON.parse(localStorage.getItem(CD.KEY)); } catch (e) {} ART.store = (o && Array.isArray(o.cards)) ? o : CD.emptyStore(); }
    if (!ART.card) {
      const w = ART.store.cards.filter(function (x) { return x.status === 'writing'; }).sort(function (a, b) { return b.id - a.id; })[0];
      ART.card = w || null;
      if (w) loadCardImgs(w).then(function () { drawArtLayer(); });
    }
  }
  function claimSheet() {                   /* 第一次落笔即认领: from/to 落上·取连号·入册 */
    loadArtStore();
    const CD = root.RSCard; if (!CD || !ART.store) return null;
    if (ART.card) return ART.card;
    ART.card = CD.addCard(ART.store, { from: 'me', to: 'me', shape: (lastFace && lastFace.L && lastFace.L.land) ? 'landscape' : 'portrait' });   /* 12-05 卡形定本: 认领那刻按当前形写进卡·随卡走 */
    saveArt();
    return ART.card;
  }
  function saveArt() {                      /* 存: 走 RSData(LS 真相源 + IDB 镜像) */
    clearTimeout(ART.saveT); ART.saveT = 0;
    if (!ART.store || !root.RSCard || !root.RSData) return;
    /* 12-06 修(Casey「翻回正面卡丢在一边」): ART.store 是进面时的快照——正面正文/致/署名走别的路径直接改 LS, 快照没跟上; 整体写回会把它们覆盖成空白。
       解: 写回前以 LS 为底重新读入, 只把本卡的 art(笔迹/贴图/纸色) 覆盖上去 */
    try {
      const CD = root.RSCard; let fresh = null; try { fresh = JSON.parse(localStorage.getItem(CD.KEY)); } catch (e) {}
      if (fresh && Array.isArray(fresh.cards) && ART.card) {
        const mine = fresh.cards.filter(function (x) { return x.id === ART.card.id; })[0];
        if (mine) { const a0 = mine.art; Object.assign(mine, JSON.parse(JSON.stringify(ART.card))); mine.art = JSON.parse(JSON.stringify(ART.card.art || a0));
          const mi = fresh.cards.indexOf(mine); if (mi >= 0) fresh.cards[mi] = ART.card;   /* 12-06 根因修(Casey: 章拖不上去·笔迹只能写一次): 存档里放回**原对象**——签字板/写层攥着 ART.card 这个引用; 原先 ART.card = mine 换成新对象, 签字板手里的成了孤儿→之后的章/第二笔永远进不了存档 */
          Object.assign(ART.card, mine); ART.store = fresh; }   /* 本卡所有字段以 ART.card 为准(含 msg 等)·其余卡以 LS 为准 */
      }
    } catch (e) {}
    try { root.RSData.set(root.RSCard.KEY, JSON.stringify(ART.store)); } catch (e) {}
    lastFace && (lastFace.card = sheet());   /* 信面那边同步换上这张纸 */
  }
  function scheduleSave() { clearTimeout(ART.saveT); ART.saveT = setTimeout(saveArt, 1500); }   /* 停笔 1.5s 兜底 */
  function undoArt() {                      /* 一笔一撤: 最后一笔或最后一张图 */
    const a = ART.card && ART.card.art; if (!a) return;
    if (ART.cur) { ART.cur = null; drawArtLayer(); return; }
    if (a.images.length) a.images.pop(); else if (a.strokes.length) a.strokes.pop(); else return;
    drawArtLayer(); saveArt();
  }
  /* ── 笔 ── */
  function widthOf(speed) { const t = ART.wMax / (1 + speed * ART.speedK); return Math.max(ART.wMin, Math.min(ART.wMax, t)); }
  function artDown(e) {
    e.preventDefault(); e.stopPropagation();
    const chC = cornerHit(e.clientX, e.clientY);   /* 12-06 b2(Casey): 背面卡角 = 翻形手势(非编辑态; 编辑态 cornerHit 返回空→照画) */
    if (chC) { try { ART.layer.setPointerCapture(e.pointerId); } catch (err) {} cornerStart(e, chC); return; }
    /* 12-06 Casey: 工具条只在「轻点」进编辑态后落下——落笔是写不是开门; 开门判定在 artUp(未移动·未落墨·<350ms) */
    try { ART.layer.setPointerCapture(e.pointerId); } catch (err) {}
    ART.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(ART.ptrs).length === 1) gDown(e); else gCancel();   /* 12-01 卡011-5: 第一指起手势计时·第二指来=手势作废(交给捏合) */
    const ids = Object.keys(ART.ptrs);
    if (ids.length === 2) {                 /* 12-06 Casey: 背面禁捏合——第二指来只作废这一笔(缩放/平移是笔迹出界来源) */
      ART.cur = null; ART.drag = null; drawArtLayer(); return;
      ART.cur = null; ART.drag = null; drawArtLayer();
      const a = ART.ptrs[ids[0]], b = ART.ptrs[ids[1]];
      const mid = screenToCard((a.x + b.x) / 2, (a.y + b.y) / 2), hi = hitImage(mid);
      const im = (hi >= 0 && ART.card) ? ART.card.art.images[hi] : null;
      ART.pinch = { d0: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)), c0: mid, view0: { scale: ART.view.scale, ox: ART.view.ox, oy: ART.view.oy }, img: hi >= 0 ? hi : -1, im0: im ? { x: im.x, y: im.y, w: im.w, h: im.h } : null };
      return;
    }
    if (ids.length > 2) return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;                       /* 只认第一指 */
    /* 12-06 修(Casey iOS 背面整卡不可点/无笔迹): 原「接触面宽度>28=手掌不认」的过滤——iOS 报的触摸接触面宽度单位不同, 正常手指也被判成手掌→落笔与轻点全丢(卡角不走此过滤, 所以只有卡角能点)。接触面宽度各平台口径不一, 不可靠: 过滤退役, 单指规则已够 */
    const p = screenToCard(e.clientX, e.clientY);
    if (p.u < -0.02 || p.u > 1.02 || p.v < -0.02 || p.v > 1.02) return;         /* 卡外不算 */
    const hi = hitImage(p);
    if (hi >= 0) { ART.drag = { kind: 'img', i: hi, p0: p, im0: Object.assign({}, ART.card.art.images[hi]) }; return; }
    if (ART.tool !== 'pen') { ART.drag = { kind: 'pan', p0: p, view0: { scale: ART.view.scale, ox: ART.view.ox, oy: ART.view.oy } }; return; }
    if (!ART.editing) { ART.cur = { c: 'ink1', pts: [], t0: 0, t: 0, w: 0, _tap: true }; return; }   /* 12-06 Casey 定本: 翻到背面不可写——轻点才进编辑态; 这里只记一个「候选轻点」(artUp 判定) */
    const card = claimSheet(); if (!card) return;
    const now = e.timeStamp || performance.now();
    ART.cur = { c: 'ink1', pts: [[Math.max(0, Math.min(1, p.u)), Math.max(0, Math.min(1, p.v)), ART.wMax * .55]], t0: now, t: now, w: ART.wMax * .55 };
    drawArtLayer();                                                                   /* 起笔一个点 */
  }
  function artMove(e) {
    if (CORNER.active && e.pointerId === CORNER.id) { e.preventDefault(); e.stopPropagation(); gMove(e); return; }   /* 12-06 b2: 卡角手势·角度跟手走 gMove 角分支 */
    if (!ART.ptrs[e.pointerId]) return;
    e.preventDefault(); e.stopPropagation();
    ART.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (GEST.hold) { gMove(e); return; } gMove(e);                      /* 12-01 卡011-5: 对纸态=手势(不是笔)·否则只记位移(slop 杀计时) */
    if (ART.pinch) { applyPinch(); return; }
    const p = screenToCard(e.clientX, e.clientY);
    if (ART.drag && ART.drag.kind === 'img') {        /* 挪图 */
      const im = ART.card.art.images[ART.drag.i];
      im.x = ART.drag.im0.x + (p.u - ART.drag.p0.u); im.y = ART.drag.im0.y + (p.v - ART.drag.p0.v);
      drawArtLayer(); return;
    }
    if (ART.drag && ART.drag.kind === 'pan') {        /* 平移视图 */
      const v = ART.view, k = ART.drag.view0.scale;
      v.ox = clampView(ART.drag.view0.ox + (p.u - ART.drag.p0.u) * k, k); v.oy = clampView(ART.drag.view0.oy + (p.v - ART.drag.p0.v) * k, k);
      drawArtLayer(); return;
    }
    if (!ART.cur || ART.cur._tap) return;                           /* 12-06: 非编辑态的候选轻点不记点(动了就不是轻点·artUp 丢弃) */
    const pts = ART.cur.pts, last = pts[pts.length - 1];
    const d = Math.hypot(p.u - last[0], p.v - last[1]);
    if (d * ART.rect.w < ART.minPx) return;          /* 太密不记 */
    const now = e.timeStamp || performance.now();
    const speed = d / Math.max(1, now - ART.cur.t); ART.cur.t = now;
    ART.cur.w = ART.cur.w * .6 + widthOf(speed) * .4;   /* 宽度指数平滑 */
    pts.push([Math.max(0, Math.min(1, p.u)), Math.max(0, Math.min(1, p.v)), ART.cur.w]);   /* 12-06 Casey: 笔迹钳在卡内——出卡贴边走 */
    GEST.inked = true; clearTimeout(GEST.timer);                       /* 已动即笔: 这一按落过墨·再停也不触发对纸 */
    if (pts.length > 600) { endStroke(); return; }   /* 一笔上限 */
    drawArtSegment(ART.lctx, pts, pts.length - 1, function (u) { return (u * ART.view.scale + ART.view.ox) * ART.layer.width; }, function (t) { return (t * ART.view.scale + ART.view.oy) * ART.layer.height; }, ART.layer.width, ART.view.scale, C(ART.cur.c));
  }
  function clampView(o, k) { return Math.min(0, Math.max(1 - k, o)); }
  function applyPinch() {                  /* 捏合: 落在图上=缩那张图; 否则缩放视图(起手中点跟着走·两指拖=平移) */
    const ids = Object.keys(ART.ptrs); if (ids.length < 2 || !ART.pinch) return;
    const a = ART.ptrs[ids[0]], b = ART.ptrs[ids[1]], P0 = ART.pinch, v0 = P0.view0;
    const d = Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)), k = d / P0.d0;
    const mid = screenToCardV((a.x + b.x) / 2, (a.y + b.y) / 2, v0);   /* 用起手时的视图算, 坐标才稳 */
    if (P0.img >= 0 && ART.card) {
      const im = ART.card.art.images[P0.img], i0 = P0.im0;
      im.w = Math.max(.05, Math.min(2, i0.w * k)); im.h = i0.h * (im.w / i0.w);
      im.x = mid.u - im.w / 2; im.y = mid.v - im.h / 2;   /* 图跟中点走 */
    } else {
      const v = ART.view, ns = Math.max(1, Math.min(3, v0.scale * k));
      v.scale = ns;                                           /* 起手中点下的那个卡点, 始终跟现在的中点 */
      v.ox = clampView(mid.u - (P0.c0.u - v0.ox) * (ns / v0.scale), ns);
      v.oy = clampView(mid.v - (P0.c0.v - v0.oy) * (ns / v0.scale), ns);
    }
    drawArtLayer();
  }
  function artUp(e) {
    if (CORNER.active && e.pointerId === CORNER.id) { gUp(e); return; }   /* 12-06 b2: 卡角手势收尾走 gUp 角分支(翻形/弹回/轻点进编辑) */
    if (GEST.id === e.pointerId) { const wasHeld = GEST.hold; gUp(e); if (wasHeld) { delete ART.ptrs[e.pointerId]; return; } }   /* 12-01 卡011-5: 对纸态松手也必须把指针从表里删掉(否则下一次落指被当成第二指·手势被取消) */
    delete ART.ptrs[e.pointerId];
    if (ART.pinch) { if (Object.keys(ART.ptrs).length < 2) { ART.pinch = null; scheduleSave(); } return; }
    if (ART.drag) { ART.drag = null; scheduleSave(); return; }
    /* 12-06 Casey: 轻点判定——按下起了一个点但未移动·未落墨(inked 只在 move 时置)·<350ms = 轻点。卡内轻点=进编辑态(工具条落下·那一个点不入卡); 卡外轻点=收笔退出 */
    const dur = (e.timeStamp || performance.now()) - (GEST.t0 || 0), tap = !GEST.moved && !GEST.inked && dur < GEST.holdMs && ART.cur && (ART.cur._tap || ART.cur.pts.length <= 1);
    if (tap) { ART.cur = null; drawArtLayer(); }
    if (ART.cur && ART.cur._tap) { ART.cur = null; return; }            /* 12-06: 非编辑态按住拖动 = 不是轻点也不是写字(没开门)·丢弃 */
    if (ART.cur) { endStroke(); return; }
    if (tap) { const p = screenToCard(e.clientX, e.clientY); const inside = p.u >= 0 && p.u <= 1 && p.v >= 0 && p.v <= 1;
      if (inside) setEdit(true); else setEdit(false); }
  }
  function endStroke() {                   /* 收笔: 出锋(首尾变细)·入卡·约存 */
    const s = ART.cur; ART.cur = null; if (!s || !ART.card) return;
    const n = s.pts.length;
    if (n >= 4) { s.pts[0][2] *= .45; s.pts[1][2] *= .75; s.pts[n - 1][2] *= .45; s.pts[n - 2][2] *= .75; }
    ART.card.art.strokes.push(s);
    drawArtLayer(); scheduleSave();
  }
  /* ── 贴图 / 翻面 / 缩略图 ── */
  async function pickImage(file) {
    if (!file || !/^image\//.test(file.type)) return;
    const card = claimSheet(); if (!card) return;
    let bmp = null;
    try { bmp = await createImageBitmap(file); } catch (e) { bmp = null; }
    if (!bmp) { bmp = await new Promise(function (res) { const im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = URL.createObjectURL(file); }); }
    if (!bmp) return;
    const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height)), cw = Math.max(1, Math.round(bmp.width * k)), chh = Math.max(1, Math.round(bmp.height * k));
    const cvI = document.createElement('canvas'); cvI.width = cw; cvI.height = chh; cvI.getContext('2d').drawImage(bmp, 0, 0, cw, chh);
    const blob = await new Promise(function (res) { cvI.toBlob(res, 'image/jpeg', .9); });
    if (!blob) return;
    const key = 'rushi.img.' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    if (root.RSIDB) await root.RSIDB.set(key, blob);   /* 图只进 IDB(不进 LS)——备份带图待补(P 卡) */
    const iw = .5, ih = Math.min(.9, iw * chh / cw);
    card.art.images.push({ ref: 'idb:' + key, x: .5 - iw / 2, y: .42 - ih / 2, w: iw, h: ih, rot: 0 });
    await loadImg('idb:' + key); drawArtLayer(); scheduleSave();
  }
  async function makeThumb() {             /* 缩略图给摞边/册页: 素面整张画成 256×384 */
    const card = ART.card; if (!card || !card.art) return;
    await loadCardImgs(card);
    const cvT = document.createElement('canvas'); cvT.width = 256; cvT.height = 384; const gT = cvT.getContext('2d');
    gT.fillStyle = C('paperHi'); gT.fillRect(0, 0, 256, 384);
    paintArt(gT, 256, 384, card, { scale: 1, ox: 0, oy: 0 });
    const blob = await new Promise(function (res) { cvT.toBlob(res, 'image/jpeg', .85); });
    if (blob && root.RSIDB) { const key = 'rushi.img.thumb.' + card.id; await root.RSIDB.set(key, blob); card.art.thumb = 'idb:' + key; }
    saveArt();
  }
  function flipSide(to) {                  /* 翻面(第 5 步换真手势): 回信面=收笔(存+缩略图) */
    const was = ART.side; ART.side = to === 'back' ? 'back' : 'front';
    if (was === ART.side) return;
    if (ART.side === 'front') { if (ART.cur) endStroke(); saveArt(); makeThumb(); ART.view = { scale: 1, ox: 0, oy: 0 }; }   /* 12-06: 回信面=退出编辑态(工具条不残留·直角标不残留) */
    else { loadArtStore(); }
    syncTools();
    if (ART.side === 'front') { ART.layer && ART.layer.classList.remove('on'); setEdit(false); }   /* 12-03 #6: 翻回信面=退出编辑·工具条收回 */
  }
  function artSleep() { if (ART.side === 'back' || ART.card) { if (ART.cur) endStroke(); saveArt(); } setEdit(false); if (ART.layer) ART.layer.classList.remove('on'); if (ART.tools) { clearTimeout(ART.toolsT); ART.tools.classList.remove('on'); ART.tools.classList.remove('off'); } }   /* 12-04 加固: 离面直接清工具条(不靠 toolsShow 的 320ms 定时器——离面后定时器可能不跑·off 态(仍 display:flex)会挂住) */
  function artWake() { const front = (typeof mode === 'undefined') || (mode === 'room' && viewFace === 1); if (ART.side === 'back' && front) { ART.layer && ART.layer.classList.add('on'); toolsShow(false); } }   /* 12-04 加固: 只有灯语壁在前台(mode==room·viewFace==1)才开编辑层——wake 被越权调用(如 restorePageCanvas 旧写法)也不会把字迹漏到盒态 */   /* 12-03 #6: 回到素面不自动出工具·落笔/轻触才升起 */

  /* ══ 卡011-8 邮路切读者（12-02）: 写层的字写进卡 · 旧键只读不写 · 物候架读卡 · 契约壁读卡 ══
     真相: 卡(rushi.card.v1)是唯一真相源; 旧 DOM 写层只是键盘——输入/去向/署名实时写进当前卡(认领在第一次落字);
     旧信流(私藏/拖拽投刊/旧键 rushi.lamp.mail.v1)在卡片路径下退役——卡上路的唯一出口 = 第 5 步手势上滑;
     物候架信标签从卡读(sent/received); 契约壁 mail.sent 时读卡(串码一行淡墨 3s)——捺印留印鉴栏卡(出生欠账)。 */
  function syncDraftToCard(now) {                              /* 写层 → 卡: 第一次落字即认领(from me·to me)·然后只改这张; now=true 立即存(收笔/认领), 否则 1.5s 兜底 */
    const CD = root.RSCard; if (!CD) return;
    const body = draft.body || '';
    const fresh = !ART.card;                                   /* 这一下会不会认领(新卡) */
    const card = claimSheet(); if (!card) return;
    card.msg = body.slice(0, CD.MSG_MAX);
    card.to = (draft.to === 'kan' || draft.to === 'rushi') ? 'rushi' : 'me';   /* 朋友(外邮路)出生期未通·不开; 致菜单写 draft.to='rushi'·老路径写 'kan' */
    card.signed = !!draft.signed;
    if (!card.ts) card.ts = Date.now();                        /* 落笔日: 第一次落字那一刻 */
    if (now || fresh) saveArt(); else scheduleSave();          /* 认领那一刻与收笔那一刻立即落盘(不等兜底) */
  }
  function loadCardIntoDraft() {                               /* 卡 → 写层: 开写层时把卡上已有的字带进来(不认领·只读) */
    const c = sheet(); if (!c || !root.RSCard) return false;
    draft.body = c.msg || ''; ta.value = draft.body;
    draft.to = c.to === 'rushi' ? 'kan' : 'me';
    draft.signed = !!c.signed;
    return true;
  }

  /* ══ 卡011-5 手势（12-01 · 版式稿 §五·补 / §七）: 轻点进编辑 · 按住≈350ms 对纸 · 先定轴 · 左右翻面 · 上滑灯三段发出 · 下滑红光丢却 · 松手/回拉退回 · 已动即笔 · 未认领之纸灯不亮 ══
     两个态: 对纸态(默认·手指是手) ↔ 编辑态(轻点之后: 信面=旧 DOM 写层; 素面=手指是笔)。
     按住不动一息(350ms·位移<8px)=对纸动作: 先定轴(最初几毫米定左右/上下·定了不换) →
       左右=翻面(纸随手·过 30% 卡宽松手即翻) · 上=出手(灯三段 12/35/50%·过 50% 松手即发) · 下=丢却(红光同构·过 50% 入纸篓);
       任意阶段松手或回拉=弹回。已动即笔: 编辑态里这一按只要落过墨, 停下再久也不触发对纸。未认领之纸(from/to 都空)灯不亮·滑了只弹回。
     灯: #lampLamp 一条软光在卡上方(拓黄·丢却转朱红暗调); 灯与工具条二选一(对纸时工具条让位)。
     触感走 RSSPRING.haptic(默认开·?haptic=0 关·Casey 12-14 定·iOS 无震动词→声补偿待接)。参数: ?hold=ms ?flip=卡宽比例 ?pull1/2/3=卡高比例 */
  const CORNER = { active: false, id: null, cx: 0, cy: 0, a0: 0, a: 0, corner: null };   /* 12-05 卡角轻拉翻形: 按在卡角→卡跟手旋转·≥45° 松手翻形·否则弹回 */
  const GEST = {
    holdMs: +(qs.get('hold') || 350), slop: 8, flipK: +(qs.get('flip') || .30),
    p1: +(qs.get('pull1') || .12), p2: +(qs.get('pull2') || .35), p3: +(qs.get('pull3') || .50),
    id: null, x0: 0, y0: 0, t0: 0, timer: 0, hold: false, axis: null, dx: 0, dy: 0, moved: false, inked: false,
    stage: 0, dir: 'up', frac: 0, off: { x: 0, y: 0 }, anim: null, sendT: -1, sendK: 0, sending: false,
    touch: null, lamp: null, lastTf: ''
  };
  function hapt(kind) { try { if (typeof RSSPRING !== 'undefined') RSSPRING.haptic(kind); } catch (e) {} }
  function ensureGestureDom() {             /* 信面那层透明触摸层 + 卡上方的灯 */
    if (GEST.touch) return;
    const t = document.createElement('div'); t.id = 'lampTouch';
    t.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); try { t.setPointerCapture(e.pointerId); } catch (err) {} gDown(e); }, { passive: false });
    t.addEventListener('pointermove', function (e) { if (!GEST.id && !CORNER.active) return; e.preventDefault(); e.stopPropagation(); gMove(e); }, { passive: false });
    t.addEventListener('pointerup', function (e) { if (!GEST.id && !CORNER.active) return; e.stopPropagation(); gUp(e); }, { passive: false });
    t.addEventListener('pointercancel', function (e) { if (!GEST.id && !CORNER.active) return; gUp(e, true); }, { passive: false });
    /* 12-05 卡角翻形修(Casey 真机「卡住了」): 鼠标/手指拉出 #lampTouch 区域再松手——capture 在部分环境不可靠, window 兜底收 pointerup(任何位置松手都算) */
    window.addEventListener('pointerup', function (e) { if (CORNER.active && e.pointerId === CORNER.id) gUp(e); }, true);
    window.addEventListener('pointercancel', function (e) { if (CORNER.active && e.pointerId === CORNER.id) gUp(e, true); }, true);
    window.addEventListener('blur', function () { if (CORNER.active) gUp({ pointerId: CORNER.id, timeStamp: performance.now() }, true); }, true);
    ['touchstart', 'touchmove', 'touchend'].forEach(function (ty) { t.addEventListener(ty, function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false }); });
    document.body.appendChild(t); GEST.touch = t;
    const lp = document.createElement('div'); lp.id = 'lampLamp'; document.body.appendChild(lp); GEST.lamp = lp;
  }
  function syncGesture(L, active) {          /* 每帧对位: 触摸层只盖卡; 灯在卡上方; 纸随手的位移同步到两层 */
    ensureGestureDom();
    const r = artRect(L); if (!r) return;
    ART.rect = r;
    const front = ART.side === 'front';
    const s = GEST.touch.style;
    s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px';
    GEST.touch.style.display = (active && front) ? 'block' : 'none';
    const ls = GEST.lamp.style;
    ls.left = (r.x + r.w * .2) + 'px'; ls.top = (r.y - 22) + 'px'; ls.width = (r.w * .6) + 'px';
    const tf = 'translate(' + GEST.off.x.toFixed(1) + 'px,' + GEST.off.y.toFixed(1) + 'px)' + (GEST.sendK > 0 ? ' translateY(' + (-GEST.sendK * 70).toFixed(1) + 'px)' : '');
    if (tf !== GEST.lastTf) { GEST.lastTf = tf; ART.layer && (ART.layer.style.transform = tf); GEST.touch.style.transform = tf; if (ART.layer) ART.layer.style.opacity = String(1 - GEST.sendK); }
  }
  function lampUpdate(frac, dir, stage) {   /* 灯: 亮(≥12%)·满(≥35%)·发出(≥50%); 丢却转红 */
    const lp = GEST.lamp; if (!lp) return;
    lp.classList.toggle('red', dir === 'down');
    lp.style.opacity = stage ? String(.25 + .75 * Math.min(1, frac / GEST.p2)) : '0';
    lp.style.transform = 'scaleX(' + (.5 + .5 * Math.min(1, frac / GEST.p2)).toFixed(3) + ')';
  }
  function cornerHit(x, y) {                 /* 四角热区: 边长 = 卡短边 × GRID.cornerR */
    const L = lastFace && lastFace.L; if (!L || state === 'write') return null;
    if (ART.side === 'back' && ART.editing) return null;   /* 12-06 b2(Casey): 背面非编辑态也可拉角翻形; 编辑态整卡是画布·角上起笔照画 */
    const R = RS(), k = R.w / L.Wp, c = L.card, sz = Math.min(c.w, c.h) * GRID.cornerR;   /* 热区边长(纸 px·与下面 px/py 同尺) */
    const px = (x - R.x) / k, py = (y - R.y) / (R.h / L.Hp);                              /* 纸 px: x/y 各按页宽/页高换算(满屏面页=整屏) */
    const corners = { tl: [c.x, c.y], tr: [c.x + c.w, c.y], bl: [c.x, c.y + c.h], br: [c.x + c.w, c.y + c.h] };
    for (const key in corners) { const q = corners[key]; if (Math.abs(px - q[0]) <= sz && Math.abs(py - q[1]) <= sz) return key; }
    return null;
  }
  function cornerStart(e, ch) {             /* 12-06: 卡角翻形起手抽成函数——正面 gDown / 背面 artDown 同用 */
    CORNER.active = true; CORNER.id = e.pointerId; CORNER.corner = ch; CORNER.a = 0;
    CORNER.moved = false; CORNER.x0 = e.clientX; CORNER.y0 = e.clientY; CORNER.t0 = e.timeStamp || performance.now();   /* 12-06: 记起点/起手时刻——没移动就松手=轻点 */
    const L = lastFace.L, R = RS(), k = R.w / L.Wp, c = L.card;
    CORNER.cx = R.x + (c.x + c.w / 2) * k; CORNER.cy = R.y + (c.y + c.h / 2) * (R.h / L.Hp);
    CORNER.a0 = Math.atan2(e.clientY - CORNER.cy, e.clientX - CORNER.cx);
    clearTimeout(GEST.timer); GEST.id = null; hapt('panel');
  }
  function gDown(e) {
    const ch = cornerHit(e.clientX, e.clientY);
    if (ch) { cornerStart(e, ch); return; }    /* 卡角: 翻形手势起手——不走对纸计时 */
    GEST.id = e.pointerId; GEST.x0 = e.clientX; GEST.y0 = e.clientY; GEST.t0 = e.timeStamp || performance.now();
    GEST.moved = false; GEST.inked = false; GEST.hold = false; GEST.axis = null; GEST.dx = GEST.dy = 0; GEST.stage = 0; GEST.frac = 0;
    clearTimeout(GEST.timer);
    GEST.timer = setTimeout(function () { if (GEST.id !== null && !GEST.moved && !GEST.inked && !GEST.sending) enterHold(); }, GEST.holdMs);
  }
  function enterHold() {                     /* 对纸态: 灯亮一线·触感·这一按若有笔迹作废·工具条让位 */
    GEST.hold = true; hapt('panel');
    if (ART.cur) { ART.cur = null; drawArtLayer(); }
    if (ART.tools) ART.tools.classList.remove('on');
    lampUpdate(0, GEST.dir, 0);
  }
  function gMove(e) {
    if (CORNER.active && e.pointerId === CORNER.id) {
      if (Math.hypot(e.clientX - CORNER.x0, e.clientY - CORNER.y0) > GEST.slop) CORNER.moved = true;   /* 12-06: 真移动了才算翻形手势 */
      const a = Math.atan2(e.clientY - CORNER.cy, e.clientX - CORNER.cx);
      CORNER.a = a - CORNER.a0; if (CORNER.a > Math.PI) CORNER.a -= 2 * Math.PI; if (CORNER.a < -Math.PI) CORNER.a += 2 * Math.PI;
      return true;
    }
    if (!GEST.hold) { if (Math.hypot(e.clientX - GEST.x0, e.clientY - GEST.y0) > GEST.slop) { GEST.moved = true; clearTimeout(GEST.timer); } return false; }
    const r = ART.rect; if (!r) return false;
    GEST.dx = e.clientX - GEST.x0; GEST.dy = e.clientY - GEST.y0;
    if (!GEST.axis && Math.hypot(GEST.dx, GEST.dy) > 10) GEST.axis = Math.abs(GEST.dx) > Math.abs(GEST.dy) ? 'x' : 'y';   /* 先定轴·定了不换 */
    const sheet_ = TRASH.open ? (trashCard() || sheet()) : sheet(), blank = root.RSCard ? root.RSCard.isBlank(sheet_) : true;
    if (GEST.axis === 'x') { GEST.off.x = GEST.dx; GEST.off.y = 0; GEST.stage = 0; lampUpdate(0, GEST.dir, 0); return true; }
    if (GEST.axis === 'y') {
      GEST.dir = GEST.dy < 0 ? 'up' : 'down';
      GEST.frac = Math.min(1, Math.abs(GEST.dy) / Math.max(1, r.h));
      const st = blank ? 0 : (GEST.frac >= GEST.p3 ? 3 : GEST.frac >= GEST.p2 ? 2 : GEST.frac >= GEST.p1 ? 1 : 0);
      if (st !== GEST.stage) { if (st === 1) hapt('panel'); if (st === 2) hapt('seal'); GEST.stage = st; }
      GEST.off.x = 0; GEST.off.y = GEST.dy * (blank ? .25 : .55);          /* 纸随手(微黏·未认领之纸更钝) */
      lampUpdate(blank ? 0 : GEST.frac, GEST.dir, GEST.stage);
      return true;
    }
    return true;
  }
  function gUp(e, cancelled) {
    if (CORNER.active && e.pointerId === CORNER.id) {
      CORNER.active = false; CORNER.id = null;
      const durC = (e.timeStamp || performance.now()) - (CORNER.t0 || 0);
      if (!cancelled && !CORNER.moved && durC < GEST.holdMs) {           /* 12-06 修(Casey b1 + card-trash 根因): 角上按住不动就松手 = 普通轻点, 不当翻形——篓(右下)/致(左上) 不再被角热区吃掉 */
        CORNER.a = 0; CORNER.anim = null;
        if (ART.side === 'front') onTap(e.clientX, e.clientY); else setEdit(true);   /* 背面角上轻点 = 和点卡面一样进编辑态(12-06 b2) */
        return;
      }
      const deg = CORNER.a * 180 / Math.PI;
      if (!cancelled && Math.abs(deg) >= GRID.flipDeg) flipCardShape(); else CORNER.anim = { t0: performance.now(), from: CORNER.a, dur: 320 };
      return;
    }
    clearTimeout(GEST.timer);
    const wasHold = GEST.hold, dur = (e.timeStamp || performance.now()) - GEST.t0;
    GEST.id = null;
    if (wasHold) {
      GEST.hold = false;
      const r = ART.rect || { w: 1, h: 1 };
      const flip = GEST.axis === 'x' && Math.abs(GEST.dx) >= GEST.flipK * r.w;
      const go = !cancelled && GEST.axis === 'y' && GEST.stage === 3;
      if (TRASH.open) {                                                                               /* 12-02 卡011-6: 篓内——左右换卡·上滑取回·下滑回摞·不翻面不发出 */
        if (flip) { trashStep(GEST.dx > 0 ? -1 : 1); return; }
        if (go) { if (GEST.dir === 'up') restoreSheet(); else { resetOff(); closeTrash(); } return; }
        springBack(); return;
      }
      if (flip) { resetOff(); flipSide(ART.side === 'front' ? 'back' : 'front'); return; }
      if (go) { if (GEST.dir === 'up') sendSheet(); else trashSheet(); return; }
      springBack();
      return;
    }
    resetOff();
    if (!cancelled && !GEST.moved && !GEST.inked && dur < GEST.holdMs) onTap(e.clientX, e.clientY);   /* 轻点=进编辑 */
  }
  function flipCardShape() {                /* 翻形: 新纸改默认形 + 记偏好; 已认领的卡改 card.shape; 内容按新格子表重排(签名/章/贴图按格子比例重落位) */
    const next = (lastFace && lastFace.L && lastFace.L.land) ? 'portrait' : 'landscape';   /* 新形 = 当前形的反面 */
    try { localStorage.setItem('rushi.card.shape.pref', next); } catch (e) {}                    /* 偏好: 下次进灯语墙默认用它 */
    if (ART.card) saveArt();                                            /* 12-06 b2: 背面翻形前先存——刚画的笔迹(1.5s 兜底前)不丢 */
    loadArtStore();                                                                                 /* 已认领的卡: 形写回 store 里的那张(不是 sheet() 的临时副本) */
    const sc = ART.card && ART.store && ART.store.cards.filter(function (x) { return x.id === ART.card.id; })[0];
    if (sc) { sc.shape = next; saveArt(); }
    CORNER.a = 0; CORNER.anim = null; hapt('seal');
    lastFace = null;                                     /* 下一帧 faceLayout 按新形重算格子 */
  }
  function cornerRot(now) {                   /* 松手弹回: 角度回 0(easeOutCubic 320ms) */
    if (!CORNER.anim) return CORNER.a;
    const t = Math.min(1, (now - CORNER.anim.t0) / CORNER.anim.dur), k = Math.pow(1 - t, 3);
    const a = CORNER.anim.from * k; CORNER.a = a; if (t >= 1) { CORNER.anim = null; CORNER.a = 0; } return a;   /* 12-05 修二: 角度写回 CORNER.a(动画走完归零)——否则弹回后卡停在斜位 */
  }
  function resetOff() { GEST.off.x = 0; GEST.off.y = 0; GEST.anim = null; GEST.stage = 0; GEST.frac = 0; lampUpdate(0, GEST.dir, 0); if (ART.side === 'back') toolsShow(!!ART.editing); }   /* 12-03 #6: 只在编辑态回升 */
  function springBack() {                    /* 弹回: 纸回原位·灯灭(320ms · 果里果气收尾) */
    GEST.anim = { t0: performance.now(), from: { x: GEST.off.x, y: GEST.off.y } };
    GEST.stage = 0; GEST.frac = 0; lampUpdate(0, GEST.dir, 0);
    if (ART.side === 'back') toolsShow(!!ART.editing);
  }
  function gestFrame(now) {                  /* 每帧: 弹回缓动 / 发出淡出 */
    if (GEST.anim) {
      const t = Math.min(1, (now - GEST.anim.t0) / 320), k = Math.pow(1 - t, 3);          /* easeOutCubic: 从拖到的位置 back 到 0(起快收缓) */
      GEST.off.x = GEST.anim.from.x * k; GEST.off.y = GEST.anim.from.y * k;
      if (t >= 1) GEST.anim = null;
    }
    if (RISE.t0 > -1e17 && now - RISE.t0 >= RISE.ms) { RISE.t0 = -1e18; TRASH.flash = now; }                  /* 12-02 卡011-7: 浮到位·灯亮一下 */
    if (TRASH.flash > -1e17) {                                                                    /* 12-02 卡011-6: 取回·灯亮一下(600ms) */
      const ft = (now - TRASH.flash) / 600;
      if (ft < 1) lampUpdate(.4 * (1 - ft), 'up', 1); else { TRASH.flash = -1e18; lampUpdate(0, 'up', 0); }
    }
    if (GEST.sendT >= 0) {
      const t = Math.min(1, (now - GEST.sendT) / 520);
      GEST.sendK = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   /* easeInOutQuad: 升入光中淡出 */
      if (t >= 1) { GEST.sendT = -1; GEST.sending = false; afterLeave(); }
    }
  }
  function onTap(x, y) {                     /* 轻点进编辑(信面): 点到哪格编哪格——留言=键盘(旧写层) · 致=去向菜单 */
    if (ART.side !== 'front') { setEdit(false); return; }   /* 12-06 Casey: 背面编辑态·卡外轻点 = 收笔退出 */
    const p = screenToCard(x, y);
    if (inTrashMark(p)) { if (TRASH.open) closeTrash(); else openTrash(); resetOff(); return; }   /* 12-02 卡011-6: 右下「篓」= 进篓/回摞 */
    if (TRASH.open) return;                                                                  /* 篓内不编辑 */
    const L = lastFace && lastFace.L, cr = L && L.card, rr = ART.rect;                  /* 12-04 Casey 规范②: 点到哪格进哪格(致→菜单 / 正文→键盘 / 署名→签字版 / 其他不开)
       zoneAt 吃的是纸 px(与 faceLayout 同尺)——这里把屏幕坐标按卡的屏幕矩形→纸矩形线性换算(screenToCard 给的是 0..1 卡单位·两套坐标不能混) */
    if (!L || !cr || !rr) return;
    const z = zoneAt({ u: cr.x + p.u * cr.w, v: cr.y + p.v * cr.h });
    if (z) openWrite(z);
  }
  function sendSheet() {                     /* 发出: 认账(status→sent)·契约壁亮光(mail.sent)·物候架到货(lamp.letter)·纸升入光中 */
    const card = claimSheet(); if (!card || !root.RSCard) { springBack(); return; }
    if (root.RSCard.isBlank(card) || !root.RSCard.canSend(card)) { if (card && !root.RSCard.isBlank(card) && !root.RSCard.hasSeal(card)) noSealKick(); springBack(); return; }   /* 12-04: 没盖章→抖一下·灯红 */
    root.RSCard.send(card, Date.now()); saveArt();
    hapt('seal');
    try {
      bus.emit({ type: 'mail.sent', from: id, to: 'box', payload: { card: card } });                      /* 邮路第一段: 契约壁亮新光 */
      bus.emit({ type: 'lamp.letter', from: id, letter: { from: card.from, to: card.to === 'rushi' ? 'kan' : card.to, body: card.msg, ts: card.ts, kind: 'letter' } });   /* 物候架片册到货(现有监听) */
    } catch (e) {}
    postedAt = faceNow(); sinkAt = faceNow(); sinkTo = card.to === 'me' ? 'me' : 'kan';
    try { schedulePostmanReply(); } catch (e) {}                                          /* 12-02 卡011-8: 萤火巷邮差回信沿用(旧投刊路径退役后由这里接) */
    GEST.sending = true; GEST.sendT = performance.now(); GEST.off.x = 0; GEST.off.y = 0; GEST.stage = 0;
  }
  function trashSheet() {                    /* 丢却: 入纸篓(status→trashed·三日清是第 6 步) */
    const card = claimSheet(); if (!card || !root.RSCard) { springBack(); return; }
    if (root.RSCard.isBlank(card) || !root.RSCard.canTrash(card)) { springBack(); return; }
    root.RSCard.trash(card, Date.now()); saveArt();
    hapt('seal');
    postedAt = faceNow(); sinkAt = faceNow(); sinkTo = 'trash';
    GEST.sending = true; GEST.sendT = performance.now(); GEST.off.x = 0; GEST.off.y = 0; GEST.stage = 0;
  }
  function afterLeave() {                    /* 纸走了: 下一张(第 7 步做「浮上来」的动画·这里先直接换) */
    GEST.sendK = 0; lampUpdate(0, GEST.dir, 0);
    TRASH.open = false; TRASH.list = null;                                                       /* 12-02 卡011-6: 取回后回摞 */
    ART.card = null; blankSheet = null; ART.view = { scale: 1, ox: 0, oy: 0 }; ART.imgs = {};
    loadArtStore(); drawArtLayer();
    RISE.t0 = performance.now();                                                                 /* 12-02 卡011-7: 下一张从下方浮上来(700ms) */
    if (ART.side === 'back') flipSide('front'); else syncTools();
    lastFace && (lastFace.card = sheet());
  }
  function gCancel() { clearTimeout(GEST.timer); if (GEST.hold) { GEST.hold = false; springBack(); } GEST.id = null; }   /* 第二指来/取消: 手势作废 */
  /* ══ 卡011-7 摞（12-02）: 底下三层纸边 · 上一张走后下一张从下方浮上来(700ms) · 到位灯亮一下 ══
     浮上来 = afterLeave 不再「直接换纸」: 记 RISE.t0, 新卡在 700ms 内从 +18% 卡高浮到位(easeOutCubic·与弹回同族), 同时淡入;
     到位那一刻灯亮一下(复用 TRASH.flash 通道)。纸边 = 常数三层(出生期「一摞纸」的视觉承诺; 按张数增减留给物候架五卷)。
     慢而不卡: 浮起中手指可按(手势不锁); 纸随手位移叠加在浮起位移之上。 */
  const RISE = { t0: -1e18, ms: 700, from: .18 };
  const STACK_EDGES = 3;
  function riseK(now) { return RISE.t0 > -1e17 ? Math.min(1, (now - RISE.t0) / RISE.ms) : 1; }   /* 0→1 */
  function riseOffY(L, now) { const t = riseK(now); return RISE.t0 > -1e17 ? (1 - (1 - Math.pow(1 - t, 3))) * L.card.h * RISE.from : 0; }   /* easeOutCubic: 从 +from 到 0 */
  function riseAlpha(now) { const t = riseK(now); return RISE.t0 > -1e17 ? Math.min(1, t * 1.6) : 1; }              /* 浮起前 60% 淡入 */
  function drawStackEdges(g2, L, k) {                           /* 纸边(12-05 重画·Casey 真机图三): 底下三层·在卡的坐标系里画(调用方已套卡的旋转/位移)——
     不画完整矩形框, 只画每层露出来的一条底边 + 两小段侧边; 极细纸色线 + 极淡墨线; 越往下越淡; 边线带微不匀(手工纸) */
    const c = L.card, u = L.u;
    for (let i = STACK_EDGES; i >= 1; i--) {                    /* 从最底层画起(上层盖住上层该盖的部分) */
      const dy = i * u * 1.6, dx = i * u * .9, a = (.34 - i * .09) * k;
      const x0 = c.x + dx, x1 = c.x + c.w - dx, y = c.y + c.h + dy - u * .2;
      /* 每层露出的纸面: 一条窄带(不是整张) */
      g2.fillStyle = A('paperHi', a); g2.fillRect(x0, y - u * 1.4, x1 - x0, u * 1.4);
      /* 底边: 纸色线带微不匀(三个点微抖·手工纸感) */
      g2.strokeStyle = A('ink3', .09 * k); g2.lineWidth = Math.max(1, u * .25);
      g2.beginPath();
      const seg = 6, wob = u * .35;
      g2.moveTo(x0, y + (i % 2 ? .3 : -.3) * wob);
      for (let j = 1; j <= seg; j++) { const t = j / seg, wx = x0 + (x1 - x0) * t, wy = y + Math.sin(t * 7 + i * 2.1) * wob; g2.lineTo(wx, wy); }
      g2.stroke();
      /* 两侧露出的短边 */
      g2.strokeStyle = A('ink3', .07 * k); g2.lineWidth = 1;
      g2.beginPath(); g2.moveTo(x0, y - u * 1.6); g2.lineTo(x0, y - u * .2); g2.moveTo(x1, y - u * 1.6); g2.lineTo(x1, y - u * .2); g2.stroke();
    }
  }

  /* ══ 卡011-6 纸篓（12-02）: 下滑丢掉的卡有地方去·看得见·取得回·到日子真清 ══
     门: 信面右下角一处极淡的「篓」字, 轻点进; 篓中再点它或下滑 = 回摞。
     篓里: 同一套卡片版式 + 淡灰罩(像被水浸过的纸) + 底部「还有 N 日」(三日清倒着数·记忆语言不用钟表: 承重 19)。
     手势: 上滑过半 = 取回(从水里捞回来: restore→writing·回摞顶·灯亮一下); 左右滑过 30% = 换上一张/下一张(篓内不翻面·不编辑)。
     不做: 篓内翻面/编辑/永久删除按钮——删除权不交一键(11-15 红线)。空白纸本就丢不了, 篓里永远不会有空白。
     三日清: 每次回面 purge 一次, 不弹提示——消失就是消失, 纸篓不该催人。 */
  const TRASH = { open: false, idx: 0, list: null, flash: -1e18, mark: null };
  function trashCards(refresh) {                                /* 篓里的卡: status trashed · 按入篓时刻倒序 · 每帧只读一次 LS */
    if (!refresh && TRASH.list) return TRASH.list;
    const CD = root.RSCard; if (!CD) return (TRASH.list = []);
    let store = null; try { store = JSON.parse(localStorage.getItem(CD.KEY)); } catch (e) {}
    TRASH.list = (store && Array.isArray(store.cards) ? store.cards : []).filter(function (x) { return x.status === 'trashed'; }).sort(function (a, b) { return (b.trashedAt || 0) - (a.trashedAt || 0); });
    return TRASH.list;
  }
  function trashCard() { const list = trashCards(); if (!list.length) return null; TRASH.idx = ((TRASH.idx % list.length) + list.length) % list.length; return list[TRASH.idx]; }
  function trashDaysLeft(c) {                                   /* 还有几日: 72h 倒着数, 向上取整, 至少 1 */
    const left = (root.RSCard.TRASH_MS - (Date.now() - (c.trashedAt || 0))) / 86400000;
    return Math.max(1, Math.ceil(left));
  }
  function openTrash() { TRASH.open = true; TRASH.idx = 0; TRASH.list = null; setEdit(false); if (ART.side === 'back') flipSide('front'); toolsShow(false); }
  function closeTrash() { TRASH.open = false; TRASH.list = null; ART.card = null; blankSheet = null; loadArtStore(); lastFace && (lastFace.card = sheet()); }
  function trashStep(d) { const n = trashCards(true).length; if (!n) return; TRASH.idx = ((TRASH.idx + d) % n + n) % n; resetOff(); }
  function purgeOnce(t) {                                       /* 三日清: 到日子真删 · 回面时跑一次 · 不提示 */
    const CD = root.RSCard; if (!CD || !root.RSData) return [];
    let store = null; try { store = JSON.parse(localStorage.getItem(CD.KEY)); } catch (e) {}
    if (!store || !Array.isArray(store.cards)) return [];
    const due = CD.purge(store, t);
    if (due.length) { try { root.RSData.set(CD.KEY, JSON.stringify(store)); } catch (e) {} TRASH.list = null; if (ART.store) ART.store.cards = store.cards; }
    return due;
  }
  function restoreSheet() {                                     /* 取回: 从水里捞回来 → 回摞顶(writing) */
    const c = trashCard(), CD = root.RSCard; if (!c || !CD) { springBack(); return; }
    let store = null; try { store = JSON.parse(localStorage.getItem(CD.KEY)); } catch (e) {}
    const live = store && store.cards.filter(function (x) { return x.id === c.id; })[0];
    if (!live) { springBack(); return; }
    CD.restore(live);
    try { root.RSData.set(CD.KEY, JSON.stringify(store)); } catch (e) {}
    ART.store = store; TRASH.flash = performance.now(); hapt('seal');
    postedAt = faceNow(); sinkAt = faceNow(); sinkTo = 'back';
    GEST.sending = true; GEST.sendT = performance.now(); GEST.off.x = 0; GEST.off.y = 0; GEST.stage = 0;   /* 纸升入光中(与发出同一条动画) → afterLeave 回摞顶 */
  }
  function drawTrashWash(g2, L, k) {                           /* 篓里的样子: 淡灰罩 + 底部日子 */
    const c = L.card, u = L.u, tc = trashCard(); if (!tc) return;
    g2.fillStyle = A('ink3', .10 * k); g2.fillRect(c.x, c.y, c.w, c.h);
    g2.font = MONO(u * GRID.fonts.code); g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillStyle = A('ink3', .75 * k);
    g2.fillText('纸 篓 · 还 有 ' + trashDaysLeft(tc) + ' 日', (c.x + c.w / 2), c.y + c.h - u * 1.6);
  }
  function drawTrashMark(g2, L, k) {                           /* 门: 卡右下角极淡的「篓」(篓中变「回摞」朱红) */
    const c = L.card, u = L.u, on = TRASH.open, n = trashCards().length;
    g2.font = MONO(u * GRID.fonts.code); g2.textAlign = 'right'; g2.textBaseline = 'bottom';
    g2.fillStyle = A(on ? 'zhuSeal' : 'ink3', (on ? .8 : (n ? .45 : .22)) * k);
    g2.fillText(on ? '回 摞' : ('篓' + (n ? ' · ' + n : '')), c.x + c.w - u * .6, c.y + c.h - u * .5);
  }
  function inTrashMark(p) { return p.u >= .72 && p.v >= .88; } /* 命中区: 卡右下角(卡单位 0..1) */
  function trashEmpty(g2, L, k) {                              /* 空篓: 一行淡墨 */
    const c = L.card, u = L.u;
    g2.font = MONO(u * GRID.fonts.code); g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = A('ink3', .6 * k);
    g2.fillText('篓 里 是 空 的', c.x + c.w / 2, c.y + c.h / 2);
  }


  /* 调试钩子 */

  window.__lampDebug = {

    state: () => ({ state: state, n: mail.length, draft: draft.body.length, to: draft.to }),
    zone: () => zone, zoneAt: (u, v) => zoneAt({ u: u, v: v }),
    gridBad: () => (root.__gridBad || []).slice(),
    corner: () => ({ active: CORNER.active, a: CORNER.a, corner: CORNER.corner }),
    sheetRaw: () => sheet(),
    shape: () => { const c = sheet(); if (c && c.shape && root.RSCard && !root.RSCard.isBlank(c)) return c.shape; return (lastFace && lastFace.L) ? (lastFace.L.land ? 'landscape' : 'portrait') : null; },   /* 空纸的形=当前格子表(屏幕/偏好)·已认领的卡才认 card.shape */
    cornerHit: (x, y) => cornerHit(x, y),
    cornerSet: (a) => { CORNER.a = a; CORNER.active = false; },   /* 截图用: 钉角度 */                        /* 探针: 格子表不变量违反记录 */
    rowScreen: (n) => { const r = lastFace && lastFace.L && lastFace.L.rows && lastFace.L.rows[n]; return r ? rowScreen(r) : null; },
    sealNow: () => { const c = claimSheet(); if (!c || !root.RSCard) return false; c.stamps = (c.stamps || []).filter(x => x && x.kind === 'seal' && x.sid !== 's_rushi'); c.stamps.push({ kind: 'seal', sid: 's_rushi', pos: [.62, .5], at: Date.now(), by: c.from || 'me' }); c.signed = true; syncDraftToCard(); return true; },   /* 探针用: 盖默认章(12-04 章是必须·发信前调) */
    signPad: () => (root.RSSignPad ? root.RSSignPad.state() : null), canSend: () => { const c = claimSheet(); return !!(c && root.RSCard && root.RSCard.canSend(c)); }, hasSeal: () => { const c = claimSheet(); return !!(c && root.RSCard && root.RSCard.hasSeal(c)); },

    open: () => openWrite(),          /* 10-25 验写态用：直接开纸（不模拟点击） */

    close: () => closeWrite(),

    ink: () => {   /* 10-20 修: 纸面墨像素计数(验收用·诊断黑屏) */

      try {

        const d = g.getImageData(0, 0, PW, PH).data;

        let inkN = 0;

        for (let i = 0; i < d.length; i += 16) { if (d[i] < 150 && d[i + 1] < 145 && d[i + 2] < 135) inkN++; }

        return inkN;

      } catch (e) { return -1; }

    },

    paperURL: () => paper.toDataURL('image/png'),

    syncArt: () => syncArtLayer(lastFace && lastFace.L),          /* 12-06 探针: 手动贴层 */
    artRect: () => artRect(lastFace && lastFace.L),
    openEdit: () => { if (ART.side === 'back') setEdit(true); },   /* 12-06 探针用: 等价于用户轻点开门(翻到背面不可写·轻点才进编辑态) */
    flip: (to) => flipSide(to || (ART.side === 'front' ? 'back' : 'front')),   /* 11-30 卡011-4: 翻面(第 5 步换真手势前的门) */

    draft: () => ({ state: state, body: (draft.body || '').slice(0, 40), to: draft.to, signed: draft.signed }),
    ta: () => ta,
    editing: () => !!ART.editing, toolsOn: () => !!(ART.tools && ART.tools.classList.contains('on')), land: () => !!GRID.land, ratio: () => GRID.ratio,
    rise: () => ({ active: RISE.t0 > -1e17, t: +riseK(performance.now()).toFixed(3), alpha: +riseAlpha(performance.now()).toFixed(3) }),
    edges: () => STACK_EDGES,
    trash: () => ({ open: TRASH.open, idx: TRASH.idx, n: trashCards(true).length, cur: trashCard() ? { id: trashCard().id, days: trashDaysLeft(trashCard()) } : null }),
    purge: (t) => purgeOnce(t).map(function (c) { return c.id; }),
    gest: () => ({ timerSet: !!GEST.timer, holdMs: GEST.holdMs, id: GEST.id, hold: GEST.hold, axis: GEST.axis, stage: GEST.stage, dir: GEST.dir, frac: +GEST.frac.toFixed(3), off: { x: +GEST.off.x.toFixed(1), y: +GEST.off.y.toFixed(1) }, sendK: +GEST.sendK.toFixed(2), sending: GEST.sending, inked: GEST.inked, moved: GEST.moved, side: ART.side, touchOn: !!(GEST.touch && GEST.touch.style.display === 'block'), lampOp: GEST.lamp ? GEST.lamp.style.opacity : null, lampRed: !!(GEST.lamp && GEST.lamp.classList.contains('red')), toolsOn: !!(ART.tools && ART.tools.classList.contains('on')) }),

    undo: () => undoArt(),

    layer: () => { if (ART.side === 'back') setEdit(true); return ART.layer; },   /* 12-06: 探针取背面层=等价于已轻点开门(真机不经过此钩子) */

    pickImage: (file) => pickImage(file),

    art: () => ({ side: ART.side, tool: ART.tool, editing: !!ART.editing, strokesList: () => (ART.card && ART.card.art && ART.card.art.strokes) ? ART.card.art.strokes.map(function (x) { return { pts: x.pts }; }) : [], view: { scale: +ART.view.scale.toFixed(3), ox: +ART.view.ox.toFixed(3), oy: +ART.view.oy.toFixed(3) }, strokes: ART.card ? ART.card.art.strokes.length : 0, images: ART.card ? ART.card.art.images.length : 0, cardId: ART.card ? ART.card.id : 0, claimed: !!ART.card, cur: !!ART.cur, pinch: !!ART.pinch, ptrs: Object.keys(ART.ptrs).length, rect: ART.rect ? { x: Math.round(ART.rect.x), y: Math.round(ART.rect.y), w: Math.round(ART.rect.w), h: Math.round(ART.rect.h) } : null, widths: ART.card ? ART.card.art.strokes.map(s => +(s.pts.reduce((a, p) => a + p[2], 0) / s.pts.length).toFixed(4)) : [], pts: ART.card ? ART.card.art.strokes.map(s => s.pts.length) : [], thumb: ART.card ? (ART.card.art.thumb || null) : null }),

    face: () => lastFace ? { pageW: lastFace.L.Wp, pageH: lastFace.Hp, card: lastFace.L.card, rows: lastFace.L.rows, seal: lastFace.L.seal, splitX: lastFace.L.R.x, u: lastFace.L.u, cardId: lastFace.card.id, msg: lastFace.card.msg, lines: lastFace.lines.length, over: lastFace.over, maxChars: lastFace.maxChars, code: root.RSCard ? root.RSCard.codePretty(lastFace.card) : '' } : null,   /* 11-30 卡011-3: 信面格子(探针读) */   /* 10-20 诊断: 导出纸画布 */

    probe: () => ({ state: state, mailN: mail.length, firstTs: mail[0] && mail[0].ts, now: Date.now(), days: mail[0] ? (Date.now() - mail[0].ts) / 86400000 : -1, fontOk: (() => { g.font = SERIF(14.5); return g.font; })() })

  };



  return {

    id: id, name: name,

    paper: { w: PW, h: PH, base: '#eceae2' },
    fullBleed: true,   /* 12-03 Casey #2-A: 灯语壁=满屏面(宿主 pageRect 对此面返回整屏·纸=光铺满屏·卡可到屏宽 92%); 其余面照旧版心 */

    paperCanvas: paper, __g: g,

    store: store,                       /* 灯语墙口子: 信箱（list/add·append-only） */

    __i: -1, __state: 'sleep', __drawn: false,

    init(host, busRef) { busRef.emit({ type: 'face.ready', from: id, to: 'box' }); },

    wake() { try { purgeOnce(); } catch (e) {} artWake(); },                               /* 12-02 卡011-6: 回面三日清一次(不提示) */                              /* 11-30 卡011-4: 回到面时若在素面·编辑层回来 */

    sleep() { closeWrite(); artSleep(); },           /* 11-30 卡011-4: 离面先存·编辑层收起 */          /* 转面/回缩: 收笔·草稿保留 */

    draw: draw,

    input(evt) {

      if (!evt) return;

      if (evt.type === 'retract') { closeWrite(); return; }   /* 宿主回缩通知: 先收笔 */

      if (evt.type === 'down' && state === 'read') {                                 /* 12-04 Casey 规范②: 读态轻点按区进——致区→菜单·正文区→键盘·署名区→签字版; 其他区域(含串码)不开 */
        const z = zoneAt(evt); if (z) openWrite(z);
      }

    },

    snapshot() { return null; },

    send(to, msg) { bus.emit({ type: 'face.msg', from: id, to: to, payload: msg }); },

    on(type, fn) { bus.on(type, fn); },

    __hiExtract: () => hiCv

  };
})();
})(window);
