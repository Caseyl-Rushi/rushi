/* ═══════════════════════════════════════════════════════════
   faces-rack.js — 物候架 v1「文件夹」（面三 · 私域）
   2026-10-26 设计稿 v2 落码 · Casey「物候架就这么办」

   本体（跨呈现存活）:
   - tabs: 信/日记/收藏/物 四标签(可增改)
   - doc: {id, tab, kind, title, body, ts, picked?}
   - 灯语墙私藏信 → 信标签(引用·bus: lamp.letter)
   - 收藏 picked → 契约壁拓印候选池(bus: rack.picked)
   - 风化: 新近/搁了些时候/很久没动(无精确日期)
   皮(文字版): 纸面列表+DOM 抽出卡; 够用就停。
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const PW = 1024, PH = 1024;
  const id = 'almanac-rack', name = '物候架';
  const LS = 'rushi.rack.v1';

  /* ── 数据 ── */
  const TABS = [
    { key: 'letters', label: '信' },
    { key: 'diary',   label: '日记' },
    { key: 'keep',    label: '收藏' },
    { key: 'things',  label: '物' }
  ];
  function seedDocs() {
    const now = Date.now(), D = 864e5;
    return [
      { id: 's1', tab: 'letters', kind: 'letter', title: '灯亮的时候', body: '灯亮的时候，字就在墙里走着。', ts: now - 1 * D },
      { id: 's2', tab: 'letters', kind: 'letter', title: '如是的第一封信', body: '你来啦。这面墙是你的写字台。想说什么，写下它，盖上印，寄出去——剩下的，交给路上。', ts: now - 2 * D },
      { id: 'd1', tab: 'diary', kind: 'diary', title: '十月廿六', body: '把一件事做完，比想十件事安稳。', ts: now - 5 * D },
      { id: 'k1', tab: 'keep', kind: 'keep', title: '慢', body: '慢一点，树也会长完它的一生。', ts: now - 12 * D },
      { id: 'k2', tab: 'keep', kind: 'keep', title: '净', body: '后来的人打扫干净，永远保持清澈与纯粹。', ts: now - 20 * D, picked: true },
      { id: 't1', tab: 'things', kind: 'thing', title: '一段红绳', body: '不知道原来系着什么。', ts: now - 30 * D },
      { id: 't2', tab: 'things', kind: 'thing', title: '一块磨刀石', body: '中间凹下去了，是它干过的活。', ts: now - 60 * D }
    ];
  }
  let docs = [];
  function load() {
    try {
      const raw = localStorage.getItem(LS);
      docs = raw ? JSON.parse(raw) : seedDocs();
      if (!raw) save();
    } catch (e) { docs = seedDocs(); }
  }
  /* 12-02 卡011-8 读者切卡: 信标签从统一卡片格式读(sent=我寄出的 / received=别人寄来的)·按 cardId 去重·旧 lamp.letter 事件仍兼容 */
  function foldCards() {
    const CD = window.RSCard; if (!CD) return 0;
    let store = null; try { store = JSON.parse(localStorage.getItem(CD.KEY)); } catch (e) {}
    const cards = (store && Array.isArray(store.cards)) ? store.cards : [];
    let added = 0;
    cards.filter(c => (c.status === 'sent' || c.status === 'received') && c.msg).sort((a, b) => (a.sentAt || a.ts || 0) - (b.sentAt || b.ts || 0)).forEach(c => {
      if (docs.some(d => d.cardId === c.id)) return;
      docs.push({ id: 'C' + c.id, cardId: c.id, tab: 'letters', kind: 'letter', title: (c.msg || '').slice(0, 12) || '一张明信片', body: (c.msg || '') + (c.status === 'sent' ? '\n〔寄出 · ' + (CD.codePretty ? CD.codePretty(c) : '') + '〕' : ''), ts: c.sentAt || c.ts || 0, srcTs: c.ts || 0 });
      added++;
    });
    if (added) { save(); needsPaint = true; }
    return added;
  }
  function save() { try { (window.RSData || { set: function (k, v) { try { localStorage.setItem(k, v); } catch (e2) {} } }).set(LS, JSON.stringify(docs)); } catch (e) {} }   /* 11-24 地基: 双写(LS+IDB) */

  /* ── 风化三档 ── */
  function ageWord(ts) {
    const d = (Date.now() - ts) / 864e5;
    if (d < 3) return '新近';
    if (d < 21) return '搁了些时候';
    return '很久没动';
  }
  function ageAlpha(ts) {
    const d = (Date.now() - ts) / 864e5;
    if (d < 3) return 1;
    if (d < 21) return .78;
    return .55;
  }

  /* ── 纸面绘制(皮) ── */
  const paper = document.createElement('canvas'); paper.width = PW; paper.height = PH;
  const g = paper.getContext('2d');
  let curTab = 'letters';
  let needsPaint = true;
  window.__rackDebug = { fold: () => { try { return foldCards(); } catch (e) { return -1; } }, docs: () => docs.length, has: (idv) => docs.filter(d => d.cardId === idv).length };   /* 12-02 卡011-8: 调试钩子(探针读卡用·不改行为) */

  function paint(env) {
    const P = window.RSPAL; if (!P) return;
    g.fillStyle = P.hex('paper'); g.fillRect(0, 0, PW, PH);
    /* φ 网格参考: 标签列在左 0.236 线内, 文档区在 0.236..0.764 */
    const tabX0 = PW * .07, tabW = PW * .14, docX0 = PW * .26, docX1 = PW * .88;
    /* 标签页(竖排) */
    const gy = window.RSPHI;
    const slots = gy ? gy.group(TABS.length, .18, .82) : TABS.map((_, i) => .2 + i * .2);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    TABS.forEach((t, i) => {
      const y = slots[i] * PH;
      const on = t.key === curTab;
      const cx = tabX0 + tabW / 2;
      if (on) { g.fillStyle = P.rgba('zhuSeal', .10); g.fillRect(tabX0, y - 44, tabW, 88); }
      g.fillStyle = on ? P.hex('ink1') : P.hex('ink3');
      g.font = '34px "Songti SC","STSong","SimSun",serif';
      g.fillText(t.label, cx, y);
      g.font = '15px Consolas,monospace';
      g.fillStyle = P.hex('ink4');
      g.fillText(String(docs.filter(d => d.tab === t.key).length), cx, y + 30);
    });
    /* 文档区: 一页五行纸条 */
    const list = docs.filter(d => d.tab === curTab).sort((a, b) => b.ts - a.ts).slice(0, 5);
    const rowH = PH * .13, y0 = PH * .18;
    list.forEach((d, i) => {
      const y = y0 + i * rowH;
      const a = ageAlpha(d.ts);
      g.fillStyle = P.rgba('paperHi', .9);
      g.fillRect(docX0, y, docX1 - docX0, rowH - 18);
      g.strokeStyle = P.rgba('ink4', .5); g.lineWidth = 1;
      g.strokeRect(docX0, y, docX1 - docX0, rowH - 18);
      g.textAlign = 'left';
      g.fillStyle = P.rgba('ink1', a);
      g.font = '30px "Songti SC","STSong","SimSun",serif';
      g.fillText(d.title.slice(0, 14), docX0 + 28, y + 34);
      g.fillStyle = P.rgba('ink3', a);
      g.font = '19px "Songti SC","STSong","SimSun",serif';
      g.fillText(d.body.slice(0, 24), docX0 + 28, y + 72);
      g.textAlign = 'right';
      g.font = '15px Consolas,monospace';
      g.fillStyle = P.hex('ink4');
      g.fillText(ageWord(d.ts) + (d.picked ? ' · 已拓' : ''), docX1 - 22, y + 34);
    });
    /* 空态 */
    if (!list.length) {
      g.textAlign = 'center';
      g.fillStyle = P.hex('ink4');
      g.font = '26px "Songti SC","STSong","SimSun",serif';
      g.fillText('这一格还空着', (docX0 + docX1) / 2, PH * .45);
    }
    /* 天头: 藏书票位(左上·名/印/号 占位) */
    g.textAlign = 'left';
    g.fillStyle = P.hex('ink4');
    g.font = '16px Consolas,monospace';
    g.fillText('此夹属于你', PW * .07, PH * .07);
    /* 底部 */
    g.textAlign = 'center';
    g.fillStyle = P.hex('ink4');
    g.font = '20px "Songti SC","STSong","SimSun",serif';
    g.fillText('只 属 于 你', PW / 2, PH * .93);
    needsPaint = false;
  }

  /* ── DOM 抽出层(皮) ── */
  let wrap = null, cardEl = null, openDoc = null;
  function ensureDom() {
    if (wrap) return;
    const P = window.RSPAL; if (!P) return;
    wrap = document.createElement('div');
    wrap.id = 'rackCard';
    wrap.innerHTML =
      '<div class="rk-dim"></div>' +
      '<div class="rk-paper"><div class="rk-title"></div><div class="rk-body"></div>' +
      '<div class="rk-meta"></div><button class="rk-pick"></button><button class="rk-back">放回</button></div>';
    const css = document.createElement('style');
    css.textContent = [
      '#rackCard{position:fixed;inset:0;display:none;z-index:8;font-family:"Songti SC","STSong","SimSun",serif}',
      '#rackCard.on{display:block}',
      '.rk-dim{position:absolute;inset:0;background:' + P.rgba('xuan', .30) + ';opacity:0;transition:opacity .5s}',
      '#rackCard.on .rk-dim{opacity:1}',
      '.rk-paper{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,88vw);max-height:74vh;overflow:auto;background:' + P.rgba('paperHi', .97) + ';border-radius:3px;padding:34px 40px 40px;box-shadow:0 0 0 1px ' + P.rgba('xuan', .10) + ',0 22px 70px ' + P.rgba('xuan', .26) + ';transition:transform .55s cubic-bezier(.22,.68,.32,1),opacity .45s}',
      '.rk-title{font-size:26px;color:' + P.hex('ink1') + ';margin-bottom:14px}',
      '.rk-body{font-size:19px;line-height:2;color:' + P.hex('ink1') + ';white-space:pre-wrap}',
      '.rk-meta{font:12px/1 Consolas,monospace;letter-spacing:.2em;color:' + P.hex('ink3') + ';margin-top:22px}',
      '.rk-back{position:absolute;right:30px;bottom:-14px;width:64px;height:64px;border-radius:50%;border:1px solid ' + P.rgba('ink2', .4) + ';background:transparent;color:' + P.hex('ink2') + ';font:12px/1 Consolas,monospace;cursor:pointer}',
      '.rk-pick{position:absolute;right:110px;bottom:6px;border:1px solid ' + P.rgba('zhuSeal', .5) + ';background:transparent;color:' + P.hex('zhuSeal') + ';font:11px/1 Consolas,monospace;letter-spacing:.2em;padding:9px 14px;border-radius:2px;cursor:pointer;display:none}',
      '.rk-pick.on{display:block}'
    ].join('');
    document.head.appendChild(css);
    document.body.appendChild(wrap);
    cardEl = wrap.querySelector('.rk-paper');
    wrap.querySelector('.rk-back').addEventListener('click', closeCard);
    wrap.addEventListener('pointerdown', e => { if (e.target === wrap.querySelector('.rk-dim')) closeCard(); });
    wrap.querySelector('.rk-pick').addEventListener('click', () => {
      if (!openDoc) return;
      openDoc.picked = !openDoc.picked;
      save();
      bus.emit({ type: 'rack.picked', from: id, doc: { title: openDoc.title, body: openDoc.body, picked: openDoc.picked } });
      refreshPickBtn();
      needsPaint = true;
    });
  }
  function refreshPickBtn() {
    const b = wrap.querySelector('.rk-pick');
    if (openDoc && openDoc.tab === 'keep') { b.classList.add('on'); b.textContent = openDoc.picked ? '已拓 · 再点收回' : '拓上墙'; }
    else b.classList.remove('on');
  }
  function openCard(d) {
    ensureDom();
    openDoc = d;
    wrap.querySelector('.rk-title').textContent = d.title;
    wrap.querySelector('.rk-body').textContent = d.body;
    wrap.querySelector('.rk-meta').textContent = ageWord(d.ts) + (d.picked ? ' · 已拓' : '');
    refreshPickBtn();
    wrap.classList.add('on');
  }
  function closeCard() { if (wrap) wrap.classList.remove('on'); openDoc = null; }

  /* ── 命中检测: 面纸坐标(粗) ── */
  function hitTab(px, py) {
    const slots = window.RSPHI ? window.RSPHI.group(TABS.length, .18, .82) : TABS.map((_, i) => .2 + i * .2);
    for (let i = 0; i < TABS.length; i++) {
      const y = slots[i] * PH;
      if (py > y - 55 && py < y + 55 && px > PW * .05 && px < PW * .24) return TABS[i].key;
    }
    return null;
  }
  function hitDoc(px, py) {
    const list = docs.filter(d => d.tab === curTab).sort((a, b) => b.ts - a.ts).slice(0, 5);
    const rowH = PH * .13, y0 = PH * .18;
    for (let i = 0; i < list.length; i++) {
      const y = y0 + i * rowH;
      if (py > y && py < y + rowH - 18 && px > PW * .26 && px < PW * .88) return list[i];
    }
    return null;
  }

  /* ── 模块接口 ── */
  const bus = { emit() {}, on() {} };
  const face = {
    id: id, name: name,
    paper: { w: PW, h: PH, base: '#ECEAE2' },
    paperCanvas: paper, __g: g,
    __i: -1, __state: 'sleep', __drawn: false,
    init(host, busRef) {
      bus.emit = m => busRef.emit(m);
      bus.on = (t, fn) => busRef.on(t, fn);
      load();
      try { foldCards(); } catch (e) {}                                                   /* 12-02 卡011-8: 开机折一次(在 load 之后) */
      busRef.emit({ type: 'face.ready', from: id, to: 'box' });
      /* 灯语墙私藏的信 → 信标签(引用式落档: 灯语墙是正文真源, 这里存条目) */
      busRef.on('lamp.letter', m => {
        /* 10-27 外审⑥-三: letter 为只读引用——入架浅拷贝, 与灯语墙内存隔离(reload 脱钩/双向污染都防) */
        const L = m && m.letter ? Object.assign({}, m.letter) : null; if (!L) return;
        if (docs.some(d => d.kind === 'letter' && d.srcTs === L.ts)) return;
        docs.push({ id: 'L' + L.ts, tab: 'letters', kind: 'letter', title: (L.body || '').slice(0, 12) || '一封信', body: L.body || '', ts: L.ts, srcTs: L.ts });
        save(); needsPaint = true;
      });
    },
    wake() { this.__state = 'awake'; try { foldCards(); } catch (e) {} needsPaint = true; },   /* 12-02 卡011-8: 回面时从卡折一次 */
    sleep() { this.__state = 'sleep'; closeCard(); },
    draw(g2, env) {
      if (needsPaint || !this.__drawn) { paint(env); this.__drawn = true; }
      g2.drawImage(paper, 0, 0);
    },
    input(evt) {
      if (!evt) return;
      if (evt.type === 'retract') { closeCard(); return; }
      if (evt.type !== 'down' || !evt.u) return;
      const tb = hitTab(evt.u, evt.v);
      if (tb) { curTab = tb; needsPaint = true; return; }
      const dc = hitDoc(evt.u, evt.v);
      if (dc) openCard(dc);
    },
    snapshot() { return null; },
    send(to, msg) { bus.emit({ type: 'face.msg', from: id, to: to, payload: msg }); },
    on(type, fn) { bus.on(type, fn); },
    __rackDebug: {
      docs: () => docs.slice(),
      tab: () => curTab,
      relist: () => { docs = seedDocs(); save(); needsPaint = true; },
      openFirst: () => { const l = docs.filter(d => d.tab === curTab)[0]; if (l) openCard(l); }
    }
  };
  window.FaceRack = face;
  return face;
})();
