/* ═══════════════════════════════════════════════════════════
   data-street.js — 街道长卷 · 土地规划数据(v0.16b 六区块)
   既定(2026-08-21): 布局是画的, 细节是生成的。
   字符集: R道路 B建筑格位 P公共 N自然 W水 D码头 L地标
   卷轴: 108 列 × 20 行 = 6 区块 × 18 列(同构复制; 第 1 区块在最右=入口端)
   s: 0=入口端(最右/地标/第一幕), 向左递增至 1(卷首/最深处)
   v0.16: 试验段=第 1 区块(18 列)跑通; v0.16b: 复制六块填满全卷, 未开卷区退役
   ═══════════════════════════════════════════════════════════ */
(function () {
  const COLS = 108, ROWS = 20, TRIAL = 18, BLOCKS = 6;

  // 复制单元(= 试验段)规划图: 18 列 × 20 行 —— 六块共同的模板
  // 块内列(左→右): 0-1 岸上 / 2-3 建筑格位 / 6-8 建筑格位与空场 /
  //                 11-13 地标(萤火巷牌坊) / 14-17 呼吸边(块右端, 章间留白)
  // 行: 0-1 远野 / 2-6 上带(B/N) / 7-8 主街 / 9-10 岸带(P) / 11-13 河道(D 在块内列 7)
  //     / 14-19 对岸带
  const TRIAL_MAP = [
    'NNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'NNBBNNNNNNNLLLNNNN',
    'NNBBNNBBNNNLLLNNNN',
    'NNNNNNNBBNNLLLNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'RRRRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRRRR',
    'NNNNNNNNPPNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'WWWWWWWDWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWW',
    'NNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNN'
  ];
  // 自检: 模板行数/列数错了立刻出声(数据先行纪律)
  TRIAL_MAP.forEach(function (r, i) {
    if (r.length !== TRIAL) console.warn('data-street: 模板第 ' + i + ' 行长度 ' + r.length + ' ≠ ' + TRIAL);
  });
  if (TRIAL_MAP.length !== ROWS) console.warn('data-street: 模板行数 ' + TRIAL_MAP.length + ' ≠ ' + ROWS);

  // 全卷 = 模板 × 6(同构复制; 列序左→右 = 块6…块1, 因六块同构故整行重复即可)
  const FULL_MAP = TRIAL_MAP.map(function (r) { return r.repeat(BLOCKS); });
  // 自检: 全卷行长度
  FULL_MAP.forEach(function (r, i) {
    if (r.length !== COLS) console.warn('data-street: 全卷第 ' + i + ' 行长度 ' + r.length + ' ≠ ' + COLS);
  });

  // 全卷格位查询
  function cell(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return { ch: '·', ok: false };
    return { ch: FULL_MAP[row][col], ok: true };
  }

  // 语义锚点(全卷列坐标): 块 k(1=最右/入口块) 起始列 = COLS - TRIAL*k
  // landmarks[i] / docks[i] 对应块 i+1(0-based)
  const landmarks = [], docks = [];
  for (let k = 1; k <= BLOCKS; k++) {
    const start = COLS - TRIAL * k;
    landmarks.push(start + 12.5);   // 地标中心列(块内 11-13 中点)
    docks.push(start + 7.5);        // 码头中心列(块内平台 6.7-8.3)
  }

  window.RSLand = {
    COLS: COLS, ROWS: ROWS, TRIAL: TRIAL, BLOCKS: BLOCKS,
    map: FULL_MAP,                    // 全卷 108 列 × 20 行
    trial: TRIAL_MAP,                 // 复制单元(保留: 单一事实源)
    cell: cell,
    anchors: { landmarks: landmarks, docks: docks, edge: COLS }
  };
})();
