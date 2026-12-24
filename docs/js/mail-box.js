/* ────────────────────────────────────────────────────────────────────────────
   mail-box.js — 信箱(暂名·归物候架域)· 2026-12-23 · 信箱迁移 第 2 步「接通」
   来历: 第 1 步(同日上午)把 wall-lamp.js 里的旧信箱存储层与萤火巷邮差逐字搬到这里(纯搬家);
         第 2 步接通——邮差的回信直接进卡库(rushi.card.v1), 物候架收件箱当场多一张, 不再投旧信箱。
   现在它管四件事:
     1. 邮差: 订 mail.sent(灯语墙寄出一张卡) → 排程一封回信(45–90 秒; ?mailFast=1 → 8 秒) → 到点投进卡库、发 mail.received;
        到期时刻存 rushi.mail.replyAt; 关页期间到期 → 开机补投(「等信」的仪式); 入库之后才清闹钟; 按到期时刻认, 同一封不投两次。
     2. 出厂来信(「你来啦。」): 开机时卡库里还没有如是寄来的卡, 才种一张(老装机不重复)。
     3. 假信箱(?mail=1): 调试用, 开机时直接种三张收到的卡。
     4. 回答「收件箱里有几封」——灯语墙调试口子里的 n / mailN 从这里取(收到的明信片, 与物候架收件箱卷同一筛法)。
   旧信箱 rushi.lamp.mail.v1 从此只读不写(开机折入 RSCard.fold 认它; ?lampFresh=1 清掉它和路上的回信)。
   对宿主的依赖:
     加载时——只要 window; 须在 js/wall-lamp.js 之前加载(灯语墙靠 window.RSMail 转接)。
     调用时——init(总线)(盒子装配六面之后调)·boot()(盒子开机折入之后调)·window.RSCard · window.RSData。
   导出: window.RSMail(init · boot · inboxN · inboxFirstTs · schedulePostmanReply · deliverPostmanReply · __debug)。
   探针: web/probe/probe-card-1130.html(m=mail 假信箱 · m=fold 折入+出厂来信 · m=reply 回信到货/补投/不重投/不重种/旧钥匙不动)。
   方案: docs/设计决策/信箱迁移-动工论述-2026-12-23.md。
   ──────────────────────────────────────────────────────────────────────────── */
