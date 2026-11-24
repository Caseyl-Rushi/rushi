/* ═══════════════════════════════════════════════════════════
   palette.js — 国色300 唯一色源（2026-10-23）
   规矩：
   1) 只从《国色300色》取色；九色是角色锚名，不是第二套色源。
   2) 面代码只认 token，不写裸 hex。
   3) 只做 alpha / 明度 / token 间 mix；不调出新色相。
   用法：
     RSPAL.rgba('yuebai', .12)      // 月白 12% 透明
     RSPAL.mix('zhu','xuan', .28)   // 朱红混玄 28%
     RSPAL.light('ink1', .12)       // 同族提亮（向月白）
     RSPAL.hex('paper')             // #ECEAE2
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  /* ── 一、token 表：值只在这里出现一次 ── */
  const C = Object.freeze({
    /* 国色300 原名（可直接追到色卡） */
    haiqing:    '#043948',   // 海青 · 098-26-13 · p2
    canglan:    '#13475D',   // 苍蓝 · 120-73-19 · p2
    yuebai:     '#C9D7E3',   // 月白 · 121-84-07 · p2
    zhu:        '#E93D15',   // 朱红 · 018-54-37 · p1（一屏一处）
    xuan:       '#12090E',   // 玄色 · 134-20-03 · p5（不是纯黑）
    tuohuang:   '#F7A12D',   // 柘黄（拓黄锚）· 033-70-36 · p3
    tenghuang:  '#F0BD12',   // 藤黄 · 040-80-31 · p3
    zheshi:     '#C36042',   // 赭石 · 017-43-20 · p8
    tuhuang:    '#D7A26D',   // 土黄 · 030-66-22 · p3
    zhehuang:   '#BB7B2F',   // 赭黄 · 031-51-22 · p3
    canghuang:  '#A4612D',   // 苍黄 · 030-44-24 · p3
    tianqing:   '#91C6CA',   // 雨过天青（天青锚）· 090-73-14 · p2
    dianlan:    '#131722',   // 靛青（靛蓝锚）· 128-21-05 · p2
    zitang:     '#5C4851',   // 檀紫（紫棠锚）· 156-30-08 · p6

    /* 派生 token：由上面的国色混出，不是新色源 */
    zhuSeal:    '#9A3A2B',   // 朱印：朱红＋靛青/玄（混比在材质阶段锁）
    paper:      '#ECEAE2',   // 面纸：月白提亮＋极少量柘黄/赭石
    paperHi:    '#FCF9F0',   // 纸光：信纸／卡片（面 1 旧值，待材质阶段合并）
    ink0:       '#1E1B16',   // 最深正文墨（面 1 旧值）
    ink1:       '#2C2822',   // 正文墨：玄＋赭微混（最深的一档字）
    ink1b:      '#524C42',   // 次级墨（面 1 旧值）
    ink2:       '#555046',   // 次级字 / 线
    ink3:       '#8A8378',   // 弱字 / 注
    ink4:       '#B3AC9E',   // 极弱字 / 纸影
    ink5:       '#D8D4C8',   // 纸影 / 分隔
    edge:       '#55575C',   // 盒棱线：玄＋月白微混
    night0:     '#111521',   // 最深夜：海青＋靛青＋玄
    night1:     '#15181F',   // 夜底
    night2:     '#1A1D26',   // 夜面
    night3:     '#1D242A'    // 夜雾 / 远层
  });

  /* ── 二、元数据：色名 / COLORO / 页码 / 来源（给调色台与审计用） ── */
  const META = Object.freeze({
    haiqing:   { name: '海青',     coloro: '098-26-13', page: 2, source: '国色300', role: '深海底 / 夜底' },
    canglan:   { name: '苍蓝',     coloro: '120-73-19', page: 2, source: '国色300', role: '海身 / 夜色' },
    yuebai:    { name: '月白',     coloro: '121-84-07', page: 2, source: '国色300', role: '纸光 / 微光 / 月光' },
    zhu:       { name: '朱红',     coloro: '018-54-37', page: 1, source: '国色300', role: '心跳（一屏一处）' },
    xuan:      { name: '玄色',     coloro: '134-20-03', page: 5, source: '国色300', role: '最深墨 / 夜底' },
    tuohuang:  { name: '柘黄',     coloro: '033-70-36', page: 3, source: '国色300', role: '暖光 / 名牌（拓黄锚）' },
    tenghuang: { name: '藤黄',     coloro: '040-80-31', page: 3, source: '国色300', role: '暖光 / 灯芯' },
    zheshi:    { name: '赭石',     coloro: '017-43-20', page: 8, source: '国色300', role: '木 / 土 / 家具' },
    tuhuang:   { name: '土黄',     coloro: '030-66-22', page: 3, source: '国色300', role: '土 / 地身' },
    zhehuang:  { name: '赭黄',     coloro: '031-51-22', page: 3, source: '国色300', role: '土黄深一档' },
    canghuang: { name: '苍黄',     coloro: '030-44-24', page: 3, source: '国色300', role: '土黄再深一档' },
    tianqing:  { name: '雨过天青', coloro: '090-73-14', page: 2, source: '国色300', role: '天 / 水 / 晨光（天青锚）' },
    dianlan:   { name: '靛青',     coloro: '128-21-05', page: 2, source: '国色300', role: '夜空 / 深水（靛蓝锚）' },
    zitang:    { name: '檀紫',     coloro: '156-30-08', page: 6, source: '国色300', role: '暮色 / 墙基（紫棠锚）' },
    zhuSeal:   { name: '朱印',     coloro: '—',         page: 0, source: '派生', role: '印章（朱红＋靛青/玄）' },
    paper:     { name: '纸',       coloro: '—',         page: 0, source: '派生', role: '面的纸（月白＋柘黄/赭石）' },
    paperHi:   { name: '纸光',     coloro: '—',         page: 0, source: '派生', role: '信纸／卡片（面 1 旧值）' },
    ink0:      { name: '玄墨零',   coloro: '—',         page: 0, source: '派生', role: '最深正文墨（面 1 旧值）' },
    ink1:      { name: '玄墨一',   coloro: '—',         page: 0, source: '派生', role: '正文墨' },
    ink1b:     { name: '玄墨一B',  coloro: '—',         page: 0, source: '派生', role: '次级墨（面 1 旧值）' },
    ink2:      { name: '玄墨二',   coloro: '—',         page: 0, source: '派生', role: '次级字 / 线' },
    ink3:      { name: '玄墨三',   coloro: '—',         page: 0, source: '派生', role: '弱字 / 注' },
    ink4:      { name: '玄墨四',   coloro: '—',         page: 0, source: '派生', role: '极弱字 / 纸影' },
    ink5:      { name: '玄墨五',   coloro: '—',         page: 0, source: '派生', role: '纸影 / 分隔' },
    edge:      { name: '盒棱',     coloro: '—',         page: 0, source: '派生', role: '盒棱线' },
    night0:    { name: '夜色零',   coloro: '—',         page: 0, source: '派生', role: '最深夜' },
    night1:    { name: '夜色一',   coloro: '—',         page: 0, source: '派生', role: '夜底' },
    night2:    { name: '夜色二',   coloro: '—',         page: 0, source: '派生', role: '夜面' },
    night3:    { name: '夜色三',   coloro: '—',         page: 0, source: '派生', role: '夜雾 / 远层' }
  });

  /* ── 三、九色锚 → 国色300（唯一的锚名映射表） ── */
  const ANCHORS = Object.freeze([
    { anchor: '拓黄', token: 'tuohuang', name: '柘黄',     hex: '#F7A12D', coloro: '033-70-36', page: 3, note: '300 里无“拓黄”同名' },
    { anchor: '朱红', token: 'zhu',      name: '朱红',     hex: '#E93D15', coloro: '018-54-37', page: 1, note: '同名' },
    { anchor: '天青', token: 'tianqing', name: '雨过天青', hex: '#91C6CA', coloro: '090-73-14', page: 2, note: '九色卡注“雨过天青云破处”' },
    { anchor: '靛蓝', token: 'dianlan',  name: '靛青',     hex: '#131722', coloro: '128-21-05', page: 2, note: '300 里无“靛蓝”同名' },
    { anchor: '玄色', token: 'xuan',     name: '玄色',     hex: '#12090E', coloro: '134-20-03', page: 5, note: '同名；不是纯黑' },
    { anchor: '月白', token: 'yuebai',   name: '月白',     hex: '#C9D7E3', coloro: '121-84-07', page: 2, note: '同名' },
    { anchor: '藤黄', token: 'tenghuang',name: '藤黄',     hex: '#F0BD12', coloro: '040-80-31', page: 3, note: '同名' },
    { anchor: '紫棠', token: 'zitang',   name: '檀紫',     hex: '#5C4851', coloro: '156-30-08', page: 6, note: '300 里无“紫棠”同名；取最接近的檀紫' },
    { anchor: '赭石', token: 'zheshi',   name: '赭石',     hex: '#C36042', coloro: '017-43-20', page: 8, note: '同名' }
  ]);

  /* ── 四、基础工具 ── */
  function parseHex(hex) {                       /* #RRGGBB → [r,g,b] */
    const h = String(hex).replace('#', '');
    if (h.length !== 6) throw new Error('palette: 需要 #RRGGBB，收到 ' + hex);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function toHex(rgb) {                          /* [r,g,b] → #RRGGBB */
    return '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  function hex(token) {                          /* token → #RRGGBB；也接受裸 hex */
    if (typeof token === 'string' && token.charAt(0) === '#') return token;
    if (!C[token]) throw new Error('palette: 未知 token ' + token);
    return C[token];
  }
  function rgba(token, a) {                      /* token + alpha → rgba() 字符串 */
    const rgb = parseHex(hex(token));
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (a == null ? 1 : a) + ')';
  }
  function mix(a, b, t) {                        /* 两个 token 之间混合；t=0→a，t=1→b */
    const A = parseHex(hex(a)), B = parseHex(hex(b));
    const k = Math.max(0, Math.min(1, t == null ? .5 : t));
    return toHex([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]);
  }
  function light(token, k) {                     /* 同族提亮/压暗：k>0 向月白，k<0 向玄色 */
    const t = Math.max(-1, Math.min(1, k || 0));
    return t >= 0 ? mix(token, 'yuebai', t) : mix(token, 'xuan', -t);
  }

  /* ── 五、导出：浏览器全局 RSPAL；Node 也可 require ── */
  const api = Object.freeze({
    C, META, ANCHORS,
    hex, rgba, mix, light,
    tokens: Object.freeze(Object.keys(C))
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.RSPAL = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
