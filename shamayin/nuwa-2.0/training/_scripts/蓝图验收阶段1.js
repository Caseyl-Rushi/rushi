// 阶段1 验收脚本：模拟 integrated.html 的蓝图烘焙逻辑，验证接管正确性
// 用法：node 蓝图验收阶段1.js
const fs = require('fs');
const path = require('path');

const bp = JSON.parse(fs.readFileSync(path.join(__dirname, '../../live/assets/blueprint.json'), 'utf8'));
const STREET_END_COL = 216, STREET_ROWS = 20;

// ── 与 integrated.html 相同的烘焙逻辑（复制版，保持同步）──
const BP_TERRAIN_BY_ZONE = { '府城': 'teahouse', '迎泽核心': 'shop', '小店新区': 'building', '河西': 'building', '东山': 'park', '西山': 'park' };
const bpMapX = nx => Math.round(nx * STREET_END_COL);
const bpMapY = ny => Math.round(ny * (STREET_ROWS - 1) - STREET_ROWS / 2);
function bpPointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = bpMapX(poly[i][0]), yi = bpMapY(poly[i][1]);
    const xj = bpMapX(poly[j][0]), yj = bpMapY(poly[j][1]);
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function bakeBlueprint(bp) {
  const t = new Map();
  bp.zones.forEach(z => {
    for (let col = 0; col <= STREET_END_COL; col++) {
      for (let row = -STREET_ROWS / 2; row < STREET_ROWS / 2; row++) {
        if (bpPointInPoly(col, row, z.poly)) t.set(col + '_' + row, { terrain: BP_TERRAIN_BY_ZONE[z.name.replace(/\s/g, '')] || 'building', zone: z.name, node: null });
      }
    }
  });
  bp.nodes.forEach(n => {
    const nc = bpMapX(n.xy[0]), nr = bpMapY(n.xy[1]);
    const terr = n.type === '可进建筑' ? 'teahouse' : n.type === '市集' ? 'crossroad' : 'building';
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      t.set((nc + dc) + '_' + (nr + dr), { terrain: terr, zone: null, node: n.name });
    }
  });
  bp.roads.forEach(r => {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const x0 = bpMapX(r.pts[i][0]), y0 = bpMapY(r.pts[i][1]);
      const x1 = bpMapX(r.pts[i + 1][0]), y1 = bpMapY(r.pts[i + 1][1]);
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
      for (let s = 0; s <= steps; s++) {
        const cx = Math.round(x0 + (x1 - x0) * s / steps), cy = Math.round(y0 + (y1 - y0) * s / steps);
        const k = cx + '_' + cy;
        const cur = t.get(k);
        if (!cur || cur.node === null) t.set(k, { terrain: 'road', zone: cur?.zone || null, node: cur?.node || null, road: r.name });
      }
    }
  });
  return t;
}

// ── 验收 ──
const T = bakeBlueprint(bp);
const pass = (c, m) => { if (!c) { console.error('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };

// 1. 覆盖率：六区块多边形较窄（20 行高度内平均高度 3-5 行），覆盖 30%+ 即合理
const totalCells = (STREET_END_COL + 1) * STREET_ROWS;  // 217*20 = 4340
const cov = T.size / totalCells;
pass(cov > 0.25, `蓝图接管率 ${(cov * 100).toFixed(1)}%（${T.size}/${totalCells} 格）> 25%`);

// 2. 六金点全部落表且是预期地形
bp.nodes.forEach(n => {
  const nc = bpMapX(n.xy[0]), nr = bpMapY(n.xy[1]);
  const hit = T.get(nc + '_' + nr);
  pass(hit && hit.node === n.name, `金点「${n.name}」@ (${nc},${nr}) → ${hit ? hit.terrain + ' / ' + hit.node : '未命中!'}`);
});

// 3. 道路是连续格链：每条路至少 15 格
bp.roads.forEach(r => {
  let cnt = 0;
  T.forEach((v, k) => { if (v.road === r.name) cnt++; });
  pass(cnt >= 15, `道路「${r.name}」烘焙 ${cnt} 格 ≥ 15`);
});

// 4. 地形分布抽样：road/teahouse/shop/building/park 都存在
const terrSet = new Set(); T.forEach(v => terrSet.add(v.terrain));
['road', 'teahouse', 'shop', 'building', 'park', 'crossroad'].forEach(t => pass(terrSet.has(t), `地形 ${t} 存在于烘焙表`));

// 5. 区块带名：迎泽核心至少 100 格
let yzCnt = 0; T.forEach(v => { if (v.zone && v.zone.includes('迎泽')) yzCnt++; });
pass(yzCnt >= 100, `区块「迎泽核心」覆盖 ${yzCnt} 格 ≥ 100`);

// 6. 烘焙耗时（性能红线：应 < 100ms，游戏内一次性）
const t0 = Date.now(); bakeBlueprint(bp); const ms = Date.now() - t0;
pass(ms < 100, `烘焙耗时 ${ms}ms < 100ms`);

// 7. integrated.html 语法校验（node --check 不适用于 html；用提取 <script> 块后 new Function 粗验）
const html = fs.readFileSync(path.join(__dirname, '../../live/integrated.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (m) {
  try { new Function(m[1]); console.log('✓ integrated.html <script> 块语法可解析（' + Math.round(m[1].length / 1024) + 'KB）'); }
  catch (e) { console.error('✗ 语法错误: ' + e.message); process.exitCode = 1; }
} else { console.error('✗ 找不到 script 块'); process.exitCode = 1; }

console.log(process.exitCode ? '── 验收未通过 ──' : '── 阶段1 验收全部通过 ──');
