/* ═══════════════════════════════════════════════════════════
   faces-rack.js — 物候架 v2「转轮」（面2 · 私域）· 2026-12-14

   依据：《物候架-并入正式-复述稿-2026-12-14》（Casey 通过）。三条裁定：
        ① 卡滑到小六面体领地线：沉到台面下面（不是变淡，是被台面底色盖住）
        ② 上下滑是卡片，左右滑是换卷
        ③ 风化 99 天封顶
        《物候架-格子表-v1.4-2026-12-14》（自检 tools/rack_grid_v14.js）· 可拨小样 v14（docs/设计决策/样张/）
   画面：只取摩天轮右下一段。轮心在画面外左上方。卡从右上进来，沿右侧下行，下半左弯，从左下滑出。
        整圈循环 · 卡不淡出 · 主卡最大。满屏面（同灯语壁）：纸铺满整个窗口。
   手势：上下拖＝转轮（惯性 · 停到卡槽）；轻点主卡＝掉出／再点回位；掉出的卡上摁住 350ms＝打开；左右拖＝换卷。
        凡碰是回应，凡摁住是承诺。
   数据：读统一卡片格式（RSCard · rushi.card.v1）。四个卷：收件箱／已发送／收藏夹／新件·草稿（一圈空白卡）。
        旧四标签数据（rushi.rack.v1）只留在盘上，不再显示（折入钩子保留给旧探针）。
   打开：只到门口——发 rack.open（带卡的编号），并走宿主的 goRoom 转到契约壁或灯语墙。
   本版没做的（各是后面一张卡）：与灯语墙共用同一个画卡函数 · 未读与面灯 · 宽屏左边的空白 · 契约壁读一张指定的卡。

   承重 29：一切位置认下面的 GRID（像素常数全在这张表里）；gridBad() 是这张表自带的不变量。
   宿主契约：在屋里时每帧 draw · wake/sleep 醒睡（wake 自验在前台）· 只收单指，手势自己做 DOM 层（同灯语墙 #lampTouch）。
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const PW = 1024;                                   /* 纸宽恒 1024（宿主规矩；高随页） */
  const id = 'almanac-rack', name = '物候架';
  const LS = 'rushi.rack.v1', LS_SEEN = 'rushi.rack.seen.v1';
  const DAY = 864e5;
  const W0 = 170, H0 = 255;                          /* 卡面的设计单位（2:3）·与小样同一套版位 */

  /* ── 格子表（承重 29：一切位置认这张表）────────────────────────── */
  const GRID = Object.freeze({
    DW: 390, DH: 844, LIFT: 84,                      /* 参考画幅＝手机竖屏（λ＝1）；整体上移 84。画幅宽随屏幕变、锚点规则见 LV */
    HUB: Object.freeze({ x: -250, y: 95 }),          /* 轮心（λ＝1 的手机帧；未含上移；上移在 rimPt 里做） */
    R: 596, RY: 733,                                 /* 横半径（λ＝1）／竖半径：仰拍时下半圈更近，竖向长 23% */
    VP: Object.freeze({ x: 195, y: -760 }),          /* 竖线的灭点（头顶上方）：卡上窄下宽——每张卡都按它算形状（卡不拉伸） */
    N: 29, TOP: 20, MAIN: -30,                       /* 挂位数（λ＝1；宽屏随弧长放大，见 nOf）· 第一张的基准角 · 主卡位角度 */
    CARD: Object.freeze({ h0: .25, h1: .13, aspect: 3, landK: 2 / 3 }),   /* 竖卡：高＝屏高×(h0+h1×u)，宽＝高/3。横卡＝横过来的纸·纸量不变：高＝竖卡高×landK(2/3)，宽＝竖卡高（Casey 12-14：按实际大小、实际长宽比挂上去） */
    LEAN: .6, LEANCAP: .3,                           /* 卡随轮缘微倾 · 封顶（轨道横向处不被拽歪） */
    PULL: Object.freeze({ k: .4, up: .05, upH: .27, dur: 380, margin: 16 }),   /* 掉出：朝左抽四成 · 略上移；左边以离屏幕左缘 16px 为界（横卡宽·四成会抽出屏幕） */
    OPEN: Object.freeze({ dx: -10, dy: -40, dur: 320, go: 380 }),    /* 打开：再上抬一点 · 片刻后转面 */
    SNAP: Object.freeze({ dur: 480, over: 1.3, fling: .14, settle: 240 }),   /* 停位：微过冲 · 惯性投掷 · 轻点时补转 */
    HOLD: 350, SLOP: 8, TAP: 350,                    /* 摁住 350ms＝承诺 · 位移过 8px 才算拖 · 350ms 内松手算轻点 */
    MASK: Object.freeze({ gap: 16, feather: 24 }),   /* 遮罩线＝领地线上方 16 · 其上 24 为柔边 */
    CLEAR: 9, LIFTMAX: 90,                           /* 主卡底距柔边至少留 9；矮宽屏上为此整幅上移，上限 90（卷名仍在画顶下 60）——还不够时卡等比量高（LV.kH） */
    TITLE: Object.freeze({ x: 62, y: 150, dotsY: 180, dotGap: 13, dotR: 2.2 }),
    VOL: Object.freeze({ swipe: .25, dur: 420, edge: .3 }),          /* 换卷：拖过四分之一屏或甩出去就换 */
    WEATHER: Object.freeze({ days: 99 }),            /* 风化 99 天封顶（Casey 12-14） */
    CACHE: Object.freeze({ px: 8e6, pad: 28, bigAt: .33, tierBig: 4, tierSmall: 2.4 }),    /* 卡面小图：总像素预算（8M px≈32MB）· 大卡清一档 */
    DENSE: Object.freeze({ step: 8, near: 3, k: 1.55 }),              /* 密轮＝卡数超过挂位的 1.55 倍（手机上＝45 张）：只有主卡前后 3 张画细，其余只画纸影——每帧的成本不随卡数涨。原按「间距不足 8°」判，宽屏挂位变多后会误判 */
    SIDE: 'left'                                     /* 靠左／靠右（Casey 12-15 定义）＝卡消失的那一侧：现为靠左（左下角出画）；靠右＝同一公式镜像，未做 */
  });
  const VOLS = Object.freeze([                       /* 四个卷：色从国色取；dest＝打开后去哪一面（0 契约壁 · 1 灯语墙） */
    Object.freeze({ key: 'inbox', label: '收件箱',     color: 'tianqing', dest: 0 }),
    Object.freeze({ key: 'sent',  label: '已发送',     color: 'canglan',  dest: 0 }),
    Object.freeze({ key: 'keep',  label: '收藏夹',     color: 'zheshi',  dest: 0 }),
    Object.freeze({ key: 'draft', label: '新件 · 草稿', color: 'zhehuang', dest: 1 })
  ]);
  const WHO = { me: 'Casey', rushi: '如是', everybody: '大家', firefly: '邮差' };   /* 卡上的门与出自：写成人话 */
  const who = v => (v === '' || v == null) ? '' : (WHO[v] || v);

  /* ── 小工具 ── */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const normA = a => ((a % 360) + 540) % 360 - 180;                 /* 角度折算到一圈以内 */
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeOutBack = t => { const c1 = GRID.SNAP.over; return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const now = () => performance.now();

  /* ── 活几何（随屏幕变·每次 map() 刷新；初值＝手机参考画幅 λ＝1）────────────────
     锚点规则（Casey 12-15 定）：屏幕是输入，弧是算出来的——
     · 卡消失的那个下角＝锚点（靠左＝左下角）；从锚点往上画弧，卡进入的点是算出来的；卡不拉伸；背景自适应屏幕
     · 缩放 s 不变（宽高两限取小）：窄于设计比例的手机与 v1.5 逐像素相同
     · 画幅宽 wd＝纸宽/s（多出来的宽度不再堆在一边）；宽屏＝把手机的轮横向拉开 λ＝wd/390 倍：
       轮心横距与横半径同倍、竖半径不变——锚点（弧交左缘·80% 高）与入口（弧交上边·89% 宽）在每种屏上同位
     · 卡不拉伸是构造出来的：每张卡按手机那套公式算形状（rimPt·GRID.VP·GRID.R），只把挂点横移 (λ−1)×挂点 x
     · 挂位数随 λ 走（主卡位的疏密与手机相同）；灭点不动。自检：tools/rack_grid_v16.js */
  const LV = { lam: 1, wd: GRID.DW, N: GRID.N, kH: 1, tg: null };
  function tgOf(lam) { const a = GRID.MAIN * Math.PI / 180, x = GRID.R * lam * Math.sin(a), y = GRID.RY * Math.cos(a); return { x: x, y: y, n: x * x + y * y }; }   /* 主卡位处的轮缘方向（拖动量往它投影＝转轮） */
  function nOf(lam) {                                               /* 挂位数：主卡位处相邻两挂位的弧长与手机相同（29 起·72 封顶） */
    const sp = r => Math.hypot(GRID.R * r * Math.sin(GRID.MAIN * Math.PI / 180), GRID.RY * Math.cos(GRID.MAIN * Math.PI / 180));
    return clamp(Math.round(GRID.N * sp(lam) / sp(1)), GRID.N, 72);
  }
  LV.tg = tgOf(1);

  /* ══ 数据 ══════════════════════════════════════════════════ */
  /* 旧四标签的数据（rushi.rack.v1）：画面不再显示它，但盘上的行为与 v1 保持一致——首次运行仍种 7 条示例（旧探针 card-fold 按「开机 8 张卡」数，旧键也不动）。 */
  let docs = [];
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
  function load() {
    try { const raw = localStorage.getItem(LS); docs = raw ? JSON.parse(raw) : seedDocs(); if (!Array.isArray(docs)) docs = seedDocs(); if (!raw) save(); } catch (e) { docs = seedDocs(); }   /* 与 v1 同：没有旧键就种示例并写盘 */
  }
  function save() { try { (window.RSData || { set: function (k, v) { try { localStorage.setItem(k, v); } catch (e2) {} } }).set(LS, JSON.stringify(docs)); } catch (e) {} }
  /* 12-02 卡011-8：从统一卡片格式折入信标签（按 cardId 去重）。本版画面不再读它，只为旧探针留门。 */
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
    if (added) save();
    return added;
  }
  /* 统一卡片格式 → 四个卷。信箱的正源是 rushi.card.v1（LS 是真相源，同步读）。 */
  const S = {
    vol: 0, lists: [[], [], [], []], rot: [0, 0, 0, 0], rotInit: [false, false, false, false], top: [null, null, null, null],
    pulled: 0, pulledK: -1, opened: false, openedByHold: false, openedCard: null, lift: 0,
    snap: null, pullAnim: null, liftAnim: null, volX: 0, volAnim: null, drawOrder: [],
    activeId: null, dragging: false, last: null, moved: 0, net: 0, vel: 0, vx: 0, downT: 0, down0: null, axis: null, anchor: null,
    holdTimer: 0, holdPress: false, goTimer: 0, restT: 0, restMain: -1, seenAt: 0, opens: 0, cancels: 0, lastCancel: ''
  };
  function allCards() {
    const CD = window.RSCard; if (!CD) return [];
    let o = null; try { o = JSON.parse(localStorage.getItem(CD.KEY)); } catch (e) {}
    if (!o || !Array.isArray(o.cards)) return [];
    return o.cards.map(c => { try { return CD.upgrade(c); } catch (e) { return null; } }).filter(Boolean)
      .filter(c => c.status !== 'trashed' && !(c.legacy && c.legacy.key === LS));   /* 丢却的不在架上；旧四标签折进来的先不显示 */
  }
  const isPost = c => c.kind === 'postcard';
  const byNew = (a, b) => (b.sentAt || b.ts || 0) - (a.sentAt || a.ts || 0);
  function reload() {
    map(null);                                                     /* 先刷新活几何（挂位数随屏变） */
    const CD = window.RSCard, all = allCards();
    const blank = c => { try { return CD.isBlank(c); } catch (e) { return false; } };
    const drafts = CD ? all.filter(c => c.status === 'writing' && !blank(c) && isPost(c)).sort(byNew) : [];
    const nb = Math.max(1, LV.N - drafts.length);                   /* 新件卷：草稿排前，后面补白纸，凑满一圈（挂位数随屏变） */
    const next = [
      all.filter(c => c.status === 'received' && isPost(c)).sort(byNew),
      all.filter(c => c.status === 'sent' && isPost(c) && c.from === 'me').sort(byNew),
      all.filter(c => c.picked && isPost(c)).sort(byNew),
      drafts.concat(Array.from({ length: nb }, () => ({ blank: true, id: 'blank', ts: 0, shape: 'portrait' })))
    ];
    const pid = (S.pulledK >= 0 && S.lists[S.vol][S.pulledK]) ? S.lists[S.vol][S.pulledK].id : null;   /* 重读前先记住掉出的是哪一张：按编号认，不按序号（新信插进来序号会错位） */
    S.lists = next;
    if (DEMO_SHAPE) S.lists = S.lists.map(l => l.map((c, i) => c.blank ? c : Object.assign({}, c, { shape: (DEMO_SHAPE === 'land' || i % 3 === 2) ? 'landscape' : 'portrait' })));   /* 演示开关：只为在真机上看横卡 */
    if (S.pulledK >= 0) {
      const i = pid == null ? -1 : next[S.vol].findIndex(c => c.id === pid);
      if (i < 0) { S.pulledK = -1; S.pulled = 0; S.pullAnim = null; S.opened = false; S.openedCard = null; S.lift = 0; S.liftAnim = null; clearTimeout(S.goTimer); S.goTimer = 0; }   /* 那张卡不在了（被丢却等）：一切归位 */
      else S.pulledK = i;
    }
    for (let v = 0; v < VOLS.length; v++) {                             /* 每个卷：排头换了（来了新的）就回到最新的一张；轮角落在有效范围之外（卡变少了）就收回范围里 */
      const top = next[v].length ? next[v][0].id : null;
      if (S.rotInit[v] && top !== S.top[v]) S.rot[v] = rotMin(); S.top[v] = top;
      if (!looped(v)) { const lo = rotMin(), hi = Math.max(lo, rotMax(v)); S.rot[v] = (S.rot[v] < lo - stepOf(v) || S.rot[v] > hi + stepOf(v)) ? lo : clamp(S.rot[v], lo, hi); }   /* 不循环的卷：两头有界——只出头一格就收回边上；出得更远（卡一下少了很多）就回到最新的一张 */
      else S.rot[v] = rotMin() + (((S.rot[v] - rotMin()) % 360) + 360) % 360;               /* 循环的卷：折回一圈以内（位置不变） */
    }
    const f = storeFp(); if (f !== cacheFp) { cacheClear(); cacheFp = f; }   /* 卡库变了才重画小图：进面首帧不再白画一遍 */
  }
  const count = v => S.lists[v].length;
  /* 看过：一张卡在主卡位停稳过就算看过。记在 rushi.rack.seen.v1（面灯怎么跟，是后面的卡）。 */
  let seen = {}, seenDirty = 0;
  try { seen = JSON.parse(localStorage.getItem(LS_SEEN) || '{}') || {}; } catch (e) { seen = {}; }
  function markSeen(k) { const c = S.lists[S.vol][k]; if (!c || c.blank || c.id == null || seen[c.id]) return; seen[c.id] = Date.now(); seenDirty = now(); }
  function flushSeen() { if (!seenDirty) return; seenDirty = 0; try { localStorage.setItem(LS_SEEN, JSON.stringify(seen)); } catch (e) {} }
  function fadeOf(c) {                                               /* 风化：0＝新 · 1＝封顶（99 天） */
    if (c.blank) return 0;
    const d = Math.max(0, (Date.now() - (c.ts || c.sentAt || 0)) / DAY);
    return clamp(Math.log10(d + 1) / Math.log10(GRID.WEATHER.days + 1), 0, 1);
  }

  /* ══ 几何（参考帧 390×844 · 画幅宽随屏幕变）══════════════════════ */
  function uOf(a) { return clamp((GRID.TOP - normA(a)) / (GRID.TOP - GRID.MAIN), 0, 1); }   /* 0＝最上面（小）· 1＝主卡位及以下（大） */
  function cardH0(a) { return GRID.DH * (GRID.CARD.h0 + GRID.CARD.h1 * uOf(a)); }   /* 卡的高（不含量高系数） */
  function cardH(a) { return cardH0(a) * LV.kH; }                     /* 矮宽屏上整幅上移到顶还不够时，卡按可用高度等比收一点（手机上 kH＝1，分毫不动） */
  function rimPt(deg, k) { const a = deg * Math.PI / 180; return { x: GRID.HUB.x + GRID.R * (k || 1) * Math.cos(a), y: GRID.HUB.y - GRID.RY * (k || 1) * Math.sin(a) - GRID.LIFT }; }   /* 手机帧（λ＝1）里的轮缘点：卡、辐条、轮缘的 y 都按它；x 用的时候乘 λ（rimX） */
  const rimX = p => p.x * LV.lam;                                     /* 轮缘点的 x 横移到拉开的轮上（锚点规则：宽屏＝手机的轮横向拉开 λ 倍） */
  const stepOf = v => 360 / Math.max(LV.N, count(v));              /* 挂位等角：不满一圈留空位，多于则均分（挂位数随屏变，见 nOf） */
  const looped = v => count(v) >= LV.N;                            /* 挂满一圈才循环；不满的是一段弧，两头有界 */
  const rotMin = () => GRID.MAIN - GRID.TOP;                         /* 第 0 张（最新）正好在主卡位时的轮角 */
  const rotMax = v => rotMin() + (count(v) - 1) * stepOf(v);
  function angleIn(v, k) {                                           /* 第 k 张卡此刻的角度（掉出时邻卡让半格） */
    let a = GRID.TOP - k * stepOf(v) + S.rot[v];
    if (v === S.vol && S.pulled > 0 && k !== S.pulledK) a += (k < S.pulledK ? 1 : -1) * stepOf(v) * .5 * S.pulled;
    return a;
  }
  const angleOf = k => angleIn(S.vol, k);
  function mainK() { return mainOf(S.vol); }
  function mainOf(v) {                                             /* 第几张贴在主卡位（循环的卷按模算，不满一圈的夹在两头之间） */
    const N = count(v); if (!N) return 0;
    const i = Math.round((GRID.TOP + S.rot[v] - GRID.MAIN) / stepOf(v));
    return looped(v) ? ((i % N) + N) % N : clamp(i, 0, N - 1);
  }
  function ringDist(a, b, N, v) { const d = Math.abs(a - b); return looped(v) ? Math.min(d, N - d) : d; }
  function rubber(r) {                                               /* 不循环的卷：两头不硬停 */
    if (looped(S.vol)) return r;
    const lo = rotMin(), hi = Math.max(lo, rotMax(S.vol));
    return r < lo ? lo + (r - lo) * GRID.VOL.edge : (r > hi ? hi + (r - hi) * GRID.VOL.edge : r);
  }
  function slotNear(r) {                                             /* 离 r 最近的卡槽（槽＝某张卡正好在主卡位） */
    const st = stepOf(S.vol); let s = Math.round((r - rotMin()) / st) * st + rotMin();
    return looped(S.vol) ? s : clamp(s, rotMin(), Math.max(rotMin(), rotMax(S.vol)));
  }
  const avail = v => VOLS[v].key !== 'keep' || count(v) > 0;         /* 收藏夹现在没有来源也没有入口（收藏的真相源待 Casey 定）：有东西才出现，不留一个点进去永远空着的卷 */
  function sideVol(dir) {                                            /* 往 dir 方向（+1＝下一卷·−1＝上一卷）最近的一个到得了的卷；没有＝−1 */
    for (let v = S.vol + dir; v >= 0 && v < VOLS.length; v += dir) if (avail(v)) return v;
    return -1;
  }
  /* 一张卡的尺寸：带着自己的形（竖 2:3 · 横 3:2）。横卡＝横过来的纸·纸量不变 */
  const isLand = c => !!c && c.shape === 'landscape';
  function cardSize(a, shape) { const b = cardH(a); return shape === 'landscape' ? { h: b * GRID.CARD.landK, w: b } : { h: b, w: b / GRID.CARD.aspect * 2 }; }
  /* 一张卡的四角：挂在轮缘 · 基本竖直（略随轮缘倾斜）· 上窄下宽（竖线向灭点收拢）· 挂点横移到拉开的轮上（卡本身不拉伸） */
  function quad(a, ox, oy, shape) {
    const p = rimPt(a, 1), sz = cardSize(a, shape), h = sz.h, hw = sz.w / 2, ar = a * Math.PI / 180;
    const lean = clamp(GRID.R * Math.sin(ar) / (GRID.RY * Math.cos(ar)), -GRID.LEANCAP, GRID.LEANCAP) * h * GRID.LEAN;
    const ty = p.y + (oy || 0), by = ty + h, bx = p.x + lean + (ox || 0), T = rimX(p) - p.x;   /* T＝挂点沿拉开的轮缘横移：四角的 x 整体加 T，形状与手机上同角度的那张逐点相同 */
    const topX = xb => GRID.VP.x + (xb - GRID.VP.x) * (GRID.VP.y - ty) / (GRID.VP.y - by);
    const P = [{ x: topX(bx - hw) + T, y: ty }, { x: topX(bx + hw) + T, y: ty }, { x: bx - hw + T, y: by }, { x: bx + hw + T, y: by }];
    return { a: P[0], b: P[1], d: P[2], e: P[3], TL: (P[0].x < P[1].x) ? P[0] : P[1], TR: (P[0].x < P[1].x) ? P[1] : P[0],
             BL: (P[2].x < P[3].x) ? P[2] : P[3], BR: (P[2].x < P[3].x) ? P[3] : P[2], h: h, w: hw * 2 };
  }
  function inQuad(c, x, y) {                                         /* 设计坐标的一点是否落在卡内 */
    const P = [c.TL, c.TR, c.BR, c.BL]; let s = 0;
    for (let i = 0; i < 4; i++) { const A = P[i], B = P[(i + 1) % 4], cr = (B.x - A.x) * (y - A.y) - (B.y - A.y) * (x - A.x); if (cr !== 0) s += cr > 0 ? 1 : -1; }
    return Math.abs(s) === 4;
  }
  const box = q => ({ x0: Math.min(q.TL.x, q.TR.x, q.BL.x, q.BR.x), x1: Math.max(q.TL.x, q.TR.x, q.BL.x, q.BR.x), y0: Math.min(q.TL.y, q.TR.y, q.BL.y, q.BR.y), y1: Math.max(q.TL.y, q.TR.y, q.BL.y, q.BR.y) });
  const shapeOf = c => (isLand(c) ? 'landscape' : 'portrait');       /* 卡的形：没有这个字段的（旧数据、白纸）按竖卡 */
  function pullOffset(a, shape) {                                    /* 掉出与打开的位移：朝左抽（四成，但左边不越过离屏幕左缘 16px 的线——横卡宽，四成会抽出屏幕）· 略上移 · 打开再上抬 */
    const ox = Math.max(-GRID.PULL.k * cardSize(a, shape).w, GRID.PULL.margin - quad(a, 0, 0, shape).BL.x);
    return { x: ox * S.pulled + GRID.OPEN.dx * S.lift,
             y: -GRID.PULL.up * GRID.DH * GRID.PULL.upH * S.pulled + GRID.OPEN.dy * S.lift };
  }
  function pulledShape() { return S.pulledK >= 0 ? shapeOf(S.lists[S.vol][S.pulledK]) : 'portrait'; }
  function pulledQuad() { const sh = pulledShape(), o = pullOffset(angleOf(S.pulledK), sh); return quad(angleOf(S.pulledK), o.x, o.y, sh); }

  /* ══ 宿主对接：页矩形 · 纸 · 小六面体 ═════════════════════════ */
  function hostState() { try { return { mode: mode, view: viewFace }; } catch (e) { return null; } }   /* 宿主的词法全局：调用时才取（加载期碰不得） */
  function myIndex() { try { if (typeof FACES_ORDER !== 'undefined') { const i = FACES_ORDER.indexOf(face); if (i >= 0) return i; } } catch (e) {} return 2; }
  const STILL = /[?&]still(&|=|$)/.test(location.search);              /* 宿主的静帧出图（?still&face=N）：没有屋态，但要把这一面画出来 */
  const DEMO_SHAPE = /[?&]rackLand=1/.test(location.search) ? 'land' : (/[?&]rackMix=1/.test(location.search) ? 'mix' : '');   /* 演示开关（不是设置）：?rackMix=1 每三张里一张横卡·?rackLand=1 全横卡——给 Casey 在真机上找横卡的感觉。平时为空，什么都不改 */
  function awakeHere() { const h = hostState(); return !h || h.view === myIndex(); }                               /* 宿主正对着这一面（进面、在屋、收盒、静帧） */
  function contentOn() { const h = hostState(); return !h || (h.view === myIndex() && (h.mode === 'room' || h.mode === 'fold' || h.mode === 'unfold' || (STILL && h.mode === 'cube'))); }   /* 内容可见：在这面上（进面、在屋、收盒途中、静帧） */
  function layerOn() { let vf = 0; try { vf = +dialVF; } catch (e) {} const h = hostState(); return !h || (h.mode === 'room' && h.view === myIndex() && !(vf > .02)); }   /* 手势层只在真正在屋里、页面没被拨杆松动时开 */
  function page() {                                                  /* 页矩形（CSS px）：满屏面＝整个窗口 */
    let R = null; try { if (typeof pageRect === 'function') R = pageRect(); } catch (e) {}
    if (!R || !(R.w > 40) || !(R.h > 40)) R = { x: 0, y: 0, w: innerWidth, h: innerHeight };
    return R;
  }
  function paperH(env) {
    let h = env && +env.pagePh; if (!(h > 10)) { const pk = face.__pk || 1; h = face.paperCanvas.height / pk; }
    return h > 10 ? h : 1024;
  }
  function map(env) {                                                /* 设计空间 → 纸 px（锚点规则 12-15）：缩放与竖向居中同 v1.5 · 画幅宽＝整幅纸宽（x0＝0）· 宽屏横向拉开 λ */
    const pk = face.__pk || 1, pw = (face.paperCanvas.width / pk) || PW, php = paperH(env), R = page();
    const s = Math.min(pw / GRID.DW, php / GRID.DH), k = pw / Math.max(1, R.w), y0 = (php - GRID.DH * s) / 2;
    const wd = pw / s, lam = wd / GRID.DW;
    /* 宽屏时窗口相对更矮，小六面体的领地线在画面里更靠上：主卡底若进了遮罩的柔边，整幅画上移补足余量。
       手机竖屏上算出来是 0（本就余 9px），画面分毫不动；上移有上限，卷名不出画 */
    const my0 = Math.min(GRID.DH, ((dialTop() - R.y) * k - y0) / s - GRID.MASK.gap);
    const mainBottom = rimPt(GRID.MAIN, 1).y + cardH0(GRID.MAIN);   /* 先按原高算上移量 */
    const lift = clamp(mainBottom - (my0 - GRID.MASK.feather - GRID.CLEAR), 0, GRID.LIFTMAX);
    /* 上移到顶还不够（极矮的宽窗）：卡按可用高度等比收一点——锚点不动，卡不拉伸（等比） */
    const need = mainBottom - lift - (my0 - GRID.MASK.feather - GRID.CLEAR);
    /* 活几何随画幅刷新：横向拉开的倍数 · 画幅宽 · 挂位数 · 量高系数 · 主卡位的轮缘方向 */
    LV.lam = lam; LV.wd = wd; LV.N = nOf(lam); LV.kH = need <= 1 ? 1 : clamp(1 - need / cardH0(GRID.MAIN), .6, 1); LV.tg = tgOf(lam);
    return { s: s, k: k, x0: 0, y0: y0, lift: lift, pw: pw, php: php, R: R, wd: wd, lam: lam };
  }
  const X = (M, dx) => M.x0 + dx * M.s, Y = (M, dy) => M.y0 + (dy - M.lift) * M.s;
  function toDesign(M, cx, cy) { return { x: ((cx - M.R.x) * M.k - M.x0) / M.s, y: ((cy - M.R.y) * M.k - M.y0) / M.s + M.lift }; }   /* 手指（CSS px）→ 设计坐标 */
  function toCss(M, dx, dy) { return { x: M.R.x + X(M, dx) / M.k, y: M.R.y + Y(M, dy) / M.k }; }                            /* 设计坐标 → CSS px */
  function dialTop() {                                               /* 小六面体领地线（CSS px）：先问拨杆，问不到按同一公式算 */
    try { if (window.RushiDial && RushiDial.top) { const t = +RushiDial.top(); if (t > 0) return t; } } catch (e) {}
    const r = clamp(Math.min(innerWidth, innerHeight) * .062, 18, 34);
    return innerHeight - Math.max(2.2 * r, 36) - 1.8 * r;
  }
  function maskY(M) { return Math.min(GRID.DH, ((dialTop() - M.R.y) * M.k - M.y0) / M.s + M.lift - GRID.MASK.gap); }   /* 遮罩线（设计 y）：领地线上方 16 · 不过画面底 */

  /* ══ 动画 ═══════════════════════════════════════════════════ */
  function setPull(k, to) { S.pulledK = k; S.pullAnim = { from: S.pulled, to: to, t0: now() }; }
  function startSnap(vel) {
    const to = slotNear(S.rot[S.vol] + vel * GRID.SNAP.fling);
    S.snap = Math.abs(to - S.rot[S.vol]) > .01 ? { from: S.rot[S.vol], to: to, t0: now(), dur: GRID.SNAP.dur } : null;
  }
  function step(t) {
    if (S.snap) { const k = clamp((t - S.snap.t0) / S.snap.dur, 0, 1); S.rot[S.vol] = S.snap.from + (S.snap.to - S.snap.from) * (reduced() ? easeOutCubic(k) : easeOutBack(k)); if (k >= 1) { S.rot[S.vol] = S.snap.to; S.snap = null; } }
    if (S.pullAnim) { const k = clamp((t - S.pullAnim.t0) / GRID.PULL.dur, 0, 1); S.pulled = S.pullAnim.from + (S.pullAnim.to - S.pullAnim.from) * (reduced() ? easeOutCubic(k) : easeOutBack(k)); if (k >= 1) { S.pulled = S.pullAnim.to; if (S.pulled === 0) S.pulledK = -1; S.pullAnim = null; } }
    if (S.liftAnim) { const k = clamp((t - S.liftAnim.t0) / GRID.OPEN.dur, 0, 1); S.lift = S.liftAnim.from + (S.liftAnim.to - S.liftAnim.from) * easeOutCubic(k); if (k >= 1) { S.lift = S.liftAnim.to; S.liftAnim = null; } }
    if (S.volAnim) { const k = clamp((t - S.volAnim.t0) / GRID.VOL.dur, 0, 1); S.volX = S.volAnim.from + (S.volAnim.to - S.volAnim.from) * easeOutCubic(k); if (k >= 1) { if (S.volAnim.next != null) S.vol = S.volAnim.next; S.volX = 0; S.volAnim = null; } }
    /* 停稳即看过：轮停了、没有卡掉出、没有在拖，同一张卡在主卡位满 600ms */
    if (count(S.vol)) { const mk = mainK(); if (mk !== S.restMain) { S.restMain = mk; S.restT = 0; } }   /* 换了卡就重新计时 */
    const busy = S.dragging || S.snap || S.pullAnim || S.volAnim || S.pulled > 0 || S.opened || S.volX !== 0;
    if (busy || !count(S.vol) || !layerOn()) S.restT = 0;
    else if (!S.restT) S.restT = t;
    else if (t - S.restT > 600) markSeen(mainK());
    if (seenDirty && t - seenDirty > 3000) flushSeen();
  }

  /* ══ 卡面小图（预画 · 每帧只贴图）════════════════════════════ */
  const cache = new Map(); let cacheClock = 0, cachePx = 0, cacheFp = 0;
  function cacheClear() { cache.clear(); cachePx = 0; }
  function storeFp() {                                               /* 卡库的指纹（长度＋抽样字符）：变了才重画小图 */
    let s = ''; try { s = localStorage.getItem(window.RSCard.KEY) || ''; } catch (e) { return Math.random(); }
    let h = s.length; for (let i = 0; i < s.length; i += 97) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  }
  const NO_START = '，。、；：！？）》」』”’…·', NO_END = '（《「『“‘';   /* 避头尾：句读不落行首 · 开引号开括号不吊行尾 */
  function wrap(x, s, maxW) {                                        /* 一个字一个字量：超宽就换行 */
    const out = []; let line = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (line && NO_START.indexOf(ch) < 0 && x.measureText(line + ch).width > maxW) {   /* 该换了（句读跟着上一行，宁可略宽） */
        let tail = '';
        if (NO_END.indexOf(line[line.length - 1]) >= 0) { tail = line[line.length - 1]; line = line.slice(0, -1); }
        if (line) out.push(line);
        line = tail + ch;
      } else line += ch;
    }
    if (line) out.push(line); return out;
  }
  function paintCard(x, c) {                                         /* 画一张卡面：竖卡在 170×255 里排·横卡在 255×170 里排（按这张卡自己的形） */
    const P = window.RSPAL, CD = window.RSCard, fade = fadeOf(c), land = isLand(c), w0 = land ? 255 : 170, h0 = land ? 170 : 255;
    const paper = fade > .01 ? P.mix('paperHi', 'tuhuang', fade * .38) : P.hex('paperHi');   /* 纸色随天数变黄 */
    const ink = fade > .01 ? P.mix('ink1', 'ink3', fade * .75) : P.hex('ink1');               /* 字迹随之变淡 */
    x.save();
    x.shadowColor = P.rgba('xuan', .22); x.shadowBlur = 18; x.shadowOffsetY = 9;             /* 阴影画进小图：每帧不再实时模糊 */
    x.fillStyle = paper; x.fillRect(0, 0, w0, h0);
    x.shadowColor = 'transparent';
    x.strokeStyle = P.rgba('ink3', .16); x.lineWidth = 1; x.strokeRect(.5, .5, w0 - 1, h0 - 1);
    if (!c.blank) {
      x.beginPath(); x.rect(0, 0, w0, h0); x.clip();
      x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = ink;
      x.font = '11px "Songti SC","STSong","SimSun",serif';
      x.fillText('致 ' + who(c.to), 13, land ? 14 : 15);
      x.strokeStyle = P.rgba('ink2', .2); x.beginPath(); x.moveTo(46, land ? 10 : 12); x.lineTo(46, land ? 160 : 243); x.stroke();   /* 分栏线 */
      wrap(x, String(c.msg || ''), land ? 198 : 108).slice(0, land ? 3 : 5).forEach((line, j) => x.fillText(line, 13, (land ? 42 : 44) + j * 21));   /* 横卡三行·竖卡五行 */
      x.font = '10px "Songti SC","STSong","SimSun",serif';
      x.fillText('—— ' + who(c.from), land ? 192 : 52, land ? 124 : 214);   /* 横卡的署名在右下：下一张卡压在主卡左下，右边是露出来的 */
      let sealed = !!c.signed; try { sealed = sealed || !!(CD && CD.hasSeal(c)); } catch (e) {}
      if (sealed) { x.fillStyle = P.rgba('zhuSeal', .82 * (1 - fade * .5)); x.beginPath(); x.arc(land ? 176 : 33, land ? 131 : 226, 6, 0, Math.PI * 2); x.fill(); }   /* 朱印 */
      let code = ''; try { const s = CD.code(c); code = s.slice(0, 1) + ' ' + s.slice(1, 5) + ' ' + s.slice(5, 9) + ' · ' + s.slice(9, 15).split('').join(' '); } catch (e) {}
      x.fillStyle = P.rgba('ink2', .5 * (1 - fade * .5)); x.font = '6.5px Consolas,monospace';
      x.fillText(code, 13, land ? 148 : 236);                                     /* 串码：名字 · 面单 */
    }
    x.restore();
  }
  function bitmap(c, big) {                                          /* 取（或画）一张卡的小图：大卡清一档；总量有预算 */
    const tier = big ? GRID.CACHE.tierBig : GRID.CACHE.tierSmall;
    const land = isLand(c), w0 = land ? 255 : 170, h0 = land ? 170 : 255;
    const key = (c.blank ? 'blank' : 'c' + c.id + ':' + (c.status || '')) + '|' + tier + '|' + (land ? 'L' : 'P');   /* 小图按形分开存 */
    let e = cache.get(key);
    if (!e) {
      const p = GRID.CACHE.pad, cv = document.createElement('canvas');
      cv.width = Math.round(w0 * tier + p * 2); cv.height = Math.round(h0 * tier + p * 2);
      const x = cv.getContext('2d'); x.scale(tier, tier); x.translate(p / tier, p / tier);
      paintCard(x, c);
      e = { cv: cv, tier: tier, w0: w0, h0: h0, px: cv.width * cv.height, at: ++cacheClock };
      cachePx += e.px; cache.set(key, e);
      while (cachePx > GRID.CACHE.px && cache.size > 2) {            /* 超预算：淘汰最久没用的 */
        let old = null; cache.forEach((v2, k2) => { if (!old || v2.at < old[1].at) old = [k2, v2]; });
        cache.delete(old[0]); cachePx -= old[1].px;
      }
    }
    e.at = ++cacheClock; return e;
  }
  function blit(g2, M, q, e) {                                       /* 把小图贴到四边形上：以上边为基准的仿射（与小样同一种贴法） */
    const Wi = e.w0 * e.tier, Hi = e.h0 * e.tier, p = GRID.CACHE.pad;
    const ex = q.TR.x - q.TL.x, ey = q.TR.y - q.TL.y, fx = q.BL.x - q.TL.x, fy = q.BL.y - q.TL.y;
    const a = ex * M.s / Wi, b = ey * M.s / Wi, c = fx * M.s / Hi, d = fy * M.s / Hi;
    g2.save();
    g2.transform(a, b, c, d, X(M, q.TL.x) - p * a - p * c, Y(M, q.TL.y) - p * b - p * d);
    g2.drawImage(e.cv, 0, 0);
    g2.restore();
  }

  /* ══ 画面 ═══════════════════════════════════════════════════ */
  function silhouette(g2, M, q, P) {                              /* 纸影：密轮上离主卡远的卡只画一张纸（不贴小图） */
    g2.fillStyle = P.hex('paperHi');
    g2.beginPath(); g2.moveTo(X(M, q.TL.x), Y(M, q.TL.y)); g2.lineTo(X(M, q.TR.x), Y(M, q.TR.y)); g2.lineTo(X(M, q.BR.x), Y(M, q.BR.y)); g2.lineTo(X(M, q.BL.x), Y(M, q.BL.y)); g2.closePath(); g2.fill();
  }
  function drawVol(g2, M, v, off, my) {                              /* 一个卷：辐条 · 轮缘 · 卡（上面的先画，下面的压在上面）· 卷名与小点 */
    const P = window.RSPAL, list = S.lists[v], N = list.length, col = VOLS[v].color;
    g2.save(); g2.translate(off * M.s, 0);
    g2.lineWidth = 1;
    g2.strokeStyle = P.rgba('ink3', .10);
    for (let a = 30; a >= -90; a -= 12) { const e = rimPt(a, 1.04); g2.beginPath(); g2.moveTo(X(M, GRID.HUB.x * M.lam), Y(M, GRID.HUB.y - GRID.LIFT)); g2.lineTo(X(M, rimX(e)), Y(M, e.y)); g2.stroke(); }
    g2.strokeStyle = P.rgba('ink3', .16);
    [1, .9].forEach(kk => { g2.beginPath(); for (let i = 0; i <= 60; i++) { const p = rimPt(40 - i * 2.2, kk); if (i) g2.lineTo(X(M, rimX(p)), Y(M, p.y)); else g2.moveTo(X(M, rimX(p)), Y(M, p.y)); } g2.stroke(); });
    const st = stepOf(v), dense = N > Math.round(GRID.DENSE.k * LV.N), mk = mainOf(v), skip = dense ? Math.max(1, Math.round(GRID.DENSE.step / st)) : 1;   /* 卡很密（卡数超过挂位的 1.55 倍）：只有主卡前后几张画细，其余只画纸影；纸影也按约 8° 一张抽稀——每帧的成本不随卡数涨 */
    const vis = [];                                                   /* 先按角度挑出可见弧上的卡（这一步只做加法），再排序、再算四角 */
    for (let k = 0; k < N; k++) {
      const a = angleIn(v, k), na = normA(a);
      if (na > 60 || na < -130) continue;
      if (dense && ringDist(k, mk, N, v) > GRID.DENSE.near && k % skip !== 0) continue;   /* 纸影抽稀：轮不到的连算都不算 */
      vis.push({ k: k, a: a, na: na });
    }
    vis.sort((p, q) => q.na - p.na);                                   /* 按一圈以内的角度排：上面的先画，下面的压在上面（绕一圈回来的卡也守规矩） */
    const ord = vis.map(function (o) { return o.k; });
    const pk = v === S.vol && S.pulledK >= 0 && S.pulled > .01 ? ord.indexOf(S.pulledK) : -1;
    if (pk >= 0) { const it = vis.splice(pk, 1)[0]; vis.push(it); ord.splice(pk, 1); ord.push(it.k); }   /* 掉出的那张最后画（在最上面） */
    if (v === S.vol) S.drawOrder = ord.slice();
    for (let i = 0; i < vis.length; i++) {
      const k = vis[i].k, a = vis[i].a;
      const sh = shapeOf(list[k]);                                             /* 这张卡自己的形（横竖） */
      const o = (k === S.pulledK && v === S.vol && S.pulled > .01) ? pullOffset(a, sh) : { x: 0, y: 0 };
      const q = quad(a, o.x, o.y, sh), b = box(q);
      if (b.y1 <= 0 || b.y0 >= my || b.x1 <= 0 || b.x0 >= M.wd) continue;   /* 画幅外的、整张沉在台面下的：不画 */
      if (dense && ringDist(k, mk, N, v) > GRID.DENSE.near) { silhouette(g2, M, q, P); continue; }
      blit(g2, M, q, bitmap(list[k], cardH0(normA(a)) >= GRID.CACHE.bigAt * GRID.DH));   /* 清一档按原高判（量高后的卡屏上不见得小） */
    }
    /* 卷名与位置小点：只有这两样文字，不加任何按钮 */
    const deep = P.mix(col, 'xuan', .3);
    g2.textAlign = 'center'; g2.textBaseline = 'top';
    g2.fillStyle = P.rgba(deep, .9); g2.font = Math.round(15 * M.s) + 'px "Songti SC","STSong","SimSun",serif';
    g2.fillText(VOLS[v].label, X(M, GRID.TITLE.x), Y(M, GRID.TITLE.y));
    g2.fillStyle = P.rgba(col, .35); g2.fillRect(X(M, GRID.TITLE.x) - 13 * M.s, Y(M, GRID.TITLE.y + 20), 26 * M.s, Math.max(1, M.s));
    const av = []; for (let i = 0; i < VOLS.length; i++) if (avail(i)) av.push(i);   /* 小点只给到得了的卷：空壳卷不占位 */
    for (let j = 0; j < av.length; j++) {
      const x = X(M, GRID.TITLE.x + (j - (av.length - 1) / 2) * GRID.TITLE.dotGap), y = Y(M, GRID.TITLE.dotsY), r = GRID.TITLE.dotR * M.s;
      g2.beginPath(); g2.arc(x, y, r, 0, Math.PI * 2);
      g2.fillStyle = av[j] === v ? P.rgba(deep, .85) : P.rgba('ink3', .35); g2.fill();
    }
    g2.restore();
  }
  function render(g2, env) {
    const P = window.RSPAL, t = (env && env.t) || now();
    const pk = face.__pk || 1, cw = face.paperCanvas.width / pk, ch = face.paperCanvas.height / pk;
    g2.save();
    g2.fillStyle = P.hex('paper'); g2.fillRect(0, 0, cw, ch);
    if (!contentOn()) { g2.restore(); hideLayer(); return; }          /* 盒态与别的面：素面（盒态不贴面内容） */
    step(t);
    const M = map(env), php = M.php;
    if (Math.abs(face.paper.h - php) > 1) face.paper.h = php;          /* 面的契约：画布改高了，纸高跟着改 */
    g2.beginPath(); g2.rect(M.x0, M.y0 - M.lift * M.s, M.wd * M.s, GRID.DH * M.s); g2.clip();   /* 画面只取画幅范围（＝整幅纸：锚点规则 12-15，不再有画面外）（整幅上移时范围跟着上移） */
    const my = maskY(M), soft = my - GRID.MASK.feather;
    const pv = sideVol(-1), nv = sideVol(1), near = (S.volX > 0 && pv >= 0) ? [pv, S.volX - M.wd] : ((S.volX < 0 && nv >= 0) ? [nv, S.volX + M.wd] : null);   /* 旁边那个卷：并排的轮各占一个画幅；空壳卷到不了，也不会被画出来 */
    drawVol(g2, M, S.vol, S.volX, my);
    if (near) drawVol(g2, M, near[0], near[1], my);
    if (my < GRID.DH) {                                                /* 遮罩：卡滑到这里沉到台面下面（Casey 选 A） */
      const gr = g2.createLinearGradient(0, Y(M, soft), 0, Y(M, my));
      gr.addColorStop(0, P.rgba('paper', 0)); gr.addColorStop(1, P.rgba('paper', 1));
      g2.fillStyle = gr; g2.fillRect(M.x0, Y(M, soft), M.wd * M.s, Math.max(0, (my - soft) * M.s));
      g2.fillStyle = P.hex('paper'); g2.fillRect(M.x0, Y(M, my), M.wd * M.s, Math.max(0, (GRID.DH - my) * M.s));
    }
    const k0 = 1 - Math.min(1, Math.abs(S.volX) / M.wd);               /* 整面底色随卷走：极淡，只是一种天气（铺满整幅） */
    g2.fillStyle = P.rgba(VOLS[S.vol].color, .05 * k0); g2.fillRect(M.x0, M.y0, M.wd * M.s, GRID.DH * M.s);
    if (near) { g2.save(); g2.beginPath(); g2.rect(Math.max(M.x0, X(M, Math.max(0, Math.min(M.wd, near[1])))), M.y0, M.wd * M.s, GRID.DH * M.s); g2.clip(); g2.fillStyle = P.rgba(VOLS[near[0]].color, .05 * (1 - k0)); g2.fillRect(M.x0, M.y0, M.wd * M.s, GRID.DH * M.s); g2.restore(); }
    g2.restore();
    syncLayer(M, my);
  }
  function gridBad() {                                               /* 格子表的不变量（探针读）：主卡完整在画内 · 不进遮罩柔边 · 掉出与打开的卡不碰小六面体 · 手势层不进领地 */
    const M = map(null), my = maskY(M), bad = [];
    if (!count(S.vol)) return bad;
    const top = (dialTop() - M.R.y) * M.k, tl = X(M, 0), tr = X(M, M.wd), tt = Y(M, 0), tb = Y(M, GRID.DH);
    const chk = (nm, q) => { const b = box(q); if (X(M, b.x0) < tl - .5 || X(M, b.x1) > tr + .5 || Y(M, b.y0) < tt - .5 || Y(M, b.y1) > tb + .5) bad.push(nm + ':出画'); return b; };
    const mq = () => quad(angleOf(mainK()), 0, 0, shapeOf(S.lists[S.vol][mainK()]));   /* 主卡带着自己的形（横竖都查） */
    /* 锚点规则（12-15 Casey）：卡消失的那个下角＝弧交左缘处，与手机同位（80% 高）且在雾线以上；入口＝弧交上边处（89% 宽）；画幅铺满整幅纸 */
    const thE = -Math.acos(-GRID.HUB.x / GRID.R) * 180 / Math.PI, th0 = Math.asin((GRID.HUB.y - GRID.LIFT) / GRID.RY) * 180 / Math.PI, aE = rimPt(thE, 1), a0 = rimPt(th0, 1);
    if (Math.abs(rimX(aE)) > .5 || Math.abs(aE.y - GRID.DH * .801) > 1) bad.push('锚点:不在左下角');
    if (Math.abs(a0.y) > .5 || Math.abs(rimX(a0) / M.wd - .887) > .01) bad.push('入口:不在右上');
    if (Math.abs(M.lam - M.wd / GRID.DW) > 1e-9 || Math.abs(M.wd * M.s - M.pw) > .5) bad.push('画幅:没铺满');
    if (Y(M, aE.y) > Y(M, my - GRID.MASK.feather - 8)) bad.push('锚点:沉进雾线');
    chk('主卡', mq());
    if (Y(M, box(mq()).y1) > Y(M, my - GRID.MASK.feather) + .5) bad.push('主卡:进遮罩柔边');
    if (my < GRID.DH && Y(M, my) > top - GRID.MASK.gap * M.s + .5) bad.push('遮罩:离领地线不足16');
    if (S.pulledK >= 0 && S.pulled > .01) { chk('掉出的卡', pulledQuad()); const pb = box(pulledQuad()); if (pb.y1 > my) bad.push('掉出的卡:进遮罩'); if (pb.y0 < GRID.TITLE.dotsY + 8) bad.push('掉出的卡:压卷名'); }
    if (layer && layer.style.display !== 'none') { const b = layer.getBoundingClientRect(); if (b.bottom > Y(M, my) / M.k + M.R.y + 1.6) bad.push('手势层:进领地'); }   /* 间隙按设计单位算（画面缩小时同比缩小）：层的底边不得越过遮罩线 */
    return bad;
  }

  /* ══ 手势层（同灯语墙 #lampTouch：自己吃指针 · 拦住宿主的触摸监听）══ */
  let layer = null, layerCss = '';
  function hideLayer() { if (layer && layer.style.display !== 'none') { layer.style.display = 'none'; resetGesture(); } }
  function ensureLayer() {
    if (layer) return;
    const el = document.createElement('div'); el.id = 'rackTouch';
    el.style.cssText = 'position:fixed;left:0;top:0;width:10px;height:10px;z-index:6;touch-action:none;display:none;-webkit-user-select:none;user-select:none;cursor:grab';
    el.addEventListener('pointerdown', e => { if (S.activeId !== null) { if (e.isPrimary !== false && e.pointerId !== S.activeId) gCancel({ pointerId: S.activeId }, 'orphan'); else return; }   /* 上一指的收尾事件丢了（编号被占着）：新的主指针按下＝把旧的作废重来；同一根或第二根手指一律不理 */ e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (err) {} gDown(e); }, { passive: false });
    el.addEventListener('pointermove', e => { if (!S.dragging || e.pointerId !== S.activeId) return; e.preventDefault(); e.stopPropagation(); gMove(e); }, { passive: false });
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(ty => el.addEventListener(ty, e => { e.preventDefault(); e.stopPropagation(); }, { passive: false }));
    el.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); if (S.opened || !count(S.vol)) return; if (S.pulledK >= 0) setPull(S.pulledK, 0); S.volAnim = null; S.volX = 0; S.rot[S.vol] = rubber(S.rot[S.vol] - e.deltaY * .04); startSnap(0); }, { passive: false });
    /* 手指拉出层的范围再松手：capture 在部分环境不可靠，window 兜底收 pointerup／pointercancel */
    window.addEventListener('pointerup', e => { if (S.dragging && e.pointerId === S.activeId) gUp(e); }, true);
    window.addEventListener('pointercancel', e => { if (S.dragging && e.pointerId === S.activeId) gCancel(e); }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden && S.dragging) gCancel({ pointerId: S.activeId }, 'hidden'); });   /* 切到后台：同上。（不监听 lostpointercapture：鼠标的指针编号每次相同，上一个手势的收尾事件会晚到落进下一个手势，把好好的轻点打断——探针里复现过两次） */
    window.addEventListener('blur', () => { if (S.dragging) gCancel({ pointerId: S.activeId }, 'blur'); });
    document.body.appendChild(el); layer = el;
  }
  function syncLayer(M, my) {                                        /* 每帧对位：层只盖画面里遮罩线以上的部分——领地那一段根本不在层里，抢不到小六面体 */
    ensureLayer();
    if (!layerOn()) { hideLayer(); return; }
    const h = Math.max(0, Math.min(GRID.DH, my)) * M.s / M.k - 1, css = [M.R.x + M.x0 / M.k, M.R.y + (M.y0 - M.lift * M.s) / M.k, M.wd * M.s / M.k, h].map(v => Math.round(v * 10) / 10).join(',');
    if (css !== layerCss) { layerCss = css; const p = css.split(','); layer.style.left = p[0] + 'px'; layer.style.top = p[1] + 'px'; layer.style.width = p[2] + 'px'; layer.style.height = p[3] + 'px'; }
    if (layer.style.display !== 'block') layer.style.display = 'block';
  }
  function cancelHold() { if (S.holdTimer) { clearTimeout(S.holdTimer); S.holdTimer = 0; } }
  function resetGesture() {
    cancelHold(); clearTimeout(S.goTimer); S.goTimer = 0;
    S.activeId = null; S.dragging = false; S.holdPress = false; S.openedByHold = false; S.axis = null; S.moved = 0; S.net = 0; S.vel = 0; S.vx = 0;
  }
  function resetAll() {                                              /* 回盒／离面：一切归位 */
    resetGesture(); S.opened = false; S.openedCard = null; S.lift = 0; S.pulled = 0; S.pulledK = -1;
    S.snap = null; S.pullAnim = null; S.liftAnim = null; S.volAnim = null; S.volX = 0; S.restT = 0;
  }
  function haptic() { try { if (window.RSSPRING && RSSPRING.haptic) RSSPRING.haptic('seal'); else if (navigator.vibrate) navigator.vibrate(12); } catch (e) {} }   /* 与小六面体摁住同一种震动（seal）：学一次处处会。震动默认开（Casey 12-14 定）·?haptic=0 关；设备不支持（iOS Safari）就不震 */
  /* 主卡位处的轮缘方向＝LV.tg（随 λ 变·map() 刷新）：拖动量往它投影＝转轮（上下为主，沿轮缘） */

  function gDown(e) {
    if (S.opened) { S.activeId = e.pointerId; S.dragging = true; S.moved = 0; S.downT = now(); S.down0 = toDesign(map(null), e.clientX, e.clientY); return; }   /* 已打开：等松手时的轻点去放回（不转轮） */
    S.activeId = e.pointerId; S.dragging = true; S.moved = 0; S.net = 0; S.vel = 0; S.vx = 0; S.downT = now(); S.axis = null;
    const p = toDesign(map(null), e.clientX, e.clientY); S.last = p; p.t = S.downT; S.down0 = p;
    if (S.volX !== 0) { S.axis = 'x'; S.anchor = { x: p.x - S.volX, y: p.y }; }   /* 卷正滑到一半被抓住：接着横移算，不另起一个手势（否则横移量没人送回，轮子卡在半路） */
    S.volAnim = null;
    if (S.axis === null && S.pulledK >= 0 && S.pulled > .5 && count(S.vol) && inQuad(pulledQuad(), p.x, p.y)) {   /* 摁在掉出的卡上：等 350ms（摁住＝承诺） */
      S.holdPress = true; S.holdTimer = setTimeout(openCard, GRID.HOLD);
    } else if (S.axis === null && S.pulledK >= 0) setPull(S.pulledK, 0);   /* 摁在别处：先把掉出的卡送回去 */
  }
  function gMove(e) {
    if (!S.dragging || e.pointerId !== S.activeId || S.opened) return;
    const M = map(null), p = toDesign(M, e.clientX, e.clientY), dx = p.x - S.last.x, dy = p.y - S.last.y, t = now(), dt = Math.max(8, t - (S.last.t || t - 16));
    S.moved += Math.hypot(dx, dy);
    S.net = Math.hypot(p.x - S.down0.x, p.y - S.down0.y);            /* 净位移：真手指按着不动也会有细微抖动，走过的总路程会骗人，净位移不会 */
    if (S.holdTimer && S.net > GRID.SLOP) { cancelHold(); S.holdPress = false; if (S.pulledK >= 0) setPull(S.pulledK, 0); }   /* 手指真挪了窝＝不是摁住 */
    if (S.net > GRID.SLOP) {
      if (!S.axis) {                                                 /* 先定轴：按净位移的方向定 */
        S.axis = Math.abs(p.x - S.down0.x) > Math.abs(p.y - S.down0.y) ? 'x' : 'y'; S.anchor = p;
      }
      if (S.axis === 'y' && count(S.vol)) {                          /* 上下：转轮 */
        const dAng = -(dx * LV.tg.x + dy * LV.tg.y) / LV.tg.n * 180 / Math.PI;
        S.rot[S.vol] = rubber(S.rot[S.vol] + dAng); S.snap = null; S.restT = 0;
        S.vel = S.vel * .6 + (dAng / (dt / 1000)) * .4;
      } else if (S.axis === 'x') {                                   /* 左右：换卷（五个卷是五个并排的轮） */
        const o = p.x - S.anchor.x, lo = sideVol(1) >= 0 ? -M.wd : 0, hi = sideVol(-1) >= 0 ? M.wd : 0;   /* 往左＝下一卷·往右＝上一卷；只有真到头才有阻尼 */
        S.volX = o < lo ? lo + (o - lo) * GRID.VOL.edge : (o > hi ? hi + (o - hi) * GRID.VOL.edge : o);
        S.vx = S.vx * .6 + (dx / (dt / 1000)) * .4;
      }
    }
    p.t = t; S.last = p;
  }
  function stillHold() { if (S.last && now() - (S.last.t || 0) > 80) { S.vel = 0; S.vx = 0; } }   /* 松手前手指已经停住（超过 80ms 没动）：惯性归零——快拨一下、停半秒再松，轮子不该还飞出去 */
  function gUp(e) {
    if (e.pointerId !== S.activeId) return; S.activeId = null; S.dragging = false; cancelHold(); stillHold();
    const onCard = S.holdPress; S.holdPress = false;
    if (S.openedByHold) { S.openedByHold = false; return; }          /* 摁住打开的：松手既不作数也不关 */
    if (!S.axis) { if (now() - S.downT < GRID.TAP || onCard) tap(S.down0); return; }   /* 没定轴＝手指没挪窝：350ms 内松手是轻点；摁在掉出的卡上久一点再松也是轻点（回位） */
    if (S.axis === 'y') startSnap(S.vel); else if (S.axis === 'x') endVol();
  }
  function gCancel(e, why) {                                      /* 系统打断（来电、边缘手势、窗口失焦…）：不算轻点，只把动作收好 */
    if (e.pointerId !== S.activeId) return; S.activeId = null; S.dragging = false; cancelHold(); S.holdPress = false; S.cancels++; S.lastCancel = why || 'pointercancel'; stillHold();
    if (S.openedByHold) { S.openedByHold = false; return; }
    if (S.axis === 'y') startSnap(S.vel); else if (S.axis === 'x') endVol();
  }
  function endVol() {
    const wd = map(null).wd;                                         /* 换卷的幅面＝画幅宽（并排的几个轮各占一屏） */
    const go = (Math.abs(S.volX) > GRID.VOL.swipe * wd || Math.abs(S.vx) > 500) && S.volX !== 0;
    const dir = S.volX < 0 ? 1 : -1, tv = go ? sideVol(dir) : -1, can = tv >= 0;   /* 去那边最近的一个到得了的卷 */
    S.volAnim = { from: S.volX, to: can ? -dir * wd : 0, t0: now(), next: can ? tv : null };
    if (can) { if (S.pulledK >= 0) setPull(S.pulledK, 0); S.opened = false; S.openedCard = null; clearTimeout(S.goTimer); S.goTimer = 0; S.liftAnim = { from: S.lift, to: 0, t0: now() }; S.snap = null; }
  }
  function tap(p) {
    if (S.opened) { closeCard(); return; }                           /* 已打开：轻点哪里都是放回 */
    if (!count(S.vol)) return;
    const k = mainK(), a = angleOf(k), sh = shapeOf(S.lists[S.vol][k]), o = pullOffset(a, sh), q = quad(a, o.x, o.y, sh);
    if (!inQuad(q, p.x, p.y)) return;                                /* 只认主卡位那张 */
    const st = stepOf(S.vol); let slot = rotMin() + k * st;          /* 轮还在滑、或停在两个槽之间：平滑补转到这张卡正好在主卡位 */
    if (looped(S.vol)) slot += 360 * Math.round((S.rot[S.vol] - slot) / 360);
    S.snap = Math.abs(slot - S.rot[S.vol]) > .01 ? { from: S.rot[S.vol], to: slot, t0: now(), dur: GRID.SNAP.settle } : null;
    setPull(k, (S.pulledK === k && S.pulled > .5) ? 0 : 1);          /* 轻点＝掉出 · 再点＝回位 */
  }
  function openCard() {                                              /* 摁住到了时间＝承诺：轻震一下 · 卡略上抬 · 片刻后转面 */
    S.holdTimer = 0; S.opened = true; S.openedByHold = S.dragging; S.openedCard = S.lists[S.vol][S.pulledK] || null; S.opens++;   /* opens：只增的计数（打开是一闪而过的状态·探针看计数） */
    haptic(); S.liftAnim = { from: S.lift, to: 1, t0: now() };
    clearTimeout(S.goTimer); S.goTimer = setTimeout(goDest, GRID.OPEN.go);
  }
  function goDest() {                                                /* 只到门口：发 rack.open（带卡的编号）· 走宿主的 goRoom 转面；拨杆关着或不在屋里就去不成，门留着 */
    S.goTimer = 0; const c = S.openedCard; if (!c || !S.opened) return;
    const dest = VOLS[S.vol].dest; let went = false;
    try { went = !!(window.goRoom && window.goRoom(dest)); } catch (e) {}
    bus.emit({ type: 'rack.open', from: id, to: 'face#' + dest, payload: { cardId: c.blank ? null : c.id, blank: !!c.blank, vol: VOLS[S.vol].key, dest: dest, went: went } });
  }
  function closeCard() { S.opened = false; S.openedCard = null; clearTimeout(S.goTimer); S.goTimer = 0; S.liftAnim = { from: S.lift, to: 0, t0: now() }; if (S.pulledK >= 0) setPull(S.pulledK, 0); }

  /* ══ 模块接口 ═══════════════════════════════════════════════ */
  const paper = document.createElement('canvas'); paper.width = PW; paper.height = 1024;
  const g = paper.getContext('2d');
  const bus = { emit() {}, on() {} };
  const face = {
    id: id, name: name,
    paper: { w: PW, h: 1024, base: '#ECEAE2' },
    paperCanvas: paper, __g: g,
    fullBleed: true,                                                 /* 满屏面（同灯语壁）：纸铺满整个窗口——转轮的画面是按整屏定的 */
    __i: -1, __state: 'sleep', __drawn: false,
    init(host, busRef) {
      bus.emit = m => busRef.emit(m);
      bus.on = (t, fn) => busRef.on(t, fn);
      load(); try { foldCards(); } catch (e) {}
      busRef.emit({ type: 'face.ready', from: id, to: 'box' });
      const fresh = () => { if (layerOn()) reload(); };              /* 有新东西到：在架上时重读一遍（LS 是真相源，读得起） */
      ['mail.received', 'mail.sent', 'card.changed'].forEach(ty => { try { busRef.on(ty, fresh); } catch (e) {} });   /* 12-23 信箱迁移第 2 步: 旧口令 lamp.letter 退役; 回信入库由信箱发 mail.received */
      addEventListener('pagehide', flushSeen);
    },
    wake() {                                                         /* 醒：自验在前台才重读、清小图 */
      this.__state = 'awake'; try { foldCards(); } catch (e) {}
      for (let v = 0; v < VOLS.length; v++) if (!S.rotInit[v]) { S.rot[v] = rotMin(); S.rotInit[v] = true; }   /* 第一次进面：最新的一张在主卡位 */
      if (awakeHere()) reload();                                       /* 卡库变了才重画小图（见 reload 末尾）：进面首帧不再白画一遍 */
    },
    sleep() { this.__state = 'sleep'; resetAll(); hideLayer(); flushSeen(); },
    draw(g2, env) { render(g2, env); },
    input(evt) { if (evt && evt.type === 'retract') resetAll(); },   /* 拨杆切面时宿主先知会：一切归位 */
    snapshot() { return null; },
    send(to, msg) { bus.emit({ type: 'face.msg', from: id, to: to, payload: msg }); },
    on(type, fn) { bus.on(type, fn); }
  };
  /* 调试与探针钩子（不改行为） */
  const D = {
    fold: () => { try { return foldCards(); } catch (e) { return -1; } },   /* 旧探针在用：物候架读卡 */
    has: cardId => docs.filter(d => d.cardId === cardId).length,
    docs: () => docs.length,
    state: () => ({ vol: S.vol, label: VOLS[S.vol].key, n: S.lists.map(l => l.length), rot: +S.rot[S.vol].toFixed(2), pulled: +S.pulled.toFixed(3), pulledK: S.pulledK,
                    opened: S.opened, opens: S.opens, activeId: S.activeId, dragging: S.dragging, cancels: S.cancels, lastCancel: S.lastCancel, volX: +S.volX.toFixed(1), snap: !!S.snap, main: mainK(), mainShape: count(S.vol) ? shapeOf(S.lists[S.vol][mainK()]) : null, loop: looped(S.vol), pulledId: (S.pulledK >= 0 && S.lists[S.vol][S.pulledK]) ? (S.lists[S.vol][S.pulledK].blank ? 'blank' : S.lists[S.vol][S.pulledK].id) : null, cardId: (count(S.vol) && S.lists[S.vol][mainK()] && !S.lists[S.vol][mainK()].blank) ? S.lists[S.vol][mainK()].id : null, unread: S.lists[0].filter(c => !seen[c.id]).length,
                    front: layerOn(), dialTop: +dialTop().toFixed(1), mask: +maskY(map(null)).toFixed(1), map: (() => { const M = map(null), tE = -Math.acos(-GRID.HUB.x / GRID.R) * 180 / Math.PI, t0 = Math.asin((GRID.HUB.y - GRID.LIFT) / GRID.RY) * 180 / Math.PI; return { s: +M.s.toFixed(3), x0: +M.x0.toFixed(1), y0: +M.y0.toFixed(1), lift: +M.lift.toFixed(1), php: M.php, wd: +M.wd.toFixed(1), lam: +M.lam.toFixed(3), N: LV.N, kH: +LV.kH.toFixed(3), anchor: [+rimX(rimPt(tE, 1)).toFixed(1), +rimPt(tE, 1).y.toFixed(1)], entry: [+rimX(rimPt(t0, 1)).toFixed(1), +rimPt(t0, 1).y.toFixed(1)] }; })() }),
    vol: v => { endVolReset(v); },
    setRot: r => { S.rot[S.vol] = r; S.snap = null; S.restT = 0; S.restMain = -1; },
    rot: () => S.rot[S.vol],
    mainK: mainK, angleOf: k => angleOf(k), step: () => stepOf(S.vol),
    quad: k => { map(null); const q = quad(angleOf(k), 0, 0, shapeOf(S.lists[S.vol][k])); return { TL: q.TL, TR: q.TR, BR: q.BR, BL: q.BL }; },
    cardSize: k => { map(null); return cardSize(angleOf(k), shapeOf(S.lists[S.vol][k])); },               /* 这张卡此刻的高与宽（设计 px） */
    shape: k => shapeOf(S.lists[S.vol][k]),
    order: () => S.drawOrder.slice(),
    tapMain: () => { const M = map(null), q = quad(angleOf(mainK()), 0, 0, shapeOf(S.lists[S.vol][mainK()])); return toCss(M, (q.TL.x + q.BR.x) / 2, (q.TL.y + q.BR.y) / 2); },        /* 主卡中心（CSS px）：探针从这里发轻点 */
    pullCenter: () => { const M = map(null), q = pulledQuad(); return toCss(M, (q.TL.x + q.BR.x) / 2, (q.TL.y + q.BR.y) / 2); },
    cardCss: k => { const M = map(null), q = quad(angleOf(k), 0, 0, shapeOf(S.lists[S.vol][k])), b = box(q); return toCss(M, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); },
    fade: c => fadeOf(c), gridBad: gridBad,
    cache: () => ({ n: cache.size, px: cachePx }),                 /* 卡面小图：张数与总像素（查内存预算用） */
    cacheClear: () => { cacheClear(); cacheFp = 0; },               /* 探针量「冷首帧」用 */
    layer: () => { if (!layer) return null; const b = layer.getBoundingClientRect(); return { display: layer.style.display, x: b.left, y: b.top, w: b.width, h: b.height, bottom: b.bottom }; }
  };
  function endVolReset(v) { resetAll(); v = clamp(v | 0, 0, VOLS.length - 1); if (avail(v)) S.vol = v; }   /* 探针用：直接切到某个卷 */
  window.__rackDebug = D; face.__rackDebug = D;
  window.FaceRack = face;
  return face;
})();