(function (root) {
root.RSMail = (function () {
  'use strict';
  const qs = new URLSearchParams(root.location.search.slice(1) || root.location.hash.slice(1));
  const id = 'mail-box';
  const REPLY_KEY = 'rushi.mail.replyAt', LEG_LAMP = 'rushi.lamp.mail.v1';
  const SEED_MSG = '你来啦。\n这面墙是你的写字台。想说什么，写下它，盖上印，寄出去——剩下的，交给路上。';   /* 出厂来信·正文与 10-20 起的原种子一字不差 */
  const FAKE = [['灯亮的时候，字就在墙里走着。', 36e5], ['今天的风比昨天软。', 5 * 864e5], ['把一件事做完，比想十件事安稳。', 20 * 864e5]];   /* ?mail=1 假信箱三封·[正文, 几毫秒前] */
  const REPLY_LINES = [
    '你的稿件我们收到了，随风寄去一叶。',
    '信已到巷口。风大，明日再走。',
    '收到。灯下读了三遍，择日回你。',
    '这一封排在第八位，不急，会送到。'
  ];
  let bus = { emit: function () {} };
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };

  if (qs.has('lampFresh')) { lsDel(LEG_LAMP); lsDel(REPLY_KEY); }   /* 开发页每次拿干净底图: 旧钥匙清掉(不重种·折入就折不到旧信了)·路上的回信清掉 */

  /* ── 读卡库(同步; LS 是真相源——与物候架 allCards 同一读法) ── */
  function readStore() {
    const CD = root.RSCard; if (!CD) return null;
    let o = null; try { o = JSON.parse(lsGet(CD.KEY)); } catch (e) {}
    if (!o || !Array.isArray(o.cards)) return CD.emptyStore();
    return { v: CD.V, seq: +o.seq || o.cards.length, cards: o.cards.map(c => { try { return CD.upgrade(c); } catch (e) { return c; } }) };
  }
  const isInbox = c => c.status === 'received' && c.kind === 'postcard';   /* 与物候架收件箱卷同一个筛法(faces-rack.js reload) */
  function inboxN() { const s = readStore(); return s ? s.cards.filter(isInbox).length : 0; }
  function inboxFirstTs() {
    const s = readStore(); if (!s) return 0;
    const t = s.cards.filter(isInbox).map(c => +c.ts || 0).sort((a, b) => a - b);
    return t.length ? t[0] : 0;
  }

  /* ── 往卡库里放一张收到的卡: 读 LS → receive 入库 → addCard 取连号 → 写回。
     中间不让出主线程, 和灯语墙的存盘(它每次存前重读 LS)不会互相盖 ── */
  function putLetter(from, msg, ts) {
    const CD = root.RSCard, s = readStore();
    const c = CD.addCard(s, CD.receive({ kind: 'postcard', from: from, to: 'me', msg: msg, signed: false, stamps: [], ts: ts, sentAt: ts }, ts));
    const raw = JSON.stringify(s);
    if (root.RSData) { try { root.RSData.set(CD.KEY, raw); } catch (e) { lsSet(CD.KEY, raw); } } else lsSet(CD.KEY, raw);
    return c;
  }

  /* ── 萤火巷邮差 ── */
  function schedulePostmanReply() {
    const fast = qs.has('mailFast');
    const delay = fast ? 8000 : 45000 + Math.random() * 45000;
    lsSet(REPLY_KEY, String(Date.now() + delay));            /* 到期时刻存盘: 关页期间到期 → 开机补投 */
    setTimeout(deliverPostmanReply, delay + 50);
  }
  function deliverPostmanReply() {
    let due = 0;
    try { due = +(lsGet(REPLY_KEY) || 0); } catch (e) {}
    if (!due || Date.now() < due) return;                     /* 没有在路上 · 还没到点 */
    const CD = root.RSCard, s = CD ? readStore() : null;
    if (!s) return;
    let done = false;
    try {
      const got = s.cards.filter(c => c.from === 'firefly' && c.status === 'received');   /* 巷口寄来的回信 */
      if (!got.some(c => c.ts === due)) {                     /* 按到期时刻认: 这封投过了就不再投(中途断过也不重) */
        const c = putLetter('firefly', REPLY_LINES[got.length % REPLY_LINES.length], due);
        bus.emit({ type: 'mail.received', from: id, to: 'box', payload: { card: c } });   /* 物候架听见就刷新(收件箱当场多一张) */
      }
      done = true;
    } catch (e) {}
    if (done) lsDel(REPLY_KEY);                               /* 入库之后才清闹钟 */
  }
  function resumeReply() {                                    /* 开机: 路上有回信 → 到期的 1.2 秒后补投 · 没到期的按时投 */
    let due = 0;
    try { due = +(lsGet(REPLY_KEY) || 0); } catch (e) {}
    if (!due) return;
    const wait = due - Date.now();
    setTimeout(deliverPostmanReply, wait <= 0 ? 1200 : wait + 50);
  }

  /* ── 开机(盒子在折入之后调): 出厂来信 · 假信箱 · 补投 ── */
  function boot() {
    try {
      if (qs.has('mail')) {                                   /* 调试: 假信箱——直接种三张收到的卡 */
        const now = Date.now();
        FAKE.forEach(f => putLetter('firefly', f[0], now - f[1]));
      } else {
        const s = readStore();
        if (s && !s.cards.some(c => c.from === 'rushi')) putLetter('rushi', SEED_MSG, Date.now());   /* 卡库里还没有如是寄来的卡 → 种出厂来信(老装机折入过那张, 就不重种) */
      }
    } catch (e) {}
    resumeReply();
    return { inbox: inboxN() };
  }
  function init(busRef) {                                     /* 盒子装配六面之后调: 领总线 */
    if (!busRef) return;
    bus.emit = m => busRef.emit(m);
    busRef.on('mail.sent', () => { try { schedulePostmanReply(); } catch (e) {} });   /* 灯语墙寄出一张卡 → 排程一封回信(灯语墙自己不认识邮差) */
  }

  return {
    init: init, boot: boot,
    inboxN: inboxN, inboxFirstTs: inboxFirstTs,
    schedulePostmanReply: schedulePostmanReply, deliverPostmanReply: deliverPostmanReply,
    __debug: () => ({ inbox: inboxN(), replyAt: +(lsGet(REPLY_KEY) || 0), now: Date.now() })
  };
})();
})(window);
