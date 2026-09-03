// 蓝图导出脚本：从蓝图 v4 HTML 抽取 ZONES/ROADS/NODES → blueprint.json
// 用法：node 蓝图导出v4.js
// 输出：live/assets/blueprint.json（integrated.html 的 fetch 目标）
// 说明：v4 画布约 4200x2100（太原尺度可视化稿），游戏卷轴 217x20；
//       本版只导 zones/nodes/roads 的归一化几何，坐标映射在游戏内做（映射层隔离件）。

const fs = require('fs');
const path = require('path');

// ── 1. 读蓝图 v4，抽出四组数据 ──
const src = fs.readFileSync(path.join(__dirname, '../../docs/规划/萤火巷蓝图v4-大富翁版.html'), 'utf8');

function extractConst(name) {
  // 数据是纯 JSON（内部无分号），直接截取 = 到行尾分号之间整段解析
  const re = new RegExp('const\\s+' + name + '\\s*=\\s*(.*?);\\s*\\n', 's');
  const m = src.match(re);
  if (!m) throw new Error('找不到 ' + name);
  return JSON.parse(m[1]);
}

const ZONES = extractConst('ZONES');
const ROADS = extractConst('ROADS');
const NODES = extractConst('NODES');

// ── 2. 蓝图画布包围盒（所有几何的公共范围）──
let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
const expandBox = (x, y) => {
  if (x < minX) minX = x; if (x > maxX) maxX = x;
  if (y < minY) minY = y; if (y > maxY) maxY = y;
};
ZONES.forEach(z => z.poly.forEach(([x, y]) => expandBox(x, y)));
ROADS.forEach(r => r.pts.forEach(([x, y]) => expandBox(x, y)));
NODES.forEach(n => expandBox(n.x, n.y));
const BP_W = maxX - minX, BP_H = maxY - minY;

// ── 3. 归一化（0~1，原点在包围盒左上）──
// 映射层在游戏内：蓝图归一化坐标 × 卷轴范围 → col/row。
// 这样批注挪点位时只改映射表，schema 和读取代码不动（论述稿第三节）。
const norm = (x, y) => [ +( (x - minX) / BP_W ).toFixed(4), +( (y - minY) / BP_H ).toFixed(4) ];

const blueprint = {
  meta: {
    version: 1,
    source: '萤火巷蓝图v4-大富翁版（2026-08-31 Casey 确认感觉对）',
    exported: '2026-09-03',
    卷轴: '217x20（col 0~216, row -10~9）',
    bbox: { minX: +minX.toFixed(1), minY: +minY.toFixed(1), w: +BP_W.toFixed(1), h: +BP_H.toFixed(1) },
    note: 'zones/nodes/roads 均为归一化坐标； placements 暂空（组件摆放待批注后填）'
  },
  // 映射层：蓝图归一化域 → 游戏卷轴域（隔离件，批注挪位只改这里）
  mapping: {
    xRange: [0, 216],     // 归一化 x 0→col0, 1→col216
    yRange: [-10, 9],     // 归一化 y 0→row-10, 1→row9
    yFlip: false          // v4 上=北=row 小，与卷轴 row 小=上 一致，不翻转
  },
  zones: ZONES.map(z => ({
    name: z.name.trim(),
    poly: z.poly.map(([x, y]) => norm(x, y)),
    气质: z.name.includes('新区') ? '新' : z.name.includes('工坊') || z.name.includes('河西') ? '工' : '烟火',
    密度: { tree: z.trees, shop: z.shops, person: z.people, scene: z.scene }
  })),
  roads: ROADS.map(r => ({
    name: r.name,
    pts: r.pts.map(([x, y]) => norm(x, y)),
    width: (r.w || 20) / BP_W   // 路宽也归一化（相对画布宽）
  })),
  nodes: NODES.map(n => ({
    id: 'node-' + n.name,          // 阵元树根 id（阶段2直接用）
    name: n.name,
    xy: norm(n.x, n.y),
    type: n.name.includes('市集') ? '市集' : n.name === '茶馆' ? '可进建筑' : '锚点',
    阵元根: true
  })),
  placements: [],   // 待 Casey 批注后填（文件/坐标/层级）
  whitespace: []    // 待批注（河岸留白等）
};

// ── 4. 自检 ──
const assert = (cond, msg) => { if (!cond) { console.error('✗ ' + msg); process.exit(1); } console.log('✓ ' + msg); };
assert(blueprint.zones.length === 6, '六区块：' + blueprint.zones.map(z => z.name).join('/'));
assert(blueprint.nodes.length === 6, '六金点：' + blueprint.nodes.map(n => n.name).join('/'));
assert(blueprint.roads.length >= 4, '主干道 ' + blueprint.roads.length + ' 条');
const allPts = [...blueprint.zones.flatMap(z => z.poly), ...blueprint.roads.flatMap(r => r.pts), ...blueprint.nodes.map(n => n.xy)];
assert(allPts.every(p => p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1), '全部坐标已归一化到 0~1');
// 包围盒不应退化
assert(BP_W > 1000 && BP_H > 500, '包围盒尺寸正常 ' + BP_W.toFixed(0) + 'x' + BP_H.toFixed(0));

// ── 5. 写文件 ──
const out = path.join(__dirname, '../../live/assets/blueprint.json');
fs.writeFileSync(out, JSON.stringify(blueprint, null, 1), 'utf8');
console.log('→ 已写出 ' + out + ' (' + fs.statSync(out).size + ' bytes)');
