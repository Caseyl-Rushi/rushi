/* ═══════════════════════════════════════════════════════════
   data-street.js — 街道长卷 · 土地规划数据(v0.16 试验段)
   既定(2026-08-21): 布局是画的, 细节是生成的。
   字符集: R道路 B建筑格位 P公共 N自然 W水 D码头 L地标 ·未开卷
   卷轴: 108 列 × 20 行; 试验段 = 最右 18 列(第 1 区块)
   s: 0=入口端(最右/地标/第一幕), 向左递增至 1(卷首/未开卷)
   未开卷区(列 0-89): 素纸 + 尺规刻度——等六区块复制(v0.16b)
   ═══════════════════════════════════════════════════════════ */
(function () {
  const COLS = 108, ROWS = 20, TRIAL = 18, OFF = COLS - TRIAL;   // OFF=90: 试验段起点列

  // 试验段规划图(18 列 × 20 行)
  // 列从左到右: 0-1 岸上 / 2-3 建筑格位 / 6-8 建筑格位与空场 /
  //             11-13 地标(萤火巷牌坊) / 14-17 呼吸边(最右, 入口端)
  // 行: 0-1 远野 / 2-6 上带(B/N) / 7-8 主街 / 9-10 岸带(P) / 11-13 河道(D 在列7)
  //               / 14-19 对岸带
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
  // 自检: 行数/列数错了立刻出声(数据先行纪律)
  TRIAL_MAP.forEach(function (r, i) {
    if (r.length !== TRIAL) console.warn('data-street: 第 ' + i + ' 行长度 ' + r.length + ' ≠ ' + TRIAL);
  });
  if (TRIAL_MAP.length !== ROWS) console.warn('data-street: 行数 ' + TRIAL_MAP.length + ' ≠ ' + ROWS);

  // 全卷格位查询(未开卷区一律 '·')
  function cell(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return { ch: '·', trial: false };
    if (col < OFF) return { ch: '·', trial: false };
    return { ch: TRIAL_MAP[row][col - OFF], trial: true };
  }

  // 语义锚点(全卷列坐标)
  const ANCHORS = {
    landmark: OFF + 12.5,   // 地标中心列(11-13 中点)
    dock: OFF + 7.5,        // 码头中心列(平台 6.7-8.3)
    edge: COLS              // 卷轴最右沿(s=0)
  };

  window.RSLand = {
    COLS: COLS, ROWS: ROWS, TRIAL: TRIAL, OFF: OFF,
    map: TRIAL_MAP, cell: cell, anchors: ANCHORS
  };
})();
