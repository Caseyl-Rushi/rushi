/* ────────────────────────────────────────────────────────────────────────────
   card-schema.js — 统一卡片格式 v1 · 2026-11-30 · 卡011 第 2 步
   说明书: docs/设计决策/统一卡片格式-说明书-2026-11-30.md(格总表 · 机器规则 · 折入)
   这一层只管「格的存法」: 不碰 box 全局 · 不碰 DOM · 不碰画面; 存储走注入适配器(node 可测)。
   适配器契约: { get(key) → Promise<string|null>, set(key, str) } —— 浏览器里就是 window.RSData(LS+IDB 双写)。
   导出: window.RSCard / globalThis.RSCard
   ──────────────────────────────────────────────────────────────────────────── */
(function (root) {
  const KEY = 'rushi.card.v1';          /* 一键一册: {v, seq, cards[]} */
  const FLAG = 'rushi.card.folded';     /* 折入记录(只作记录·不作门) */
  const V = 1;                          /* 格式版本: 读旧写新 */
  const LEG_LAMP = 'rushi.lamp.mail.v1', LEG_RACK = 'rushi.rack.v1';   /* 旧键: 不删不改·只读来折 */
  const STATUS = ['writing', 'sent', 'received', 'trashed'];            /* 在写 / 已寄 / 收到 / 丢却 */
  const KINDS = ['postcard', 'diary', 'keep', 'thing'];                 /* 四册 */
  const TO = ['me', 'rushi', 'everybody'];                              /* to 是门(出生期 everybody 不可选·留位) */
  const TRASH_MS = 72 * 3600 * 1000;                                    /* 三日清 = 72 小时(Casey 11-30 准) */
  const MSG_MAX = 400, STROKE_MAX = 200, PTS_MAX = 600;                 /* 端侧 guard: 留言字数 · 单卡笔数 · 每笔点数 */
  const STAMP_CODE = { seal: '01' };                                    /* 串码里的印码表(长大只加不改) */
  const TAB2KIND = { letters: 'postcard', diary: 'diary', keep: 'keep', things: 'thing' };   /* 旧物候架标签 → 册 */

  /* ── 小工具 ── */
  const now = () => Date.now();
  const pad = (n, w) => String(n).padStart(w, '0');                      /* 补零: 片号 4 位 / 串码各段 */
  const str = v => (v === undefined || v === null) ? '' : String(v);     /* 任何值安全转字串 */
  const num = v => (typeof v === 'number' && isFinite(v)) ? v : 0;       /* 任何值安全转数(非数=0) */
  function parse(raw) {                                                  /* 旧键读出来的可能是字串也可能是对象 */
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    try { const o = JSON.parse(raw); return (o && typeof o === 'object') ? o : null; } catch (e) { return null; }
  }
  const okStamp = s => !!s && typeof s === 'object' && typeof s.kind === 'string' && num(s.at) > 0;   /* 一枚印 = {kind, at, by} */

  /* ── 节气(近似表·与 wall-lamp.js 同源; 真源接口 window.__RS_TERM 可覆盖) ── */
  const TERMS = ['立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至','小寒','大寒'];
  const BOUNDS = [[2,4],[2,19],[3,6],[3,21],[4,5],[4,20],[5,6],[5,21],[6,6],[6,21],[7,7],[7,23],[8,8],[8,23],[9,8],[9,23],[10,8],[10,23],[11,7],[11,22],[12,7],[12,22],[1,6],[1,20]];
  function termOf(date) {
    if (root && typeof root.__RS_TERM === 'function') return root.__RS_TERM(date);   /* 真源接口 */
    const m = date.getMonth() + 1, d = date.getDate();
    for (let i = 0; i < BOUNDS.length; i++) {
      const bm = BOUNDS[i][0], bd = BOUNDS[i][1];
      if (m === bm && d >= bd && d < bd + 15) return TERMS[i];
      if (m === bm && d < bd) return TERMS[(i + 23) % 24];
    }
    return TERMS[0];
  }
  function dateOf(ts) {                                                  /* 日期格: 公历 + 节气, 由 ts 推算·不另存 */
    const d = new Date(ts);
    return { num: d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(), term: termOf(d) };
  }

  /* ── 一张卡的骨架: 缺的格补默认值, 未知的键(将来长大用的)原样保留 ── */
  const emptyArt = () => ({ strokes: [], images: [], paper: { dye: null }, thumb: null, sign: [] });   /* 素面: 笔迹 · 贴图 · 纸底 · 缩略图 · sign=署名区手写签名(12-04 签字版·与 strokes 同格式) */
  function skeleton(fields, keepUnknown) {
    const f = fields || {};
    const c = keepUnknown ? Object.assign({}, f) : {};                  /* keepUnknown: 保留不认识的键 */
    c.v = V;
    c.id = num(f.id);
    c.kind = KINDS.indexOf(f.kind) >= 0 ? f.kind : 'postcard';
    c.to = (f.to === '' || f.to === undefined || f.to === null) ? '' : (TO.indexOf(f.to) >= 0 ? f.to : '');   /* 空 = 未认领(空白纸) */
    c.msg = str(f.msg).slice(0, MSG_MAX);
    c.from = str(f.from);                                               /* 空 = 未认领 */
    c.signed = !!f.signed;
    c.shape = f.shape === 'landscape' ? 'landscape' : 'portrait';          /* 12-05 卡形定本: 竖/横在写字台成形时定下·随卡走(寄出换屏不改·显示时自适应) */
    c.stamps = Array.isArray(f.stamps) ? f.stamps.filter(okStamp) : [];
    c.art = Object.assign(emptyArt(), f.art || {});
    if (!Array.isArray(c.art.strokes)) c.art.strokes = [];
    if (!Array.isArray(c.art.images)) c.art.images = [];
    if (!c.art.paper) c.art.paper = { dye: null };
    c.holds = Array.isArray(f.holds) ? f.holds : [];                    /* 扩展位: 出生期恒空 */
    c.ts = num(f.ts) || now();                                          /* 落笔时辰 */
    c.sentAt = num(f.sentAt) || undefined;                              /* 发出时辰(没有就不写) */
    c.status = STATUS.indexOf(f.status) >= 0 ? f.status : 'writing';
    c.title = str(f.title);                                             /* 题: 日记/物/收藏可用, 片为空 */
    c.picked = f.picked ? true : undefined;                             /* 拓上墙的记号 */
    c.trashedAt = num(f.trashedAt) || undefined;                        /* 入纸篓时辰(三日清用) */
    c.legacy = f.legacy || undefined;                                   /* 折入认亲 */
    return c;
  }

  /* ── 册: 一键一册 ── */
  const emptyStore = () => ({ v: V, seq: 0, cards: [] });
  async function loadStore(storage) {
    const o = parse(await storage.get(KEY));
    if (!o || !Array.isArray(o.cards)) return emptyStore();
    return { v: V, seq: num(o.seq) || o.cards.length, cards: o.cards.map(c => upgrade(c)) };   /* 读旧写新: 读进来先 upgrade */
  }
  async function saveStore(storage, store) { await storage.set(KEY, JSON.stringify(store)); return store; }

  /* ── 连号: 新建一张纸取 seq+1, 只增不收 ── */
  function addCard(store, fields) {
    const c = skeleton(Object.assign({}, fields, { id: store.seq + 1 }));
    store.seq += 1;
    store.cards.push(c);
    return c;
  }

  /* ── 空白 / 可寄 / 可丢 / 冻结 ──
     空白纸(Casey 11-30 改定) = from 与 to 都为空 —— 纸还没被认领; 留言空、素面空的卡照样可寄(只有邮戳的明信片也值钱) */
  const isBlank = c => !str(c.from) && !str(c.to);
  const isFrozen = c => !!c && (c.status === 'sent' || c.status === 'received');   /* 认账: 寄出/收到即冻结 */
  /* 12-04 Casey 定「章是如是必须的内容」: 发出要有章(署名可无·章不可无)。出生期: 没章 → 推不出去(卡抖·灯红) */
  const hasSeal = c => !!(c && Array.isArray(c.stamps) && c.stamps.some(s => s && s.kind === 'seal'));
  const canSend = c => !!c && c.status === 'writing' && !isBlank(c) && hasSeal(c);
  const canTrash = c => !!c && c.status === 'writing' && !isBlank(c);

  /* ── 状态只有四条路: writing→sent · writing→trashed · trashed→writing · 别人寄来的进来就是 received ── */
  function send(c, at) {
    if (!canSend(c)) throw new Error('cannot send card ' + (c && c.id));
    c.status = 'sent'; c.sentAt = num(at) || now(); c.trashedAt = undefined;
    return c;
  }
  function trash(c, at) {
    if (!canTrash(c)) throw new Error('cannot trash card ' + (c && c.id));
    c.status = 'trashed'; c.trashedAt = num(at) || now();
    return c;
  }
  function restore(c) {                                                 /* 取回: 回摞顶 · 清入篓时辰 */
    if (!c || c.status !== 'trashed') throw new Error('not trashed ' + (c && c.id));
    c.status = 'writing'; c.trashedAt = undefined;
    return c;
  }
  const purgeDue = (cards, t) => (cards || []).filter(c => c.status === 'trashed' && (num(t) || now()) - num(c.trashedAt) >= TRASH_MS);   /* 到期该真删的 */
  function purge(store, t) {                                            /* 三日清: 如是里唯一有期限的地方 */
    const due = purgeDue(store.cards, t);
    if (due.length) store.cards = store.cards.filter(c => due.indexOf(c) < 0);
    return due;
  }

  /* ── 串码（Casey 11-30 定·同日聊透定本）: 快递单＝钥匙＋账本；面单上的目的地/时效是给分拣员拿在手里用的 ──
     串码 = 名字（钥匙·永不变）+ 面单（状态·随命变）+ 校验。卡离开抽屉（截图 / 巷子 / 备份 / 别机寄来）也带着自己的状态。
     全数字 · 定宽 · 可读回 · 带校验 · 推导不存。v2 = 28 位：
       公式版本 1 | 台号 4 | 片号 4 | 册 1 | 门 1 | 出自 1 | 署 1 | 状态 1 | 来源 1 | 落笔日 5 | 事件日 5 | 印数 1 | 校验 2
     台号 = 每台安装一个四位数（1000–9999 · 存 rushi.install）· 出生期顶「谁的卡」· 将来换人的密押。
     引用一张卡用「名字」= 版本·台号·片号（卡中卡 / holds 指向另一张卡用它）。
     与册里三件事对上：连号＝片号 · 认账＝状态位 · 密押＝校验（雏形 → 将来签名）。 */
  const INST = 'rushi.install', CODE_VER = 2, CODE_LEN = 28, ID_MAX = 9999, DAY = 86400000;
  const KIND_CODE = { postcard: 1, diary: 2, keep: 3, thing: 4 };          /* 册: 9 = 其他 */
  const TO_CODE = { me: 1, rushi: 2, everybody: 3 };                       /* 门: 0 = 空(未认领) · 9 = 其他 */
  const FROM_CODE = { me: 1, rushi: 2, firefly: 3 };                       /* 出自: 0 = 空 · 9 = 其他 */
  const STATUS_CODE = { writing: 1, sent: 2, received: 3, trashed: 4 };    /* 状态 */
  const SRC_CODE = { native: 0, lamp: 1, rack: 2 };                       /* 来源: 原生 / 旧信箱折入 / 旧物候架折入(排障用) */
  let installCache = null;                                                  /* 台号缓存（页面内只算一次） */
  function installNo(ls) {                                                  /* 台号: 存储里有就用·没有就生成一个并写回 */
    if (installCache !== null) return installCache;
    const s = ls || (root && root.localStorage);
    let n = 0;
    try { n = +(s && s.getItem(INST)) || 0; } catch (e) {}
    if (!(n >= 1000 && n <= 9999)) {
      n = 1000 + Math.floor(Math.random() * 9000);
      try { if (s) s.setItem(INST, String(n)); } catch (e) {}
    }
    installCache = n;
    return n;
  }
  function setInstall(n) { installCache = n; }                              /* 测试钉台号（null = 清缓存） */
  function checksum(digits) {                                               /* 校验: 两位 · 全段加权 mod 97（密押雏形） */
    let s = 0;
    for (let i = 0; i < digits.length; i++) s = (s * 31 + (digits.charCodeAt(i) - 48)) % 97;
    return pad(s, 2);
  }
  const day5 = t => pad(Math.floor(num(t) / DAY), 5);                       /* 毫秒 → 日（1970 起算·5 位到 2106 年） */
  function encodeCard(c) {
    if (!c) return '';
    const src = c.legacy ? (c.legacy.key === LEG_LAMP ? 1 : c.legacy.key === LEG_RACK ? 2 : 9) : 0;
    const at = (c.status === 'sent' || c.status === 'received') ? num(c.sentAt) : (c.status === 'trashed' ? num(c.trashedAt) : 0);   /* 事件日: 发出 或 入篓(二者只会有其一) */
    const body = String(CODE_VER)
      + pad(installNo(), 4)
      + pad(Math.min(num(c.id), ID_MAX), 4)
      + String(KIND_CODE[c.kind] || 9)
      + String(c.to === '' ? 0 : (TO_CODE[c.to] || 9))
      + String(c.from === '' ? 0 : (FROM_CODE[c.from] || 9))
      + (c.signed ? '1' : '0')
      + String(STATUS_CODE[c.status] || 9)
      + String(src)
      + day5(c.ts)
      + day5(at)
      + pad(Math.min((c.stamps || []).length, 9), 1);
    return body + checksum(body);
  }
  function decodeCode(s) {                                                  /* 机器一眼读回: 去空隙 → 长度 → 校验 → 分段 */
    const d = String(s || '').replace(/\D/g, '');
    if (d.length !== CODE_LEN) return { ok: false, why: 'length' };
    const g = (i, n) => d.slice(i, i + n);
    const inv = (o, v) => { for (const k in o) if (o[k] === v) return k; };
    const toD = +g(10, 1), fromD = +g(11, 1);
    const r = {
      ver: +g(0, 1), install: +g(1, 4), id: +g(5, 4),
      kind: inv(KIND_CODE, +g(9, 1)),
      to: toD === 0 ? '' : inv(TO_CODE, toD), from: fromD === 0 ? '' : inv(FROM_CODE, fromD),
      signed: g(12, 1) === '1', status: inv(STATUS_CODE, +g(13, 1)), src: inv(SRC_CODE, +g(14, 1)),
      day: +g(15, 5), atDay: +g(20, 5), stamps: +g(25, 1),
      ts: +g(15, 5) * DAY, at: +g(20, 5) * DAY                              /* 日精度 → 当日零点 */
    };
    r.ok = checksum(d.slice(0, -2)) === d.slice(-2);
    return r;
  }
  function codePretty(c) {                                                  /* 给人看: 名字 | 面单 | 校验 按段分开 */
    const s = encodeCard(c);
    return s.slice(0, 1) + ' ' + s.slice(1, 5) + ' ' + s.slice(5, 9) + ' ' + s.slice(9, 15) + ' ' + s.slice(15, 20) + ' ' + s.slice(20, 25) + ' ' + s.slice(25, 26) + ' ' + s.slice(-2);
  }
  function name(c) {                                                        /* 名字: 永不变的前段（引用一张卡用它） */
    const s = encodeCard(c);
    return s.slice(0, 1) + ' ' + s.slice(1, 5) + ' ' + s.slice(5, 9);
  }
  const code = encodeCard;
  const no = c => '№ ' + pad(num(c && c.id), 4);                            /* 物候架/摞边标签用（串码已含片号） */

  /* ── 版本: 读旧写新 · 补默认值 · 保留未知键 · 比现行新的只读不崩 ── */
  function upgrade(c) {
    if (!c || typeof c !== 'object') return c;
    if (num(c.v) > V) return c;
    return skeleton(c, true);
  }

  /* ── 校验: 返回问题清单, 不抛错(旧数据缺格 → 上面 upgrade 已补, 这里只报真问题) ── */
  function validate(c) {
    const p = [];
    if (!c || typeof c !== 'object') return ['not-object'];
    if (c.v !== V) p.push('v');
    if (!(num(c.id) > 0)) p.push('id');
    if (num(c.id) > ID_MAX) p.push('id>9999(code-overflow)');            /* 串码 v1 装不下 → 该升公式版本 */
    if (KINDS.indexOf(c.kind) < 0) p.push('kind');
    if (c.to !== '' && TO.indexOf(c.to) < 0) p.push('to');
    if (typeof c.msg !== 'string' || c.msg.length > MSG_MAX) p.push('msg');
    if (typeof c.from !== 'string') p.push('from');
    if (typeof c.signed !== 'boolean') p.push('signed');
    if (c.shape !== 'portrait' && c.shape !== 'landscape') p.push('shape');
    if (!Array.isArray(c.stamps) || !c.stamps.every(okStamp)) p.push('stamps');
    const a = c.art;
    if (!a || !Array.isArray(a.strokes) || !Array.isArray(a.images) || !a.paper) p.push('art');
    else if (a.strokes.length > STROKE_MAX || a.strokes.some(s => !Array.isArray(s.pts) || s.pts.length > PTS_MAX)) p.push('art.limits');
    if (!Array.isArray(c.holds)) p.push('holds');
    if (!(num(c.ts) > 0)) p.push('ts');
    if (STATUS.indexOf(c.status) < 0) p.push('status');
    if (c.status === 'trashed' && !(num(c.trashedAt) > 0)) p.push('trashedAt');
    if (c.status === 'sent' && !(num(c.sentAt) > 0)) p.push('sentAt');
    if (c.status === 'sent' && isBlank(c)) p.push('sent-but-blank');    /* 防呆: 寄出的不该是未认领之纸 */
    return p;
  }

  /* ── 折入(可重入): 旧键只读 · 按 legacy 认亲 · 折过的不再折 ── */
  function normalizeLetter(L) {                                         /* 灯语壁旧信 → 片 */
    const body = str(L.body), ts = num(L.ts) || now(), from = str(L.from) || 'me';
    const signed = (typeof L.signed === 'boolean') ? L.signed : /〔印/.test(body);   /* 旧私藏信把印写在正文尾部 */
    return skeleton({
      kind: 'postcard',
      to: L.to === 'kan' ? 'rushi' : (TO.indexOf(L.to) >= 0 ? L.to : 'me'),           /* kan = 编辑部信箱 → 致如是 */
      msg: body, from, signed,                                        /* 正文原样(〔印 · 日期〕尾巴不猜不拆) */
      stamps: signed ? [{ kind: 'seal', at: ts, by: from }] : [],
      ts, sentAt: ts,
      status: from === 'me' ? 'sent' : 'received',                      /* 我写的=已寄 · 别人来的=收到 */
      legacy: { key: LEG_LAMP, ts: L.ts, from: L.from }
    });
  }
  function normalizeDoc(d) {                                            /* 物候架旧文档 → 册里的片 */
    const ts = num(d.ts) || now();
    return skeleton({
      kind: TAB2KIND[d.tab] || 'thing', to: 'me', msg: str(d.body), from: 'me', signed: false, stamps: [],
      ts, sentAt: ts, status: 'sent',                                   /* 已在架上 = 存档 */
      title: str(d.title), picked: d.picked,
      legacy: { key: LEG_RACK, id: d.id, ts: d.ts }
    });
  }
  async function fold(storage, opts) {
    const o = opts || {};
    const read = o.read || (k => storage.get(k));                       /* 旧键读法: 默认走适配器; 浏览器里传 localStorage.getItem —— 旧键是裸 LS 写的, RSData.get 是 IDB 优先会读到旧镜像 */
    const raw = await storage.get(KEY);
    const store = await loadStore(storage);
    const letters = o.skipLamp ? [] : (parse(await read(LEG_LAMP)) || []);   /* ?mail=1 的假信箱不折 */
    const docs = parse(await read(LEG_RACK)) || [];
    const have = {};                                                     /* 已折的认亲键集合 */
    store.cards.forEach(c => { if (c.legacy) have[JSON.stringify(c.legacy)] = 1; });
    const seen = {}, fresh = [];
    function take(legacy, make) {                                        /* 认亲: 没折过且本轮没见过 → 折 */
      const k = JSON.stringify(legacy);
      if (have[k] || seen[k]) return;
      seen[k] = 1;
      fresh.push(make());
    }
    (Array.isArray(letters) ? letters : []).forEach(L => {
      if (!L || typeof L !== 'object') return;
      take({ key: LEG_LAMP, ts: L.ts, from: L.from }, () => normalizeLetter(L));
    });
    (Array.isArray(docs) ? docs : []).forEach(d => {
      if (!d || typeof d !== 'object') return;
      if (d.kind === 'letter' && d.srcTs) return;                        /* 「信」标签引用 = 灯语壁信的影子, 上面已折 */
      take({ key: LEG_RACK, id: d.id, ts: d.ts }, () => normalizeDoc(d));
    });
    /* 新折的一批按 ts 从旧到新顺次编号 → № 读起来是时间顺序 */
    fresh.sort((a, b) => a.ts - b.ts).forEach(c => { c.id = store.seq + 1; store.seq += 1; store.cards.push(c); });
    if (fresh.length || !raw) await saveStore(storage, store);          /* 没新东西就不重抄整本 */
    try { await storage.set(FLAG, '1'); } catch (e) {}
    return { added: fresh.length, total: store.cards.length, letters: letters.length || 0, docs: docs.length || 0 };
  }

  /* ── 导出 ── */
  root.RSCard = {
    KEY, FLAG, V, STATUS, KINDS, TO, TRASH_MS, MSG_MAX, STROKE_MAX, PTS_MAX,
    emptyStore, loadStore, saveStore, addCard, skeleton,
    normalize: { letter: normalizeLetter, doc: normalizeDoc }, fold,
    validate, upgrade, isBlank, isFrozen, canSend, canTrash, hasSeal, send, trash, restore, purge, purgeDue,
    code, codePretty, checksum, decodeCode, name, installNo, setInstall, INST, CODE_VER, CODE_LEN, no, dateOf, termOf
  };
})(typeof window !== 'undefined' ? window : globalThis);
