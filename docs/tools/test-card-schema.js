// test-card-schema.js — 统一卡片格式的 node 单元自检 · 2026-11-30 · 卡011 第 2 步
// 用法: node web/tools/test-card-schema.js   退出码 0=全过 1=有红
// 全部用内存假存储(与浏览器 RSData 同契约: get→Promise<string|null>, set(key,str)), 不碰浏览器。
require('../js/card-schema.js');                 // 副作用导出: globalThis.RSCard
const C = globalThis.RSCard;
const fake = () => { const m = new Map(); return { _m: m, get: async k => (m.has(k) ? m.get(k) : null), set: async (k, v) => { m.set(k, v); } }; };
let fails = 0;
function t(name, cond, info) { console.log((cond ? 'ok  ' : 'XX  ') + name + (cond ? '' : '   <- ' + String(info === undefined ? '' : info))); if (!cond) fails++; }
async function throws(fn) { try { await fn(); return false; } catch (e) { return true; } }
const D = 86400000, T0 = 1760000000000;

(async () => {
  /* 1 · 空卡形状: 未认领(from/to 空) · writing · holds 空 · 素面空 */
  const s = C.emptyStore(); const c = C.addCard(s, {});
  t('blank card shape', c.v === 1 && c.id === 1 && c.status === 'writing' && c.from === '' && c.to === '' && Array.isArray(c.holds) && c.holds.length === 0 && c.art && Array.isArray(c.art.strokes) && c.art.images.length === 0 && s.seq === 1);
  t('blank card validates', C.validate(c).length === 0, C.validate(c).join(','));

  /* 2 · 连号: 递增 · 不回收 */
  const c2 = C.addCard(s, { from: 'me', to: 'me', msg: '今天的风比昨天软。' });
  t('seq increments', c2.id === 2 && s.seq === 2);
  s.cards.splice(0, 1); const c3 = C.addCard(s, {}); t('seq never reused', c3.id === 3 && s.seq === 3);
  t('№ label', C.no(c2) === '№ 0002', C.no(c2));

  /* 3 · 空白规则(Casey 11-30): from 与 to 都空才空白; 留言空/素面空但已认领 → 可寄 */
  t('blank = from&to both empty', C.isBlank(c) && !C.isBlank(c2));
  t('blank cannot send/trash', !C.canSend(c) && !C.canTrash(c));
  t('send blank throws', await throws(() => C.send(c)));
  const cEmpty = C.addCard(s, { from: 'me', to: 'me' });                 // 只有邮戳的明信片
  t('claimed but no seal: cannot send (12-04 章是必须)', !C.isBlank(cEmpty) && !C.hasSeal(cEmpty) && !C.canSend(cEmpty));
  t('send without seal throws', await throws(() => C.send(cEmpty)));
  cEmpty.stamps = [{ kind: 'seal', sid: 's_rushi', pos: [.6, .5], at: T0, by: 'me' }]; cEmpty.signed = true;
  t('sealed: can send', C.hasSeal(cEmpty) && C.canSend(cEmpty));

  /* 4 · 状态四条路 + 认账冻结 */
  C.send(cEmpty, 1000); t('sent records sentAt', cEmpty.status === 'sent' && cEmpty.sentAt === 1000);
  t('frozen: cannot send twice', await throws(() => C.send(cEmpty)));
  t('frozen: cannot trash', await throws(() => C.trash(cEmpty)));
  t('isFrozen', C.isFrozen(cEmpty) && !C.isFrozen(c2));
  const cT = C.addCard(s, { from: 'me', to: 'me' }); C.trash(cT, 5000);
  t('trashed records trashedAt', cT.status === 'trashed' && cT.trashedAt === 5000);
  C.restore(cT); t('restore clears trashedAt', cT.status === 'writing' && cT.trashedAt === undefined);
  C.trash(cT, 5000);
  t('restore non-trashed throws', await throws(() => C.restore(c2)));

  /* 5 · 三日清 72h 边界 */
  t('purge: 71h59m59s not due', C.purgeDue(s.cards, 5000 + C.TRASH_MS - 1).length === 0);
  t('purge: 72h00m due', C.purgeDue(s.cards, 5000 + C.TRASH_MS).length === 1);
  const before = s.cards.length; const due = C.purge(s, 5000 + C.TRASH_MS);
  t('purge removes exactly due', due.length === 1 && s.cards.length === before - 1 && s.cards.indexOf(cT) < 0);

  /* 6 · 串码 v3（12-21 Casey 定：钥匙＋人读段＋机读段＋校验·30 位）: 台号钉 3071 */
  C.setInstall(3071);
  const ymd = t => { const d = new Date(t); return String(d.getFullYear() % 100).padStart(2, '0') + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };   // 卡上人读的年月日
  const midnight = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const k1 = C.code(c2), k2 = C.code(c2);
  t('code stable 30 digits · 钥匙=3', k1 === k2 && /^\d{30}$/.test(k1) && k1.slice(0, 1) === '3', k1);
  t('人读段 = 落笔日(年月日)·片号', k1.slice(1, 7) === ymd(c2.ts) && k1.slice(7, 11) === '0002', k1);
  t('机读段 = 台号·册门出自署状态来源·事件日·印数', k1.slice(11, 15) === '3071' && k1.slice(15, 21) === '111010' && k1.slice(21, 27) === '000000' && k1.slice(27, 28) === '0', k1);
  const d1 = C.decodeCode(k1);
  t('decode round-trip (日精度·本地当日零点)', d1.ok && d1.install === 3071 && d1.id === 2 && d1.kind === 'postcard' && d1.to === 'me' && d1.from === 'me' && d1.signed === false && d1.status === 'writing' && d1.src === 'native' && d1.ts === midnight(c2.ts) && d1.day === +ymd(c2.ts) && d1.at === 0 && d1.stamps === 0, JSON.stringify(d1));
  t('name = 台号·片号 (8 位·永不变·不含钥匙)', C.name(c2) === '3071 0002', C.name(c2));
  t('name survives state change', (function () { var n0 = C.name(c2); c2.signed = true; var n1 = C.name(c2); c2.signed = false; return n0 === n1; })());
  const p1 = C.codeParts(c2);
  t('codeParts: 钥匙 / 人读块 / 机读块', p1.key === '3' && p1.human === ymd(c2.ts) + ' 0002' && p1.machine === k1.slice(11, 15) + ' ' + k1.slice(15, 21) + ' ' + k1.slice(21, 27) + ' ' + k1.slice(27, 28) + ' ' + k1.slice(28) && C.codePretty(c2) === '3 ' + p1.human + ' · ' + p1.machine, JSON.stringify(p1));
  t('人读块一眼读出日期: 2026-11-30 → 261130 · 2026-01-05 → 260105', (function () { var a = C.codeParts(C.skeleton({ id: 7, ts: new Date(2026, 10, 30, 23, 30).getTime() })).human.slice(0, 6), b = C.codeParts(C.skeleton({ id: 7, ts: new Date(2026, 0, 5, 0, 5).getTime() })).human.slice(0, 6); return a === '261130' && b === '260105'; })());
  t('decode accepts pretty (空格与分隔点)', C.decodeCode(C.codePretty(c2)).ok);
  const E = x => C.era(x), D8 = 86400000, T = (y, m, d) => new Date(y, m - 1, d, 12).getTime();     // T: m = 1–12
  t('纪年: 元年元月元日＝2026-06-11（第 1 日）', E(T(2026, 6, 11)).n === 1 && E(T(2026, 6, 11)).text === '元年·第1日');
  t('纪年: 2026-12-21＝元年·第194日', E(T(2026, 12, 21)).n === 194 && E(T(2026, 12, 21)).text === '元年·第194日' && E(T(2026, 12, 21)).year === 1 && E(T(2026, 12, 21)).day === 194, JSON.stringify(E(T(2026, 12, 21))));
  t('纪年: 满 365 日进一年（第 365 日仍在元年·第 366 日＝二年·第 1 日）', E(T(2027, 6, 10)).text === '元年·第365日' && E(T(2027, 6, 11)).text === '二年·第1日', E(T(2027, 6, 10)).text + ' / ' + E(T(2027, 6, 11)).text);
  t('纪年: 夜里 23:30 也算当天', E(new Date(2026, 11, 30, 23, 30).getTime()).text === '元年·第203日');
  t('纪年: 起点之前＝元年前·没有＝空', E(T(2026, 6, 10)).text === '元年前' && E(T(2026, 6, 10)).n === 0 && E(0).text === '');
  const y11 = E(new Date(2026, 5, 11).getTime() + 3650 * D8);
  t('纪年: 第 3651 日＝十一年·第1日（年号用中文数字）', y11.n === 3651 && y11.text === '十一年·第1日', JSON.stringify(y11));
  const y21 = E(new Date(2026, 5, 11).getTime() + 7300 * D8), y101 = E(new Date(2026, 5, 11).getTime() + 36500 * D8);
  t('纪年: 第 7301 日＝二十一年·第1日·第 36501 日＝一百零一年·第1日', y21.text === '二十一年·第1日' && y101.text === '一百零一年·第1日', y21.text + ' / ' + y101.text);
  t('codeParts 带纪年与完整串码', p1.era === E(c2.ts).text && p1.digits === k1 && p1.digits.length === 30);
  c2.signed = true; c2.stamps = [{ kind: 'seal', at: c2.ts, by: 'me' }];
  const k3 = C.code(c2); const d3 = C.decodeCode(k3);
  t('seal → signed=1 · 印数=1 · 仍 30 位', k3.length === 30 && d3.ok && d3.signed && d3.stamps === 1 && k3.slice(18, 19) === '1', k3);
  c2.stamps.push({ kind: 'seal', at: c2.ts + 1, by: 'me' }, { kind: 'seal', at: c2.ts + 2, by: 'me' }, { kind: 'seal', at: c2.ts + 3, by: 'me' }, { kind: 'seal', at: c2.ts + 4, by: 'me' }, { kind: 'seal', at: c2.ts + 5, by: 'me' }, { kind: 'seal', at: c2.ts + 6, by: 'me' }, { kind: 'seal', at: c2.ts + 7, by: 'me' }, { kind: 'seal', at: c2.ts + 8, by: 'me' }, { kind: 'seal', at: c2.ts + 9, by: 'me' }, { kind: 'seal', at: c2.ts + 10, by: 'me' }, { kind: 'seal', at: c2.ts + 11, by: 'me' }, { kind: 'seal', at: c2.ts + 12, by: 'me' });
  t('印数 capped at 9', C.decodeCode(C.code(c2)).stamps === 9);
  t('checksum differs', k1.slice(-2) !== k3.slice(-2));
  t('tamper → not ok', !C.decodeCode(k3.slice(0, 20) + (k3[20] === '0' ? '1' : '0') + k3.slice(21)).ok);
  t('任一位抄错都读不回（30 位 × 9 种错值全试）', (function () { for (var i = 0; i < k3.length; i++) for (var v = 0; v <= 9; v++) { if (String(v) === k3[i]) continue; if (C.decodeCode(k3.slice(0, i) + v + k3.slice(i + 1)).ok) return false; } return true; })());
  t('相邻两位颠倒也读不回（全试）', (function () { for (var i = 0; i < k3.length - 1; i++) { if (k3[i] === k3[i + 1]) continue; if (C.decodeCode(k3.slice(0, i) + k3[i + 1] + k3[i] + k3.slice(i + 2)).ok) return false; } return true; })());
  t('short → not ok', !C.decodeCode('12345').ok);
  t('v1 36 位 / v2 28 位 → 读不回（长度）', !C.decodeCode('1'.repeat(36)).ok && !C.decodeCode('1'.repeat(28)).ok);
  t('日子不存在（13 月 40 日）→ 读不回', (function () { var body = k3.slice(0, 1) + '261340' + k3.slice(7); return !C.decodeCode(body + C.checksum(body)).ok; })());
  const T1 = new Date(2025, 9, 9, 16, 53, 20).getTime();
  C.send(c2, T1); const d5 = C.decodeCode(C.code(c2));
  t('sent → status 2 · 事件日 = 发出日(年月日)', d5.ok && d5.status === 'sent' && d5.atDay === 251009 && d5.at === new Date(2025, 9, 9).getTime() && d5.ts === midnight(c2.ts), JSON.stringify(d5));
  const cB = C.addCard(s, {}); const dB = C.decodeCode(C.code(cB));
  t('unclaimed blank → to/from empty (00)', dB.ok && dB.to === '' && dB.from === '' && C.code(cB).slice(16, 18) === '00');
  const cBig = C.skeleton({ id: 10000, from: 'me', to: 'me' });
  t('id > 9999 → segment capped + validate flags', C.code(cBig).slice(7, 11) === '9999' && C.validate(cBig).indexOf('id>9999(code-overflow)') >= 0);
  /* 台号: 存储里有就用·没有就生成并写回·同台稳定 */
  const mkLs = (m) => ({ m: m || {}, getItem: function (k) { return k in this.m ? this.m[k] : null; }, setItem: function (k, v) { this.m[k] = String(v); } });
  C.setInstall(null); const lsA = mkLs(); const i1 = C.installNo(lsA), i2 = C.installNo(lsA);
  t('install: generated once · stored · stable', i1 === i2 && i1 >= 1000 && i1 <= 9999 && lsA.m['rushi.install'] === String(i1), i1 + ' ' + JSON.stringify(lsA.m));
  C.setInstall(null); const lsB = mkLs({ 'rushi.install': '4242' });
  t('install: read from storage', C.installNo(lsB) === 4242);
  C.setInstall(null); const lsBad = mkLs({ 'rushi.install': '12' });
  t('install: out-of-range regenerated', (function () { var n = C.installNo(lsBad); return n >= 1000 && n <= 9999 && lsBad.m['rushi.install'] === String(n); })());
  C.setInstall(3071);
  c2.status = 'writing'; c2.sentAt = undefined; c2.stamps = []; c2.signed = false; t('code returns to original', C.code(c2) === k1);

  /* 7 · 折入(可重入): 4 封旧信 + 4 条旧文档(1 条是信引用→跳过) = 7 张 */
  const st = fake();
  st._m.set('rushi.lamp.mail.v1', JSON.stringify([
    { from: 'rushi', to: 'me', body: '你来啦。', ts: T0, kind: 'letter' },
    { from: 'me', to: 'me', body: '第一封私藏\n〔印 · 2026.11.1 · 立冬〕', ts: T0 + D, kind: 'letter' },
    { from: 'me', to: 'kan', body: '投稿', ts: T0 + 2 * D, kind: 'letter', signed: false, dateStr: '2026.11.3' },
    { from: 'firefly', to: 'me', body: '回信', ts: T0 + 3 * D, kind: 'letter' }
  ]));
  st._m.set('rushi.rack.v1', JSON.stringify([
    { id: 's1', tab: 'letters', kind: 'letter', title: '灯语壁的时候', body: '字在墙里走', ts: T0 - D },
    { id: 'd1', tab: 'diary', kind: 'diary', title: '十月廿六', body: '把一件事做完', ts: T0 - 5 * D },
    { id: 'k2', tab: 'keep', kind: 'keep', title: '雪', body: '来的人扫干净', ts: T0 - 20 * D, picked: true },
    { id: 'L' + (T0 + D), tab: 'letters', kind: 'letter', title: '第一封私藏', body: '第一封私藏…', ts: T0 + D, srcTs: T0 + D }
  ]));
  const rawBefore = st._m.get('rushi.lamp.mail.v1');
  const r1 = await C.fold(st);
  t('fold adds 4 letters + 3 docs = 7 (letter-ref skipped)', r1.added === 7 && r1.total === 7, JSON.stringify(r1));
  t('fold writes flag + keeps old keys untouched', st._m.get(C.FLAG) === '1' && st._m.get('rushi.lamp.mail.v1') === rawBefore && !!st._m.get('rushi.rack.v1'));
  const store1 = await C.loadStore(st);
  const byId = id => store1.cards.find(x => x.id === id);
  /* 编号按 ts 从旧到新: k2(T0-20d)=1 · d1(T0-5d)=2 · s1(T0-1d)=3 · rushi(T0)=4 · 私藏(T0+1d)=5 · kan(T0+2d)=6 · firefly(T0+3d)=7 */
  t('fold ids chronological', byId(1).legacy.id === 'k2' && byId(2).legacy.id === 'd1' && byId(3).legacy.id === 's1' && byId(4).from === 'rushi' && byId(5).from === 'me' && byId(6).to === 'rushi' && byId(7).from === 'firefly');
  t('letter mapping', byId(4).status === 'received' && byId(5).status === 'sent' && byId(5).signed === true && byId(5).stamps.length === 1 && byId(5).stamps[0].kind === 'seal' && /〔印 ·/.test(byId(5).msg) && byId(6).to === 'rushi' && byId(6).signed === false && byId(6).stamps.length === 0 && byId(7).status === 'received' && byId(4).kind === 'postcard');
  t('doc mapping', byId(1).kind === 'keep' && byId(1).picked === true && byId(1).title === '雪' && byId(2).kind === 'diary' && byId(3).kind === 'postcard' && byId(3).status === 'sent' && byId(3).title === '灯语壁的时候');
  t('all folded cards validate', store1.cards.every(x => C.validate(x).length === 0), store1.cards.map(x => x.id + ':' + C.validate(x).join('|')).join(';'));
  t('all codes decode back with same id + src (folded = lamp/rack)', store1.cards.every(x => (function () { var d = C.decodeCode(C.code(x)); return d.ok && d.id === x.id && d.src === (x.legacy.key === 'rushi.lamp.mail.v1' ? 'lamp' : 'rack'); })()));
  const r2 = await C.fold(st);
  t('fold idempotent', r2.added === 0 && r2.total === 7, JSON.stringify(r2));
  /* 旧信箱后来多了一封(第 8 步切换前的新信) → 再折补进来, 号接着排 */
  const arr = JSON.parse(st._m.get('rushi.lamp.mail.v1')); arr.push({ from: 'me', to: 'me', body: '新写的旧信', ts: T0 + 9 * D, kind: 'letter' }); st._m.set('rushi.lamp.mail.v1', JSON.stringify(arr));
  const r3 = await C.fold(st);
  t('fold catches late letter', r3.added === 1 && r3.total === 8 && (await C.loadStore(st)).cards.find(x => x.msg === '新写的旧信').id === 8, JSON.stringify(r3));
  /* ?mail=1 假信箱不折 */
  const st2 = fake(); st2._m.set('rushi.lamp.mail.v1', '[{"from":"me","to":"me","body":"x","ts":1,"kind":"letter"}]');
  const r4 = await C.fold(st2, { skipLamp: true });
  t('skipLamp skips fake mailbox', r4.added === 0 && r4.total === 0, JSON.stringify(r4));
  /* 坏数据不崩: 旧键是烂 JSON */
  const st3 = fake(); st3._m.set('rushi.lamp.mail.v1', '{not json'); st3._m.set('rushi.rack.v1', '[null, 5, {"id":"d9","tab":"diary","title":"t","body":"b","ts":5}]');
  const r5 = await C.fold(st3);
  t('bad legacy data tolerated', r5.added === 1 && r5.total === 1, JSON.stringify(r5));
  /* 旧键走独立读口(opts.read): 浏览器里 = localStorage.getItem(LS 是真相源·RSData.get 是 IDB 优先会读到旧镜像) */
  const st4 = fake(); const ls = new Map([['rushi.lamp.mail.v1', JSON.stringify([{ from: 'me', to: 'me', body: '直读 LS', ts: T0, kind: 'letter' }])]]);
  const r6 = await C.fold(st4, { read: k => ls.get(k) || null });
  t('fold reads legacy via opts.read', r6.added === 1 && r6.total === 1 && (await C.loadStore(st4)).cards[0].msg === '直读 LS', JSON.stringify(r6));

  /* 8 · upgrade: 恒等 · 保留未知键 · 补缺格 · 比现行新的只读不崩 */
  const full = { v: 1, id: 9, kind: 'postcard', to: 'me', msg: '', from: 'me', signed: false, stamps: [], art: { strokes: [], images: [], paper: { dye: null }, thumb: null }, holds: [], ts: 1, status: 'writing', title: '', sentAt: undefined, picked: undefined, trashedAt: undefined, legacy: undefined, foo: 123 };
  const u = C.upgrade(full);
  t('upgrade keeps unknown key', u.foo === 123);
  t('upgrade idempotent', JSON.stringify(C.upgrade(u)) === JSON.stringify(u));
  const x = C.upgrade({ id: 3 });
  t('upgrade fills missing fields', x.v === 1 && x.status === 'writing' && Array.isArray(x.holds) && x.to === '' && C.validate(x).length === 0, C.validate(x).join(','));
  t('newer v passthrough', C.upgrade({ v: 2, id: 1, zzz: 1 }).zzz === 1);

  /* 9 · validate 抓真问题 */
  t('validate catches bad card', C.validate({ v: 1, id: 0, kind: 'x', to: 'nobody', msg: 5, from: 1, signed: 'y', stamps: 'z', art: null, holds: null, ts: 0, status: 'nope' }).length >= 11);
  t('validate: sent-but-blank flagged', C.validate({ v: 1, id: 1, kind: 'postcard', to: '', msg: '', from: '', signed: false, stamps: [], art: { strokes: [], images: [], paper: {} }, holds: [], ts: 1, sentAt: 2, status: 'sent' }).indexOf('sent-but-blank') >= 0);
  t('validate: trashed without trashedAt', C.validate({ v: 1, id: 1, kind: 'postcard', to: 'me', msg: '', from: 'me', signed: false, stamps: [], art: { strokes: [], images: [], paper: {} }, holds: [], ts: 1, status: 'trashed' }).indexOf('trashedAt') >= 0);
  t('validate: stroke limits', C.validate({ v: 1, id: 1, kind: 'postcard', to: 'me', msg: '', from: 'me', signed: false, stamps: [], art: { strokes: [{ pts: new Array(601) }], images: [], paper: {} }, holds: [], ts: 1, status: 'writing' }).indexOf('art.limits') >= 0);

  /* 10 · 日期格 */
  const d = C.dateOf(new Date(2026, 10, 30, 12).getTime());
  t('dateOf = 公历 + 节气', d.num === '2026.11.30' && d.term === '小雪', JSON.stringify(d));

  console.log(fails ? 'RESULT: FAIL (' + fails + ')' : 'RESULT: PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('RESULT: FAIL ex ' + (e && e.stack || e)); process.exit(1); });
