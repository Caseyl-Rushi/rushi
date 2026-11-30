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

    '#lampWrite{position:fixed;inset:0;display:none;z-index:8;font-family:Georgia,\'Songti SC\',\'STSong\',\'SimSun\',serif}',

    '#lampWrite.on{display:block}',

    '.lamp-dim{position:absolute;inset:0;background:var(--lw-dim);opacity:0;transition:opacity .5s}',

    '#lampWrite.on .lamp-dim{opacity:1}',

    '.lamp-paper{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(540px,88vw);max-height:72vh;overflow:hidden;background:var(--lw-paper-hi-97);border-radius:3px;padding:32px 38px 34px;box-shadow:0 0 0 1px var(--lw-shadow-1),0 22px 70px var(--lw-shadow-2);transition:transform .55s cubic-bezier(.22,.68,.32,1),opacity .45s}',

    '.lamp-to{font:11px/1 Consolas,monospace;letter-spacing:.32em;color:var(--lw-ink3);margin-bottom:15px;user-select:none}',

    '.lamp-to b{font-weight:400;color:var(--lw-ink2);cursor:pointer;border-bottom:1px solid var(--lw-ink2-40);padding-bottom:2px;margin-left:2px}',

    '.lamp-menu{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(300px,80vw);background:var(--lw-paper-hi-97);border:1px solid var(--lw-ink3-35);padding:14px 16px;display:none;z-index:2}',

    '.lamp-menu.on{display:block}',

    '.lamp-menu-title{font:10px/1 Consolas,monospace;letter-spacing:.3em;color:var(--lw-ink3);margin-bottom:12px}',

    '.lamp-menu-item{font:15px/1 inherit;color:var(--lw-ink1);padding:9px 2px;border-bottom:1px solid var(--lw-ink3-0);cursor:pointer;display:flex;justify-content:space-between;align-items:baseline}',

    '.lamp-menu-item:hover{color:var(--lw-seal)}',

    '.lamp-menu-item small{font:10px/1 Consolas,monospace;color:var(--lw-ink3);letter-spacing:.1em}',

    '.lamp-menu-item.off{opacity:.4;cursor:default}',

    '.lamp-menu-item.off:hover{color:var(--lw-ink1)}',

    /* 10-26 Casey: 署名移到右侧(原左下与「按住印章」重叠); 日期让位到左侧 */

    '.lamp-sign{position:absolute;right:64px;bottom:52px;font:11px/1 Consolas,monospace;letter-spacing:.22em;color:var(--lw-ink3);cursor:pointer;user-select:none}',

    '.lamp-sign b{font-weight:400;color:var(--lw-ink2);border-bottom:1px solid var(--lw-ink2-40);padding-bottom:1px;margin-left:2px}',

    '.lamp-date{position:absolute;left:38px;bottom:30px;font:11px/1 Consolas,monospace;letter-spacing:.14em;color:var(--lw-ink3);opacity:0;transition:opacity .8s}',

    '#lampWrite.sealed .lamp-date{opacity:1}',

    '.lamp-ta{width:100%;min-height:132px;background:none;border:none;outline:none;resize:none;font:19px/1.92 inherit;color:var(--lw-ink1);caret-color:var(--lw-seal);display:block}',

    '.lamp-ta::placeholder{color:var(--lw-ink4)}',

    '.lamp-hint{font:10px/1 Consolas,monospace;letter-spacing:.28em;color:var(--lw-ink4);margin-top:16px;user-select:none}',

    '.lamp-seal{position:absolute;right:28px;bottom:-12px;width:26px;height:26px;border-radius:50%;background:var(--lw-seal);border:none;box-shadow:0 0 0 1px var(--lw-seal-40),0 0 16px var(--lw-seal-38);opacity:0;pointer-events:none;transition:opacity .6s;cursor:grab;padding:0}',

    '.lamp-seal.on{opacity:1;pointer-events:auto}',

    '.lamp-seal:active{cursor:grabbing}',

    '#lampWrite.sealed .lamp-paper{transform:translate(-50%,-50%) scale(.9);opacity:0}',

    '.lamp-env{position:fixed;width:46px;height:31px;background:var(--lw-paper-hi-96);box-shadow:0 0 0 1px var(--lw-shadow-1b),0 5px 22px var(--lw-shadow-2b);display:none;z-index:9;border-radius:2px;pointer-events:none}',

    '.lamp-env.on{display:block}',

    '.lamp-env::after{content:\'\';position:absolute;left:50%;top:50%;width:30px;height:20px;transform:translate(-50%,-50%);border:1px solid var(--lw-seal-40);border-radius:1px}',

    '.lamp-box{position:fixed;left:50%;top:24px;transform:translateX(-50%);width:200px;height:46px;display:flex;align-items:center;justify-content:center;font:11px/1 Consolas,monospace;letter-spacing:.3em;color:var(--lw-ink3);border:1px solid var(--lw-ink3-0);border-radius:3px;opacity:0;transition:opacity .4s,border-color .25s,background .25s,color .25s;pointer-events:none;z-index:8}',

    '#lampWrite.posting .lamp-box{opacity:.92;border-color:var(--lw-ink3-35);background:var(--lw-paper-hi-05)}',

    '#lampWrite.posting .lamp-box.hot{border-color:var(--lw-seal-60);color:var(--lw-seal);background:var(--lw-seal-06)}'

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

    '--lw-seal-06': RSPAL.rgba('zhuSeal', .06)

  };

  Object.keys(LW_VARS).forEach(k => document.documentElement.style.setProperty(k, LW_VARS[k]));



  const wrap = document.createElement('div');

  wrap.id = 'lampWrite';

  wrap.innerHTML = '<div class="lamp-dim"></div>' +

    '<div class="lamp-paper">' +

    '<div class="lamp-to">致 <b>自己</b></div>' +

    '<textarea class="lamp-ta" placeholder="" spellcheck="false"></textarea>' +

    '<div class="lamp-sign">署名 <b>印</b></div>' +

    '<div class="lamp-date"></div>' +

    '<div class="lamp-hint">写完 · 按住印章投递</div>' +

    '<button class="lamp-seal" aria-label="封缄投递"></button>' +

    '<div class="lamp-menu"><div class="lamp-menu-title">这封信去哪</div></div>' +

    '</div>' +

    '<div class="lamp-box">如是 · 第一期 在路上</div>';

  const envEl = document.createElement('div');

  envEl.className = 'lamp-env';

  document.body.appendChild(wrap);

  document.body.appendChild(envEl);

  const ta = wrap.querySelector('.lamp-ta');

  const toB = wrap.querySelector('.lamp-to b');

  const seal = wrap.querySelector('.lamp-seal');

  const boxEl = wrap.querySelector('.lamp-box');

  const dimEl = wrap.querySelector('.lamp-dim');



  function toName(t) {

    const o = TO_OPTIONS.find(x => x.key === t);

    return o ? o.label : (t === 'kan' ? '如是' : (t === 'everybody' ? '众人' : '私藏'));

  }

  function refreshTo() { toB.textContent = toName(draft.to); }

  /* 八答⑥: 去向菜单(邮箱式·点「致＿」展开); 朋友/陌生人=路还没通(置灰可点但提示) */

  const menuEl = wrap.querySelector('.lamp-menu');

  toB.addEventListener('click', (e) => { e.stopPropagation(); menuEl.classList.toggle('on'); });

  menuEl.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('pointerdown', (e) => { if (!menuEl.contains(e.target) && e.target !== toB) menuEl.classList.remove('on'); });

  TO_OPTIONS.forEach(o => {

    const div = document.createElement('div');

    const open = o.key === 'me' || o.key === 'rushi';

    div.className = 'lamp-menu-item' + (open ? '' : ' off');

    div.innerHTML = '<span>' + o.label + '</span><small>' + (open ? o.note : '路还没通') + '</small>';

    div.addEventListener('click', () => {

      if (!open) { return; }                        /* 未通路: 只看不选(不弹提示——空) */

      draft.to = o.key === 'rushi' ? 'kan' : o.key; /* 内部仍用 kan 表示编辑部信箱 */

      refreshTo(); menuEl.classList.remove('on');

    });

    menuEl.appendChild(div);

  });

  /* 八答⑦: 署名切换(印/匿名); 号永不上信——信上只有名与印 */

  const signB = wrap.querySelector('.lamp-sign b');

  function refreshSign() { signB.textContent = draft.signed ? '印' : '匿名'; }

  signB.parentElement.addEventListener('click', () => { draft.signed = !draft.signed; refreshSign(); });

  refreshSign();

  refreshTo();



  /* 停笔 1.2s → 邮戳浮现（重量只在封缄·不在输入） */

  let sealTimer = null;

  ta.addEventListener('input', () => {

    draft.body = ta.value;

    seal.classList.remove('on');

    clearTimeout(sealTimer);

    if (draft.body.trim()) sealTimer = setTimeout(() => seal.classList.add('on'), 1200);

  });

  ta.addEventListener('blur', () => { if (draft.body.trim()) seal.classList.add('on'); });



  /* 点纸外=收笔回读态（草稿保留·不丢字） */

  dimEl.addEventListener('pointerdown', e => { e.stopPropagation(); closeWrite(); });



  /* 印章: 按住 320ms 下按 → 封缄 */

  let pressT = 0, pressTimer = null;

  seal.addEventListener('pointerdown', e => {

    e.stopPropagation(); e.preventDefault();

    pressT = faceNow();

    seal.setPointerCapture && seal.setPointerCapture(e.pointerId);

    pressTimer = setTimeout(() => sealLetter(), 320);

  });

  seal.addEventListener('pointerup', () => { clearTimeout(pressTimer); });



  function sealLetter() {

    if (!draft.body.trim()) return;

    if (typeof RSSPRING !== 'undefined') RSSPRING.haptic('seal');

    /* 八答⑧: 打上印章后, 信纸回落日期(数字+节气式放最后) */

    const dateEl = wrap.querySelector('.lamp-date');

    if (dateEl) dateEl.textContent = letterDate();

    const signedField = draft.signed ? '印' : '匿名';

    if (draft.to === 'me') {

      /* 私藏：直接封口沉入信流（无拖拽） */

      wrap.classList.add('sealed');

      setTimeout(() => {

        const newLetter = { from: 'me', to: 'me', body: draft.body + '\n〔' + signedField + ' · ' + letterDate() + '〕', ts: Date.now(), kind: 'letter' };

        store.add(newLetter);

        bus.emit({ type: 'lamp.letter', from: 'lamp-wall', letter: newLetter });   /* 10-26: 私藏信→物候架·信(引用) */

        sinkAt = faceNow(); sinkTo = 'me';

        resetWrite();

      }, 520);

    } else {

      /* 致如是：折信成封 → 拖拽投递（唯一真邮筒=如是） */

      wrap.classList.add('sealed');

      setTimeout(() => { wrap.classList.remove('sealed'); wrap.classList.add('posting'); state = 'post'; startEnvDrag(); }, 520);

    }

  }



  /* 信封拖拽（拖拽起点=纸·终点=刊匣·无效松手弹回——信永远拖不丢） */

  let dragging = false, ex = 0, ey = 0;

  function startEnvDrag() {

    const r = wrap.querySelector('.lamp-paper').getBoundingClientRect();

    ex = r.left + r.width / 2; ey = r.top + r.height / 2;

    envEl.style.left = (ex - 23) + 'px'; envEl.style.top = (ey - 15) + 'px';

    envEl.classList.add('on');

    dragging = true;

    attachDrag();   /* 10-20: 拖拽期才监听 */

  }

  function envMove(x, y) {

    if (!dragging) return;

    ex = x; ey = y;

    envEl.style.left = (x - 23) + 'px'; envEl.style.top = (y - 15) + 'px';

    const b = boxEl.getBoundingClientRect();

    const hot = x > b.left - 14 && x < b.right + 14 && y > b.top - 14 && y < b.bottom + 14;

    boxEl.classList.toggle('hot', hot);

  }

  function envDrop(force) {

    if (!dragging) return;

    dragging = false;

    detachDrag();   /* 10-20: 拖拽结束立刻卸载 */

    const b = boxEl.getBoundingClientRect();

    const hit = !force && ex > b.left - 14 && ex < b.right + 14 && ey > b.top - 14 && ey < b.bottom + 14;

    if (hit) {

      envEl.style.transition = 'left .28s cubic-bezier(.3,.7,.4,1), top .28s cubic-bezier(.3,.7,.4,1), opacity .3s .18s';

      envEl.style.left = (b.left + b.width / 2 - 23) + 'px'; envEl.style.top = (b.top + b.height / 2 - 15) + 'px';

      envEl.style.opacity = '0';

      setTimeout(() => {

        store.add({ from: 'me', to: 'kan', body: draft.body, ts: Date.now(), kind: 'letter', signed: draft.signed, dateStr: letterDate() });

        sinkAt = faceNow(); sinkTo = 'kan';

        postedAt = faceNow();

        bus.emit({ type: 'mail.sent', from: id, to: 'box', payload: { to: 'kan' } });   /* 10-20 邮路第一段: 跨面通信 */

        schedulePostmanReply();                                                          /* 10-20 萤火巷邮差回信(占位) */

        resetWrite();

      }, 320);

    } else {

      /* 弹回: 信封飞回纸位·重新展开继续写 */

      envEl.style.transition = 'left .38s cubic-bezier(.2,.8,.3,1), top .38s cubic-bezier(.2,.8,.3,1)';

      const r = wrap.querySelector('.lamp-paper').getBoundingClientRect();

      envEl.style.left = (r.left + r.width / 2 - 23) + 'px'; envEl.style.top = (r.top + r.height / 2 - 15) + 'px';

      setTimeout(() => {

        envEl.style.transition = ''; envEl.classList.remove('on');

        wrap.classList.remove('posting'); state = 'write';

      }, 400);

    }

  }

  /* 10-20 外审: 拖拽监听按需挂载/卸载——指针移出窗口丢 pointerup 时不再残留(配合 pointercancel 自动弹回) */

  function onDragMove(e) { envMove(e.clientX, e.clientY); }

  function onDragUp() { envDrop(); }

  function onDragCancel() { envDrop(true); }

  function attachDrag() {

    window.addEventListener('pointermove', onDragMove, { passive: true });

    window.addEventListener('pointerup', onDragUp);

    window.addEventListener('pointercancel', onDragCancel);

  }

  function detachDrag() {

    window.removeEventListener('pointermove', onDragMove);

    window.removeEventListener('pointerup', onDragUp);

    window.removeEventListener('pointercancel', onDragCancel);

  }



  function openWrite() {

    if (typeof RSSPRING !== 'undefined') RSSPRING.haptic('panel');

    state = 'write';

    wrap.classList.add('on');

    refreshTo();

    setTimeout(() => ta.focus(), 60);

  }

  function closeWrite() {

    wrap.classList.remove('on', 'posting');

    envEl.classList.remove('on'); envEl.style.transition = ''; envEl.style.opacity = '';

    boxEl.classList.remove('hot');

    if (dragging) detachDrag();

    dragging = false;   /* 10-20 外审②修复: 强制清拖拽态——否则 ESC/退面后残留, pointerup 可能重复投递 */

    clearTimeout(sealTimer); seal.classList.remove('on');

    state = 'read';

  }

  function resetWrite() {

    draft.body = ''; ta.value = '';

    wrap.classList.remove('on', 'posting');

    envEl.classList.remove('on'); envEl.style.transition = ''; envEl.style.opacity = '';

    boxEl.classList.remove('hot');

    dragging = false;   /* 10-20 外审②修复: 同上 */

    seal.classList.remove('on');

    state = 'read';

  }



  /* ── 墨层+光层绘制 ── */

  const P = RSPAL;

  const C = t => P.hex(t);

  const A = (t, a) => P.rgba(t, a);

  const GOLD = P.mix('tuohuang', 'paperHi', .45);

  const SERIF = (px) => px + 'px Georgia,"Songti SC","STSong","SimSun",serif';

  const MONO = (px) => px + 'px Consolas,"SF Mono",monospace';

  /* ══ 卡011-3 信面版式（11-30 Casey §九 · 版式稿 §二/§六）: 一张格子配置 + 一个绘制函数——改版式不动骨 ══
     页坐标: 宽恒 1024（纸 px）· 高 = 纸高（竖屏约 1946 · 横屏约 540·fitPageCanvas 定）；卡 = 光场上的一张纸：
     卡宽 ≈ 页宽 .86 · 摞心略偏上 · 页底留跑道。卡内单位 u = 卡宽/100 → 卡 100u × 150u（2:3）。
     左栏 3/4 四段: ① 致 to → ② 留言 msg（写满为止·不滚动）→ ③ 落款 from（署名·日期·朱印）→ ④ 串码（印在最下方）
     右栏 1/4 = 印鉴栏（萤火巷接口·给其他人留的·出生期留白）
     色: 国色——纸 paperHi · 墨 ink0/1 · 机构字 ink3 · 朱 zhuSeal（一屏一朱） */
  const GRID = {
    cardW: .86,       /* 卡宽 = 页宽 × .86（页矮时按高收缩） */
    topBias: .38,     /* 摞心略偏上：卡顶 = 剩余高 × .38 */
    reserveB: .12,    /* 页底留跑道（摞边与手势）= 页高 × .12 */
    margin: 6,        /* 卡内四边留白（u）——版式稿 §六：四边不小于卡宽 6% */
    split: .75,       /* 左右分栏：内容宽的 3/4 */
    rows: { to: [6, 20], msg: [24, 104], from: [108, 136], code: [138, 144] },   /* 左栏四段 y 区间（u） */
    fonts: { label: 2.8, to: 4.2, msg: 4.6, msgLh: 6.6, sign: 3.0, date: 2.8, code: 2.6 },   /* 字号（u）: 串码 2.6u ≈ 手机 9px */
    sealD: 9          /* 朱印直径（u）·落款段右上 */
  };
  function faceLayout(Hp) {             /* 页坐标格子（纸 px）——绘制与探针共用这一把尺 */
    const Wp = PW, topPad = Hp * .02, reserve = Hp * GRID.reserveB;
    let ch = Wp * GRID.cardW * 1.5;     /* 2:3 */
    const maxCh = Hp - reserve - topPad * 2;
    if (ch > maxCh) ch = maxCh;         /* 页矮（横屏）→ 卡按高收缩 */
    const cw = ch / 1.5, u = cw / 100;
    const x = (Wp - cw) / 2, y = topPad + Math.max(0, Hp - ch - reserve - topPad * 2) * GRID.topBias;
    const m = GRID.margin * u, innerW = cw - 2 * m, Lw = innerW * GRID.split;
    const row = r => ({ x: x + m, y: y + r[0] * u, w: Lw, h: (r[1] - r[0]) * u });
    return { Wp: Wp, Hp: Hp, u: u, card: { x: x, y: y, w: cw, h: ch },
      L: { x: x + m, y: y + m, w: Lw, h: ch - 2 * m }, R: { x: x + m + Lw, y: y + m, w: innerW - Lw, h: ch - 2 * m },
      rows: { to: row(GRID.rows.to), msg: row(GRID.rows.msg), from: row(GRID.rows.from), code: row(GRID.rows.code) },
      seal: { x: x + m + Lw - GRID.sealD * u, y: y + GRID.rows.from[0] * u, d: GRID.sealD * u } };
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
    /* 纸: 比光场略亮的一张·软影（光与影成对——有亮处必有暗处） */
    g2.save();
    g2.shadowColor = A('xuan', .12 * k); g2.shadowBlur = 26 * u; g2.shadowOffsetY = 7 * u;
    g2.fillStyle = A('paperHi', .58 * k);
    g2.fillRect(c.x, c.y, c.w, c.h);
    g2.restore();
    g2.strokeStyle = A('ink3', .16 * k); g2.lineWidth = 1;
    g2.strokeRect(Math.round(c.x) + .5, Math.round(c.y) + .5, Math.round(c.w) - 1, Math.round(c.h) - 1);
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
    if (card.to) { g2.font = SERIF(u * GRID.fonts.to); g2.fillStyle = A('ink1', k); g2.fillText(toName(card.to), rTo.x + labW, rTo.y + u * 5.2); }
    else { g2.strokeStyle = A('ink3', .45 * k); g2.beginPath(); g2.moveTo(rTo.x + labW, rTo.y + u * 5.6); g2.lineTo(rTo.x + rTo.w, rTo.y + u * 5.6); g2.stroke(); }   /* 未认领: 地址线虚位 */
    /* ② 留言: 写满为止·不滚动；满了墨色淡下 */
    const rM = L.rows.msg, fs = u * GRID.fonts.msg, lh = u * GRID.fonts.msgLh;
    g2.font = SERIF(fs);
    const charW = g2.measureText('国').width || fs;
    const maxChars = Math.max(4, Math.floor(rM.w / charW)), maxLines = Math.max(1, Math.floor((rM.h - lh * .25) / lh));
    let lines = wrapText(null, String(card.msg || ''), maxChars);
    const over = lines.length > maxLines;
    if (over) lines = lines.slice(0, maxLines);
    g2.fillStyle = A('ink0', k);
    let ly = rM.y + lh * .95;
    for (let i = 0; i < lines.length; i++) {
      const last = over && i === lines.length - 1;
      g2.globalAlpha = (last ? .45 : 1) * k;
      g2.fillText(lines[i] + (last ? '…' : ''), rM.x, ly);
      ly += lh;
    }
    g2.globalAlpha = 1;
    /* ③ 落款: 署名（印/匿名）· 日期（公历·节气）· 朱印 */
    const rF = L.rows.from, CD = root.RSCard;
    if (card.from) { g2.font = MONO(u * GRID.fonts.sign); g2.fillStyle = A('ink2', k); g2.fillText('署名 ' + (card.signed ? '印' : '匿名'), rF.x, rF.y + u * 4.2); }
    if (CD && card.ts) { g2.font = MONO(u * GRID.fonts.date); g2.fillStyle = A('ink3', k); const d = CD.dateOf(card.ts); g2.fillText(d.num + ' · ' + d.term, rF.x, rF.y + u * 9.4); }
    if (card.signed && card.stamps && card.stamps.length) drawSeal(g2, L.seal, card, k);
    /* ④ 串码: 印在最下方·按段分开·淡墨等宽（用户不必看懂·机器一眼读出） */
    if (CD) { const rC = L.rows.code; g2.font = MONO(u * GRID.fonts.code); g2.fillStyle = A('ink3', k); g2.fillText(CD.codePretty(card), rC.x, rC.y + rC.h - u * .6); }
    /* 右栏: 印鉴栏——留白（给萤火巷·给其他人；如是没有点赞·但可以留下印鉴） */
    return { lines: lines, over: over, maxChars: maxChars };
  }

  let lastFace = null;
  function draw(g2, env) {
    const t = (env && env.t) || 0;
    /* 10-27 外审⑥-四1: 确定性——风化用的墙钟 1s 缓存(draw 不裸 Date.now; 跨边界抖动防) */
    if (lampClockAt < 0 || performance.now() - lampClockAt > 1000) { lampClockAt = performance.now(); lampClock = Date.now(); }
    /* 底: 素纸微光（中央比四周亮一线·无框）——纸=光（卡005）: 这就是「纸」的定义本体 */
    const Hp = (g2.canvas && g2.canvas.height) || PH;
    if (this && this.paper) { this.paper.w = PW; this.paper.h = Hp; }   /* 宿主页路径以 paper.h 为纸高(只贴 paper.h 行)——画布被 fitPageCanvas 改高后必须同步, 否则只贴上半截(11-30 探针实证) */
    g2.fillStyle = C('paper'); g2.fillRect(0, 0, PW, Hp);
    const cg = g2.createRadialGradient(PW / 2, Hp * .42, 40, PW / 2, Hp * .42, Math.max(PW, Hp) * .78);
    cg.addColorStop(0, A('paperHi', .5)); cg.addColorStop(.6, A('paperHi', .14)); cg.addColorStop(1, A('paper', 0));
    g2.fillStyle = cg; g2.fillRect(0, 0, PW, Hp);

    /* 写态: 世界退潮（其余元素降下去·只剩你与纸——DOM 纸在上层） */
    const tide = state === 'write' || state === 'post' ? .22 : 1;

    /* 信面: 摞顶这张纸（卡011-3） */
    const L = faceLayout(Hp), card = sheet();
    const face = drawCardFace(g2, L, card, tide);
    lastFace = { L: L, card: card, Hp: Hp, lines: face.lines, over: face.over, maxChars: face.maxChars };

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
      g2.fillText(sinkTo === 'kan' ? '信 在 路 上' : '已 收 进 匣', PW / 2, L.card.y + L.card.h + 40);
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
    if (state === 'read') {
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

    this.__drawn = true;
  }

  /* 调试钩子 */

  window.__lampDebug = {

    state: () => ({ state: state, n: mail.length, draft: draft.body.length, to: draft.to }),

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

    face: () => lastFace ? { pageW: lastFace.L.Wp, pageH: lastFace.Hp, card: lastFace.L.card, rows: lastFace.L.rows, seal: lastFace.L.seal, splitX: lastFace.L.R.x, u: lastFace.L.u, cardId: lastFace.card.id, msg: lastFace.card.msg, lines: lastFace.lines.length, over: lastFace.over, maxChars: lastFace.maxChars, code: root.RSCard ? root.RSCard.codePretty(lastFace.card) : '' } : null,   /* 11-30 卡011-3: 信面格子(探针读) */   /* 10-20 诊断: 导出纸画布 */

    probe: () => ({ state: state, mailN: mail.length, firstTs: mail[0] && mail[0].ts, now: Date.now(), days: mail[0] ? (Date.now() - mail[0].ts) / 86400000 : -1, fontOk: (() => { g.font = SERIF(14.5); return g.font; })() })

  };



  return {

    id: id, name: name,

    paper: { w: PW, h: PH, base: '#eceae2' },

    paperCanvas: paper, __g: g,

    store: store,                       /* 灯语墙口子: 信箱（list/add·append-only） */

    __i: -1, __state: 'sleep', __drawn: false,

    init(host, busRef) { busRef.emit({ type: 'face.ready', from: id, to: 'box' }); },

    wake() {},

    sleep() { closeWrite(); },          /* 转面/回缩: 收笔·草稿保留 */

    draw: draw,

    input(evt) {

      if (!evt) return;

      if (evt.type === 'retract') { closeWrite(); return; }   /* 宿主回缩通知: 先收笔 */

      if (evt.type === 'down' && state === 'read') openWrite(); /* 读态触纸=落笔（趋光·点哪都可写） */

    },

    snapshot() { return null; },

    send(to, msg) { bus.emit({ type: 'face.msg', from: id, to: to, payload: msg }); },

    on(type, fn) { bus.on(type, fn); },

    __hiExtract: () => hiCv

  };
})();
})(window);
